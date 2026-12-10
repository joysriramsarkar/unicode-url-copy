# Chromium integration

Verified against chromium/chromium `main` files fetched on 2026-12-10
(`components/omnibox/browser/omnibox_text_util.{h,cc}`,
`components/url_formatter/url_formatter.h`,
`chrome/browser/ui/omnibox/omnibox_edit_model.{h,cc}`,
`chrome/browser/ui/views/omnibox/omnibox_view_views.cc`,
`chrome/browser/ui/webui/omnibox_popup/omnibox_popup_handler.cc`,
`chrome/browser/ui/views/toolbar/webui_toolbar_web_view.cc`,
`ios/chrome/browser/omnibox/model/omnibox_text_controller.mm`,
`components/omnibox/browser/omnibox_text_util_unittest.cc`).
Line-level details drift between revisions; re-verify in the checkout used
for any CL.

## Confirmed source locations

- `components/omnibox/browser/omnibox_text_util.cc` →
  `omnibox::AdjustTextForCopy(int sel_min, std::u16string* text, ...)`.
  It writes `base::UTF8ToUTF16(url_from_text->spec())` to `*text` in three
  branches: unmodified current-page copy, contextual-tasks replacement
  (`write_url = false`, origin-swapping), and recognized user-entered URL
  (after scheme prepending). All are gated only by `sel_min != 0` early
  return.
- `chrome/browser/ui/omnibox/omnibox_edit_model.{h,cc}` →
  `OmniboxEditModel::AdjustTextForCopy(sel_min, text, url_from_text,
  write_url)` forwards to the components function, deriving
  `has_user_modified_text` from `user_input_in_progress_` and text
  comparison.
- Callers of the edit-model wrapper:
  - `OmniboxViewViews::HandleCutOrCopyAdjustments()` (desktop Views copy
    and cut paths) passes `GetSelectedRange().GetMin()` only; its
    `IsSelectAll()` check afterwards is used for UMA histogram and
    copy-event notification, not handed to the adjustment.
    `OnAfterCutOrCopy()` in this class is empty.
  - `OmniboxViewViews::OnWriteDragData()` and
    `OnGetDragOperationsForTextfield()` call the wrapper the same way for
    drag data.
  - `OmniboxPopupHandler` (webui popup) already computes a local
    `is_select_all` (`sel_min == 0 && sel_max == length && !empty`) but
    likewise only uses it for histogram/clusters notification.
  - `webui_toolbar_web_view.cc` calls the wrapper with a mojom-supplied
    `selection_start` only; no selection end reaches native code today.
- Direct components caller: iOS `omnibox_text_controller.mm` passes a
  `startLocation` offset derived from `selectedTextRange`, then builds a
  pasteboard item manually: `UTTypePlainText` = adjusted text, plus
  `UTTypeURL` = canonical URL when `writeURL` is true.

## The completeness problem (must fix before formatting)

`sel_min` is `min(sel_start, sel_end)`. A partial selection that starts at
the beginning has `sel_min == 0` too, so the helper cannot distinguish
"complete URL copied" from "copied the first part of the URL". Formatting
must therefore be gated on explicit select-all state threaded from callers:

- Desktop Views: `IsSelectAll()`.
- Webui popup handler: its existing local `is_select_all`.
- iOS: selected range equals the whole document (or pre-editing text).
- WebUI toolbar: **blocked** — the mojom interface must first carry the
  selection end / select-all flag from the JS toolbar.

The candidate patch adds `bool is_complete_url_copy` immediately after
`sel_min` in both `AdjustTextForCopy()` layers and passes the values above.
Behaviour rule in the patch: **complete copy → `FormatUrl()` display text;
everything else → existing canonical `spec()` text, byte-for-byte.** The
pre-existing `sel_min == 0` substitution semantics (a from-the-start copy
of unmodified text yields the full page URL) are intentionally unchanged
in this first change; see `SPEC.md` §9 question 6 for whether they should
also change.

## Clipboard-format reality

