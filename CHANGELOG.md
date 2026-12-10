# Changelog

All notable changes to this project are documented here. This project
follows [semantic versioning](https://semver.org/) for the specification and
reference implementations.

## [0.1.0] — 2026-12-10

First complete, self-consistent release of the proposal package and the
executable reference formatters.

### Added

- Draft specification (`SPEC.md`) for safe, human-readable Unicode plain-text
  copies of complete browser address-bar URLs, with the canonical URL kept in
  URL-aware clipboard formats.
- Explainer, security/privacy analysis, browser-engine implementation plan
  and compatibility notes.
- Conservative Python reference formatter (`reference/python/`) and a
  JavaScript port (`reference/javascript/`) that must agree on the same
  shared test corpus.
- Command-line demos for both implementations (`tools/format_url.py`,
  `tools/format_url.mjs`), including explicit stdin mode (`-`).
- Static browser demo (`demo/`) that runs the JavaScript reference formatter
  locally on text the user enters. It is a demo only and does not change any
  browser's address-bar copy behaviour.
- 31 shared test vectors (`tests/vectors.json`) covering Bengali (including
  virama conjuncts and a real U+200D joiner sequence), Devanagari, Chinese,
  Japanese, Korean, Arabic (including U+200C shaping), Hebrew, Cyrillic,
  emoji/four-byte UTF-8, combining marks, reserved and double-encoded
  escapes, malformed percent/UTF-8, bidi controls, private-use and
  noncharacters, authority/user-info/port and IPv6 boundaries, and
  query/fragment components.
- Python (`unittest`) and JavaScript (`node:test`) test suites, both wired
  into GitHub Actions.
- Candidate (unbuilt) Chromium patch and required regression-test list,
  Firefox and WebKit/Safari integration notes, and draft messages to
  Chromium, Mozilla, Apple, WHATWG and W3C.

### Fixed

- The Chromium patch index no longer contradicted the patch itself: the
  patch file is included and clearly marked unbuilt/not compile-tested.
- Scheme detection in both reference formatters now follows RFC 3986
  (ASCII-only scheme characters), so a non-ASCII relative-reference prefix
  is not mistaken for a scheme/authority.
- A duplicated Bengali test vector that claimed to cover a joiner but
  contained none was replaced with a sequence containing a genuine
  U+200D ZERO WIDTH JOINER.

### Known limitations

- No browser source tree (Chromium, Firefox, WebKit) is included or built;
  the Chromium patch requires rebasing, regression tests and platform
  clipboard testing before submission.
- The reference formatters deliberately do not decode the authority/IDN
  hostname; browsers must use their own spoof-checked display formatter.
- Unicode general-category data comes from the runtime (Python
  `unicodedata` / JavaScript Unicode property escapes), so the exact set of
  unassigned code points can differ marginally between runtimes; the shared
  vectors use long-stable code points.
