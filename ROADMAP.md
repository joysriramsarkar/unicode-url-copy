# Roadmap

## v0.1.0 — Proposal package (released)

- Draft specification, explainer and security analysis.
- Python and JavaScript reference formatters verified against one shared
  31-vector corpus, plus CLI demos and a static demo page.
- Candidate (unbuilt) Chromium patch, Firefox/WebKit integration notes,
  draft vendor/standards proposals, GitHub Actions CI.

## v0.2.0 — Browser integration milestone (in progress)

Goal: turn the proposal into a reviewable browser-engine change, starting
with Chromium desktop, without overstating what has actually been built or
tested.

Done:

- [x] Complete-vs-partial copy distinguished by an explicit
      `is_complete_url_copy` flag threaded from callers that know the
      select-all state (Chromium Views `IsSelectAll()`, webui popup
      handler's `is_select_all`, iOS selected-text-range), because
      `AdjustTextForCopy()` otherwise receives only `sel_min`.
- [x] Chromium patch corrected and re-verified: it applies cleanly to the
      inspected current-main copies of the seven touched files. The
      `base::UnescapeRule` type was verified against
      `components/url_formatter/url_formatter.h` (it is **not**
      `net::UnescapeRule`).
- [x] Clipboard-format reality documented: the first Chromium implementation
      targets the plain-text value only. Desktop Views writes no
      `text/uri-list`/native URL flavour from the omnibox copy path today;
      iOS already writes `UTTypeURL` separately. Other formats are future
      work per platform.
- [x] Security vectors for lock/key emoji, U+FFFD, Unicode tag characters,
      zero-width space and U+034F (36 shared vectors total).
- [x] Proposed Chromium regression tests collected in `chromium/tests/`.
- [x] GitHub community files (code of conduct, issue/PR templates,
      vulnerability reporting), browser test matrix, CI/license badges.

Pending (blocks any "browser implementation done" claim):

- [ ] Apply the patch in a real Chromium checkout; update the remaining
      call sites it breaks (webui toolbar mojom interface, omnibox unit
      tests/test utils, Android caller).
- [ ] Build Chromium desktop and run the proposed unit tests
      (`chromium/tests/`) plus clipboard tests per OS.
- [ ] Implement the proposed tests in the Chromium tree and run them.
- [ ] Test Chromium Android separately.
- [ ] Record real Firefox results for `browser.urlbar.decodeURLsOnCopy`
      enabled **and** disabled across the shared corpus
      (`docs/BROWSER_TEST_MATRIX.md`); the manual Bengali-conjunct
      observation so far is a single-machine observation, not a matrix entry.
- [ ] Fill in the browser test matrix (Windows/Linux/macOS/Android) with
      exact builds and inspected clipboard flavours.
- [ ] Security review of `FormatUrl()` behaviour for lock/key emoji and
      other sensitive characters with Chromium reviewers.

## v0.3.0 — Vendor engagement (planned)

- Open the Chromium issue/CL with the compiled, tested patch.
- Open a Mozilla issue proposing default-on for
  `browser.urlbar.decodeURLsOnCopy`, with matrix results attached.
- Ask WebKit/Safari maintainers for feedback via the channels in
  `proposals/APPLE.md`.
- Discuss scope with WHATWG/W3C **before** claiming any standards change:
  address-bar copy is browser UI/clipboard behaviour, so the likely home is
  browser-interoperability guidance rather than a normative URL Standard
  change (`proposals/WHATWG.md`, `proposals/W3C.md`).

## Non-goals (unchanged)

- No change to URL parsing, serialization, navigation or network behaviour.
- No browser extension, bookmarklet, userscript or clipboard monitor.
- No home-grown IDN decoding outside a browser's spoof-checked formatter.
