# Unicode URL Copy

[![Tests](https://github.com/joysriramsarkar/unicode-url-copy/actions/workflows/tests.yml/badge.svg)](https://github.com/joysriramsarkar/unicode-url-copy/actions/workflows/tests.yml)
[![License: AGPL-3.0-or-later](https://img.shields.io/badge/License-AGPL--3.0--or--later-blue)](LICENSE)

**Make copying international URLs as readable as the address bar.**

Unicode URL Copy is a browser-behaviour proposal and reference implementation. Its goal is simple: when a user copies a complete URL from a browser's address bar, the plain-text clipboard representation should preserve safe, human-readable Unicode (for example Bengali, Chinese, Japanese, Korean, Arabic and Cyrillic) instead of needlessly turning those characters into `%HH` UTF-8 escapes.

The browser's canonical URL, navigation, security checks and network requests must remain unchanged.

> **Status:** draft proposal (v0.2.0, browser-integration milestone) + executable reference formatters (Python and JavaScript, sharing one test corpus) + integration guidance. This repository is not a browser patch and does not change Chrome, Firefox, Safari or any installed browser by itself.

## Why this project exists

For example, the address bar may display:

```text
https://bn.wikipedia.org/wiki/মাউন্ট_রাশমোর
```

but copying the complete address can place this in plain text:

```text
https://bn.wikipedia.org/wiki/%E0%A6%AE%E0%A6%BE%E0%A6%89%E0%A6%A8%E0%A7%8D%E0%A6%9F_%E0%A6%B0%E0%A6%BE%E0%A6%B6%E0%A6%AE%E0%A7%8B%E0%A6%B0
```

These identify the same resource. The proposal is to copy the browser's safe, full, human-readable URL representation as `text/plain`, while retaining a canonical URL representation for URL-aware clipboard consumers.

Firefox already has a preference named `browser.urlbar.decodeURLsOnCopy`. Its documented behaviour is to put a human-readable percent-decoded URL on the clipboard when the entire address-bar URL is copied. The author has also manually tested this preference with complex Bengali conjuncts and reports that it works. This is useful prior art and a real-world test observation, not a claim that Firefox has adopted this proposal as its default.

## Design in one minute

1. **Do not change URL parsing or serialization.** The browser keeps its canonical URL internally.
2. **Use the browser's existing safe URL display formatter.** Do not invent a second IDN-spoofing policy in clipboard code.
3. **For a complete URL copy, put the full human-readable IRI in `text/plain`.** Include the scheme even when the address bar visually elides it.
4. **Target `text/plain` first.** Canonical URLs in `text/uri-list` or native URL flavours are optional future enhancements where a platform copy path already exposes them (Chromium iOS already writes `UTTypeURL` separately; desktop Chromium's omnibox copy path today writes only the plain text).
5. **For partial selections and non-URL text, preserve the selected text exactly.** Completeness must come from explicit select-all/selection-extent state — a selection starting at position 0 is not necessarily complete.
6. **Never decode reserved ASCII escapes indiscriminately.** `%2F`, `%3F`, `%23`, `%20` and `%25` must not be blindly converted to `/`, `?`, `#`, space and `%`.

Read [SPEC.md](SPEC.md), [EXPLAINER.md](EXPLAINER.md), [SECURITY.md](SECURITY.md), and [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) before proposing a browser change.

## Repository layout

```text
SPEC.md                         Normative behaviour proposal
EXPLAINER.md                    Problem, motivation and design
SECURITY.md                     Threat model and safety requirements
IMPLEMENTATION_PLAN.md          Browser-engine rollout plan
ROADMAP.md                      Milestones and remaining browser work
CONTRIBUTING.md                 Contribution and test instructions
reference/python/               Conservative, dependency-free reference formatter
reference/javascript/           JavaScript port of the same formatter (shared vectors)
tools/format_url.py             Python command-line demo
tools/format_url.mjs            JavaScript command-line demo
demo/                           Static in-browser demo of the JavaScript formatter
tests/                          Test vectors and Python + JavaScript unit tests
chromium/                       Chromium integration note, candidate patch and test plan
firefox/                        Firefox preference and integration note
webkit/                         WebKit/Safari integration note
proposals/                      Draft vendor and standards-group messages
docs/                           Architecture and compatibility notes
CHANGELOG.md                    Release history
```

## Run the reference implementation

Requires Python 3.10 or newer. It uses only the Python standard library.

```bash
python tools/format_url.py 'https://bn.wikipedia.org/wiki/%E0%A6%AE%E0%A6%BE%E0%A6%89%E0%A6%A8%E0%A7%8D%E0%A6%9F_%E0%A6%B0%E0%A6%BE%E0%A6%B6%E0%A6%AE%E0%A7%8B%E0%A6%B0'
```

Run all tests (the Python and JavaScript formatters must both pass the same
36 shared vectors in `tests/vectors.json`):

```bash
python -m unittest discover -s tests -v
node --test tests/test_reference.mjs
```

The same formatter is also available from Node and as a static browser demo
(it only converts text you enter on the page; it does not change any
browser's address-bar copy behaviour):

```bash
node tools/format_url.mjs 'https://bn.wikipedia.org/wiki/%E0%A6%AE%E0%A6%BE%E0%A6%89%E0%A6%A8%E0%A7%8D%E0%A6%9F_%E0%A6%B0%E0%A6%BE%E0%A6%B6%E0%A6%AE%E0%A7%8B%E0%A6%B0'
python -m http.server   # then open http://localhost:8000/demo/
```

The Python formatter is deliberately a **reference/test aid**, not a replacement for a browser's trusted URL display formatter. In particular, it does not decode or display IDN hostnames; browsers must use their own spoof-checked IDN display logic.

## Current implementation facts

- Chromium's Omnibox copy helper currently turns a recognized URL into its canonical `GURL::spec()` text, which is ASCII and percent-escaped. It receives only the selection minimum (`sel_min`), so it cannot by itself distinguish a complete copy from a partial copy starting at the beginning; the candidate patch threads an explicit `is_complete_url_copy` flag from callers that know the select-all state. On desktop, the copy path writes only the adjusted plain text to the clipboard (the separate `GURL` result feeds events/drag handling); on iOS it already writes a canonical `UTTypeURL` separately.
- Chromium's `url_formatter::FormatUrl()` is designed for safe display, including spoof-checked IDN-to-Unicode display and decoding percent-encoded UTF-8 in URL path/query components. It explicitly warns that display-formatted URLs must not be used for security comparisons. Its unescape parameter type is `base::UnescapeRule` (verified in `url_formatter.h`).
- Firefox documents `browser.urlbar.decodeURLsOnCopy` as a preference controlling human-readable percent-decoded copy of the entire location-bar URL.
- W3C Clipboard API recognises `text/uri-list` as an optional clipboard type; platform and browser support must still be tested.

A candidate (unbuilt, not compiled) patch against the inspected Chromium source is in [chromium/patches/0001-unicode-url-plain-text-copy.patch](chromium/patches/0001-unicode-url-plain-text-copy.patch); it applies cleanly to copies of the inspected current-main files, but remaining call sites (WebUI toolbar mojom, Android, existing unit-test callers) must be updated before it can compile — see the blockers in the patch header. Proposed regression tests are in [chromium/tests/](chromium/tests/). See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for source links and the precise integration points, and [ROADMAP.md](ROADMAP.md) for what remains.

## Non-goals

- Creating a new URL scheme or replacing the WHATWG URL Standard.
- Changing what URL is fetched, stored in history, signed, compared, or sent over the network.
- Decoding every `%HH` sequence.
- Forcing every receiving application to choose `text/plain` when it prefers a native URL clipboard flavour.
- A browser extension, bookmarklet, operating-system-wide clipboard monitor, or userscript.

## Licensing

The reference implementation and project materials are licensed under **AGPL-3.0-or-later**. Any contribution submitted to a browser or standards project must separately follow that project's contribution and licensing rules.
