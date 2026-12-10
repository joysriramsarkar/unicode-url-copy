# Chromium integration

## Confirmed source location

Current upstream Chromium source has the copy transformation in:

`components/omnibox/browser/omnibox_text_util.cc` → `omnibox::AdjustTextForCopy()`.

The source currently writes the canonical `url_from_text->spec()` into the text string in three paths: unmodified current-page copy, contextual-task replacement, and a valid URL inferred from edited text. The helper separately returns a `GURL` and `write_url` flag for URL-aware clipboard consumers.

## Proposed helper

Add the appropriate includes and a local helper in the implementation file:

```cpp
#include "base/strings/escape.h"
#include "components/url_formatter/url_formatter.h"

namespace {

std::u16string FormatUrlForUnicodeClipboard(const GURL& url) {
  return url_formatter::FormatUrl(
      url,
      url_formatter::kFormatUrlOmitNothing,
      base::UnescapeRule::NORMAL,
      nullptr,
      nullptr,
      nullptr);
}

}  // namespace
```

Then, in each complete-URL copy branch, replace:

```cpp
*text = base::UTF8ToUTF16(url_from_text->spec());
```

with:

```cpp
*text = FormatUrlForUnicodeClipboard(*url_from_text);
```

Keep `url_from_text` unchanged. It remains canonical and must continue to be supplied to native URL clipboard handling. The contextual-task branch currently has special origin-swapping behaviour and sets `write_url = false`; preserve that special logic exactly while formatting its plain-text value.

## Important review points

- Verify the API signature against the exact Chromium checkout. Upstream may change between revisions.
- `kFormatUrlOmitNothing` includes all URL components; review credential handling and preserve Chromium's existing policy.
- `base::UnescapeRule::NORMAL` is intended to avoid decoding spaces while allowing normal readable characters. Add tests confirming `%20` and reserved ASCII escapes remain safe for this use.
- `FormatUrl()` is display-only. Never store its output in `GURL`, compare origins from it, or use it for security decisions.
- Check whether all platform clipboard writers use the `text` argument for `text/plain` and the `GURL` for native URL data. If so, no change to the native format is needed.
- Test desktop and Android independently.

## Tests to add

Add cases to the current omnibox text utility unit tests for the vectors in `../tests/vectors.json`, especially the Bengali conjunct and reserved-escape cases. Add browser integration tests for the clipboard's plain-text and native URL formats.

## Why this is a sketch, not a ready patch

Chromium's source tree is large and its API signatures, test fixtures and clipboard writers vary by revision/platform. This repository does not vendor Chromium or claim a locally compiled browser. The snippet is based on the inspected upstream source shape and must be rebased, built and reviewed in a real Chromium checkout before submission.
