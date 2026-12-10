# Implementation plan

## Phase 0 — Freeze expected behaviour

- Review `SPEC.md` and `tests/vectors.json`.
- Add real browser clipboard tests for whole-URL, partial-selection and non-URL cases.
- Record exact OS and browser build numbers when reporting results.
- Treat the Firefox `browser.urlbar.decodeURLsOnCopy` preference as prior art. The author has manually tested Bengali conjuncts successfully; reproduce that test with the shared corpus before claiming interoperability.

## Phase 1 — Reference implementation

The dependency-free Python formatter is intentionally conservative and testable. It decodes valid UTF-8 percent sequences for non-ASCII characters in the non-authority portion of a URL. It preserves ASCII escapes, malformed sequences and the authority/hostname. The latter is intentionally delegated to the browser's IDN security formatter.

A JavaScript port (`reference/javascript/`) implements the identical rules and is verified against the same shared vectors, so the behaviour can also be exercised in a browser page (`demo/`) without any browser-engine change. Both formatters use ASCII-only scheme detection (RFC 3986 §3.1).

This implementation is a test oracle for a narrow subset of the behaviour, not production browser code.

## Phase 2 — Chromium desktop prototype

### Source points (verify against the exact checkout before patching)

- `components/omnibox/browser/omnibox_text_util.cc`: `omnibox::AdjustTextForCopy()` currently writes `url_from_text->spec()` to `text` in the unmodified-URL, contextual-task replacement and recognized-user-entered-URL paths.
- `components/omnibox/browser/omnibox_text_util.h`: comments currently describe URL copy text as pure ASCII and percent-escaped. The function receives only `sel_min` (selection minimum), which cannot distinguish a complete copy from a partial copy starting at position 0.
- `chrome/browser/ui/omnibox/omnibox_edit_model.{h,cc}`: the wrapper most callers use; it forwards `sel_min` only. Desktop callers (`OmniboxViewViews::HandleCutOrCopyAdjustments`, drag handlers) and the webui popup handler already compute select-all state locally for histograms/notifications but do not pass it to the adjustment. The iOS controller calls the components function directly and already writes `UTTypeURL` separately from the plain text. The WebUI toolbar path carries only `selection_start` over mojom and is a blocker (see Phase 2 blockers).
- Clipboard reality: the desktop copy path writes only the adjusted plain text (the `GURL` result feeds events/drag handling). This phase changes plain text only; desktop `text/uri-list`/native flavours are future work.
- `components/url_formatter/url_formatter.h`: `url_formatter::FormatUrl()` is explicitly for safe display, converts safe IDN hostnames, and decodes percent-encoded UTF-8 in path/query components. Its comments warn not to use formatted URLs for security comparisons. Its unescape parameter type is `base::UnescapeRule::Type`.

### Proposed adaptation

Introduce a small local helper in the omnibox copy implementation:

```cpp
std::u16string FormatUrlForClipboard(const GURL& url) {
  return url_formatter::FormatUrl(
      url,
      url_formatter::kFormatUrlOmitNothing,
      base::UnescapeRule::NORMAL,
      nullptr,
      nullptr,
      nullptr);
}

// Complete copies: display formatting. Everything else: today's spec().
std::u16string TextForUrlCopy(const GURL& url, bool is_complete_url_copy) {
  if (is_complete_url_copy) {
    return FormatUrlForClipboard(url);
  }
  return base::UTF8ToUTF16(url.spec());
}
```

Add the required includes for `base::UnescapeRule` and `url_formatter`. Thread a new `bool is_complete_url_copy` (immediately after `sel_min`) through `omnibox::AdjustTextForCopy()` and the edit-model wrapper, computed by callers from select-all state (Views `IsSelectAll()`, popup handler `is_select_all`, iOS whole-document range). Replace the three assignments that currently convert `url.spec()` to UTF-16 with `TextForUrlCopy(url, is_complete_url_copy)`, but only for the human-readable text value. Keep `url_from_text` untouched. Non-complete copies keep today's canonical text exactly; the pre-existing `sel_min == 0` substitution for from-the-start copies is unchanged in this first change (see `SPEC.md` §9 Q6).

