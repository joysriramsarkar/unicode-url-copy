# Changelog

All notable changes to this project are documented here. This project
follows [semantic versioning](https://semver.org/) for the specification and
reference implementations.

## [0.2.0] — Unreleased (browser integration milestone)

External review (rated the v0.1.0 package 7.5/10 as a proposal) identified
two Chromium-critical issues; this section records what was fixed in the
proposal/reference material. **No browser result is claimed:** the Chromium
patch is still unbuilt and no real-browser matrix entries exist yet (see
`docs/BROWSER_TEST_MATRIX.md`).

### Fixed

- **Complete vs partial copies:** Chromium's `AdjustTextForCopy()` receives
  only `sel_min`, which cannot distinguish a complete copy from a partial
  copy starting at position 0. The candidate patch now threads an explicit
  `is_complete_url_copy` flag from callers that know the select-all state
  (Views `IsSelectAll()`, webui popup `is_select_all`, iOS whole-document
  range), and display formatting applies only to complete copies. All other
  copies keep today's canonical text byte-for-byte.
- **Clipboard-format reality:** `SPEC.md` §3.6 and related docs now state
  that the first implementation targets `text/plain` only. Verified against
  Chromium source: the desktop copy path writes no `text/uri-list`/native
  URL flavour today (its URL result feeds events/drag), while iOS already
  writes `UTTypeURL` separately. Additional formats are documented as
  future, per-platform work.
- **Patch API verification:** `FormatUrl()`'s unescape parameter is
  `base::UnescapeRule::Type`; the patch's `base::UnescapeRule::NORMAL` was
  confirmed correct against `url_formatter.h` (`net::UnescapeRule` would
  not compile there). The updated patch applies cleanly to copies of the
  seven inspected current-main files; it remains unbuilt, with remaining
  callers (WebUI toolbar mojom, unit-test call sites, Android) listed as
  blockers in the patch header.

### Added

- Security vectors and formatter hardening: lock/key emoji (U+1F510–U+1F513),
  U+FFFD, Unicode tag characters, zero-width space and U+034F now remain
  encoded in both reference formatters (36 shared vectors).
- Proposed Chromium regression tests in `chromium/tests/`, including
  complete/incomplete copy cases and a lock-emoji case designed to fail
  loudly for security review if `FormatUrl()` decodes it.
- `docs/BROWSER_TEST_MATRIX.md` (browser-level test record incl. Firefox
  preference on/off), `ROADMAP.md`.
- GitHub community files: `CODE_OF_CONDUCT.md`, issue templates (browser
  test report, formatter bug), PR template, vulnerability-reporting
  instructions in `SECURITY.md`, CI/license badges in `README.md`.

### Still pending for a browser-ready claim

- Build the Chromium patch in a real checkout (after completing the
  remaining callers), run the proposed unit tests and per-OS clipboard
  tests, and record exact builds in the browser matrix.
- Real Firefox enabled/disabled matrix results (the manual Bengali
  observation remains a single-machine note until reproduced).
- Security review of `FormatUrl()` handling of sensitive characters.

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