- **Desktop Views copy path writes only the adjusted plain text.** The
  `url_from_text`/`write_url` outputs are used for the
  `kOmniboxUrlCopiedEventId` notification, History Clusters callback, and
  drag-data decisions — not for writing `text/uri-list` or a native URL
  flavour. This patch therefore changes **only** the plain-text value on
  desktop and must not claim otherwise.
- **iOS already writes two representations** (`UTTypePlainText` +
  `UTTypeURL`); the patch keeps `UTTypeURL` canonical automatically
  because `url_from_text` is untouched.
- Adding `text/uri-list`/native URL writing on desktop is a separate
  platform enhancement with its own tests, not part of this patch.

## Proposed helper

```cpp
#include "base/strings/escape.h"
#include "components/url_formatter/url_formatter.h"

namespace {

std::u16string FormatUrlForClipboard(const GURL& url) {
  return url_formatter::FormatUrl(
      url,
      url_formatter::kFormatUrlOmitNothing,
      base::UnescapeRule::NORMAL,
      nullptr,
      nullptr,
      nullptr);
}

// Complete URL copies use the display formatter; all other copies keep the
// existing canonical GURL::spec() text byte-for-byte.
std::u16string TextForUrlCopy(const GURL& url, bool is_complete_url_copy) {
  if (is_complete_url_copy) {
    return FormatUrlForClipboard(url);
  }
  return base::UTF8ToUTF16(url.spec());
}

}  // namespace
```

API verification notes:

- `FormatUrl()`'s unescape parameter is `base::UnescapeRule::Type`
  (`url_formatter.h`); `base::UnescapeRule::NORMAL` is correct.
  `net::UnescapeRule` is a different enum and does not type-check here.
- `url_formatter::kFormatUrlOmitNothing` exists in `url_formatter.h`.
- Verify in the target checkout: the `components/omnibox/browser` GN
  target's deps (previously observed to already depend on
  `//components/url_formatter`), and current includes/signature drift.

## Important review points

- **Not compiled.** The patch in `patches/` was verified to apply cleanly
  to copies of the seven inspected main files (`git apply`), but no
  Chromium build exists in this repository. Remaining signature callers
  that block compilation are listed in the patch header (WebUI toolbar
  mojom, existing unit-test/test-util call sites, Android caller).
- `kFormatUrlOmitNothing` includes all URL components; review credential
  handling and preserve Chromium's existing policy.
- `base::UnescapeRule::NORMAL` is intended to avoid decoding spaces while
  allowing normal readable characters. The proposed regression tests must
  confirm `%20` and reserved ASCII escapes remain safe for this use.
- Security-sensitive characters (lock/key emoji, U+FFFD, tag characters,
  bidi/invisible characters): confirm what `FormatUrl()` does with them in
  a real build and get Chromium security review before landing. The
  proposed `CompleteCopyLockEmoji` test is designed to fail loudly if the
  formatter decodes U+1F512. See `../SECURITY.md`.
- `FormatUrl()` is display-only. Never store its output in `GURL`, compare
  origins from it, or use it for security decisions.
- Test desktop and Android independently; iOS separately (its pasteboard
  already writes `UTTypeURL`, whose value must stay canonical).

## Tests to add

Proposed tests live in [`tests/`](tests/) in this directory and are meant to
be appended to Chromium's existing `OmniboxTextUtilTest` fixture in
`components/omnibox/browser/omnibox_text_util_unittest.cc`. Browser-level
clipboard tests per OS are additionally required; see
`../docs/BROWSER_TEST_MATRIX.md` and `patches/PROPOSED_TESTS.md`.

## Why this is still a sketch, not a ready patch

Chromium's source tree is large and its API signatures, test fixtures and
clipboard writers vary by revision/platform. This repository does not
vendor Chromium or claim a locally compiled browser. The patch is based on
inspected upstream source (2026-12-10) and must be rebased, completed
(remaining callers above), built, tested and reviewed in a real Chromium
checkout before submission.
