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
- `components/omnibox/browser/omnibox_text_util.h`: comments currently describe URL copy text as pure ASCII and percent-escaped.
- `components/url_formatter/url_formatter.h`: `url_formatter::FormatUrl()` is explicitly for safe display, converts safe IDN hostnames, and decodes percent-encoded UTF-8 in path/query components. Its comments warn not to use formatted URLs for security comparisons.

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
```

Add the required includes for `base::UnescapeRule` and `url_formatter`. Replace the three assignments that currently convert `url.spec()` to UTF-16 with `FormatUrlForClipboard(url)`, but only for the human-readable text value. Keep `url_from_text` untouched and continue passing it to the clipboard writer as the canonical URL.

Before submitting a patch, verify API signatures and current line locations in the exact Chromium revision. The helper is a proposed integration sketch, not a tested Chromium patch.

### Tests

Add unit tests beside the current `AdjustTextForCopy` tests:

- Unmodified current page URL with Bengali path returns full readable Unicode text.
- Bengali combining marks and conjuncts survive.
- Encoded Chinese/Japanese/Korean/Arabic/Cyrillic text is rendered as Unicode.
- `%2F`, `%3F`, `%23`, `%25` and `%20` remain encoded in plain text.
- Invalid UTF-8 remains escaped.
- Hostname continues to use safe IDN display behaviour.
- Canonical `GURL` output remains unchanged.
- Contextual Task URL replacement still copies the intended inner-frame URL.
- Reader Mode still copies the original article URL.
- Partial selections and search text remain unchanged.

Add browser-level tests that inspect both `text/plain` and URL clipboard flavours on Windows, macOS and Linux. Run Android omnibox tests separately.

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