Blockers before this compiles in a real checkout: the WebUI toolbar mojom interface (needs selection end / select-all from JS), existing unit-test and test-util call sites, and the Android caller. The candidate patch in `chromium/patches/` was verified to apply cleanly to copies of the seven inspected main files (2026-12-10) but has not been built; verify API signatures and line locations in the exact Chromium revision before submitting.

### Tests

Add unit tests beside the current `AdjustTextForCopy` tests in `components/omnibox/browser/omnibox_text_util_unittest.cc` (proposed bodies in `chromium/tests/`):

- Unmodified current page URL with Bengali path and `is_complete_url_copy=true` returns full readable Unicode text; with `false` it returns today's canonical spec byte-for-byte.
- Bengali combining marks and conjuncts survive on complete copies.
- Encoded Chinese/Japanese/Korean/Arabic/Cyrillic text is rendered as Unicode on complete copies.
- `%2F`, `%3F`, `%23`, `%25` and `%20` remain encoded in plain text.
- Invalid UTF-8 remains escaped.
- Lock/key emoji and other security-sensitive characters: assert `FormatUrl()` behaviour explicitly and get security review if it decodes them (see `SECURITY.md`); never silently flip an expectation.
- Hostname continues to use safe IDN display behaviour.
- Canonical `GURL` output remains unchanged.
- Contextual Task URL replacement still copies the intended inner-frame URL, formatted only when complete.
- Reader Mode still copies the original article URL.
- Partial selections (including from-the-start partials in each completeness state) and search text remain as today, byte-for-byte.

Add browser-level tests that inspect what the copy path actually writes per OS: plain text on desktop (today there is no desktop URL flavour from this path — do not assert one), plain text plus `UTTypeURL` on iOS. Run on Windows, macOS and Linux; run Android omnibox tests separately. Record results in `docs/BROWSER_TEST_MATRIX.md`.

### Feature launch

Start behind a feature flag or experiment if maintainers require it. Do not add a user-visible preference unless product owners request one. If tests show that a formatter's existing unescape flags decode a reserved escape in a way that changes parsing, use a stricter display flag/helper and add a regression test.

## Phase 3 — Firefox

Firefox already documents `browser.urlbar.decodeURLsOnCopy`, default `false`, for human-readable percent-decoded copying of the entire location-bar URL. The shortest path is:

1. Run the shared corpus with the preference enabled and disabled.
2. Expand tests to cover reserved escapes, malformed UTF-8, IDNs and clipboard flavours.
3. Propose changing the default to `true`, subject to Mozilla review and compatibility results.
4. Preserve the current exact-selection behaviour for partial selections.

The project does not include a Firefox patch because the current preference may already implement much of the target behaviour; source-level changes should be based on a checkout and existing browser tests.

## Phase 4 — WebKit and Safari

WebKit is an engine, not a single browser address bar. Safari's toolbar and copy command are application UI controlled by Apple. Other WebKit-based browsers may implement their own location bar.

- Identify the exact browser UI that owns the address bar copy action.
- Reuse the browser's safe URL display formatter and IDN policy.
- Set readable Unicode as the plain-text pasteboard representation.
- Retain a canonical URL representation for URL-aware paste targets.
- Request an Apple Safari change through Feedback Assistant / WebKit issue channels as applicable.

A WebKit engine-only change cannot force Safari's proprietary address-bar UI to adopt the behaviour.

## Phase 5 — Interoperability and standardisation

- Publish the test corpus and results.
- Open a Chromium issue/CL with a narrowly scoped change.
- Open a Mozilla issue proposing default-on behaviour for the existing preference.
- Ask WebKit/Safari maintainers for feedback.
- Submit `proposals/WHATWG.md` and `proposals/W3C.md` as discussion starters, not as claims that either group has accepted the proposal.
- Update the specification only after implementation feedback resolves open questions.

## Acceptance gates

Do not call the feature ready until:

- all shared tests pass;
- browser-native tests pass on supported desktop operating systems;
- mobile address-bar copy has been tested separately;
- URL navigation and clipboard canonical values are unchanged;
- security review confirms IDN and bidi policy reuse;
- clipboard target-app testing documents which flavour each app prefers.
