# Architecture and source references

## The representation boundary

A browser needs at least two representations:

- **Canonical URL:** the engine's parsed URL and canonical serialization, used for navigation and security decisions.
- **Human-readable display URL:** the safe string shown to a person. It can contain Unicode path/query characters and, when safe, a Unicode IDN hostname.

The project changes only what is written as plain text during a complete address-bar copy. It does not replace the canonical URL object.

## Chromium source investigation

The current Chromium source tree contains:

1. `components/omnibox/browser/omnibox_text_util.cc`, `omnibox::AdjustTextForCopy()`. The current source writes `base::UTF8ToUTF16(url_from_text->spec())` to the copied text in the unmodified-page, contextual-task replacement and recognized-URL paths. It receives only `sel_min` (minimum of the selection), so a partial copy starting at position 0 is indistinguishable from a complete copy inside this function; completeness must be threaded in from callers (desktop Views `IsSelectAll()`, the webui popup handler's select-all computation, the iOS selected-text range). The desktop copy path writes only the adjusted plain text to the clipboard — the separate `GURL` result feeds copy-event notification and drag handling, not a desktop clipboard URL flavour (iOS does write `UTTypeURL` separately).
2. `components/url_formatter/url_formatter.h`, `url_formatter::FormatUrl()`. Its contract says it is for safe display, converts an IDN A-label to Unicode when safe, and decodes percent-encoded UTF-8 in path/query components. It explicitly warns not to use display-formatted URLs for comparisons/security decisions. Its unescape parameter is `base::UnescapeRule::Type` (verified 2026-12-10), so `base::UnescapeRule::NORMAL` is the correct enumerator.

Suggested integration: thread an explicit `is_complete_url_copy` flag through both `AdjustTextForCopy()` layers, and for complete copies only replace the human-readable `text` assignment with a full, non-elided `url_formatter::FormatUrl(...)` result; leave `url_from_text` untouched and keep canonical-spec text for every non-complete copy. See `chromium/INTEGRATION.md` for the caller inventory, blockers, and clipboard-format reality.

Sources:

- Chromium `omnibox_text_util.cc`: https://chromium.googlesource.com/chromium/src/+/refs/heads/main/components/omnibox/browser/omnibox_text_util.cc
- Chromium `omnibox_text_util.h`: https://chromium.googlesource.com/chromium/src/+/refs/heads/main/components/omnibox/browser/omnibox_text_util.h
- Chromium `url_formatter.h`: https://chromium.googlesource.com/chromium/src/+/refs/heads/main/components/url_formatter/url_formatter.h
- Chromium Omnibox `BUILD.gn` (already lists `//components/url_formatter` in target deps): https://chromium.googlesource.com/chromium/src/+/refs/heads/main/components/omnibox/browser/BUILD.gn

## Firefox source investigation

Mozilla's live Firefox Source Docs list `browser.urlbar.decodeURLsOnCopy` (default `false`) and define it as controlling whether copying the entire URL from the location bar puts a human-readable percent-decoded URL on the clipboard.

Source: https://source.firefox.dev/docs/browser/urlbar/preferences.html

User test observation for this project: the preference was enabled and tested manually; complex Bengali conjuncts copied successfully. This observation is not a substitute for a browser regression-test report.

## W3C Clipboard API

The Clipboard API lists `text/uri-list` as an optional clipboard type that user agents may expose when the corresponding native type exists. This supports the proposed multi-format clipboard design, but does not guarantee that every browser/OS exposes it identically.

Source: https://www.w3.org/TR/clipboard-apis/

## Reference implementations

The repository ships two executable reference formatters for the narrow
subset defined in `SPEC.md` §3.4 (valid non-ASCII UTF-8 percent sequences
outside the authority; ASCII escapes, malformed input and the authority
preserved verbatim):

- `reference/python/unicode_url_copy.py` — dependency-free Python 3.10+.
- `reference/javascript/unicode_url_copy.mjs` — dependency-free JavaScript
  (Node 20+ and browsers), using strict `TextDecoder` UTF-8 validation and
  Unicode property escapes for the C/Z general-category filter.

Both are tested against the same corpus (`tests/vectors.json`, 36 vectors)
and must agree on every vector. Neither is a browser URL display formatter:
in particular, neither decodes IDN hostnames. The `demo/` page runs the
JavaScript formatter locally on user-entered text only.

## URL and display standards

The WHATWG URL Standard defines URL parsing and serialization. This project intentionally leaves those operations alone. It concerns a user-initiated, human-readable clipboard representation.

- WHATWG URL Standard: https://url.spec.whatwg.org/
- W3C Clipboard API: https://www.w3.org/TR/clipboard-apis/
