# Browser test matrix

This is the record for **real-browser** copy/paste testing. The reference
formatter tests (`tests/`) do not substitute for it: they prove what the
reference algorithm does, not what any browser writes to the clipboard.

## How to record a result

1. Use the shared vectors in `tests/vectors.json` (or synthetic
   `example.test` URLs). Never test or report private URLs, credentials,
   tokens or signed query strings.
2. Copy in the three selection modes separately:
   - **Complete** — select-all in the address bar, or the Copy-address
     command/menu item.
   - **Partial from start** — selection begins at the first character but
     does not cover the whole URL. (Expected per `SPEC.md` §3.2: exact
     selected text. Note some engines currently expand from-the-start
     copies to a full URL — record what actually happens.)
   - **Partial elsewhere** — selection starts after the first character.
3. Inspect clipboard flavours directly where the OS allows it; do not infer
   them only from what a paste target displayed. Useful local tools include
   a plain-text editor (plain text), the OS clipboard viewer/history, and
   platform pasteboard inspectors. Record **which tool** you used.
4. For Firefox, run every case twice: `browser.urlbar.decodeURLsOnCopy`
   enabled and disabled, and record both outcomes.
5. File results with the
   [browser test report template](../.github/ISSUE_TEMPLATE/browser_test_report.yml)
   and update the tables below with the issue link and date.

## Status legend

- `not tested` — no credible result recorded yet.
- `manual` — a human copied/pasted and recorded the result (with build + OS).
- `test` — an automated browser/engine test exists and passes (name it).

## Complete-URL copy: plain text

Expected (per SPEC): readable Unicode URL in `text/plain`.

| Browser / engine | Windows | Linux | macOS | Android | iOS |
|---|---|---|---|---|---|
| Chromium desktop | not tested | not tested | not tested | — | — |
| Chromium Android | — | — | — | not tested | — |
| Firefox desktop | not tested | not tested | not tested | — | — |
| Firefox Android | — | — | — | not tested | — |
| Safari | — | — | not tested | — | not tested |

## Cases to run on each cell above

| Case (vector IDs) | Complete copy | Partial from start | Partial elsewhere |
|---|---|---|---|
| Bengali (`bn-wikipedia-mount-rushmore`) | ☐ | ☐ | ☐ |
| Bengali conjuncts (`bn-conjunct-kshamata`, `bn-combining-and-joiner`) | ☐ | ☐ | ☐ |
| Chinese / Japanese / Korean (`zh-chinese`, `ja-japanese`, `ko-korean`) | ☐ | ☐ | ☐ |
| Arabic + RTL (`ar-arabic`, `he-hebrew`, `fa-zwnj-shaping-preserved`) | ☐ | ☐ | ☐ |
| Cyrillic (`ru-cyrillic`) | ☐ | ☐ | ☐ |
| Reserved escapes (`reserved-escapes`, `mixed-ascii-escape-inside-run`) | ☐ | ☐ | ☐ |
| Malformed (`invalid-utf8-overlong`, `truncated-utf8-at-end`, `malformed-percent`) | ☐ | ☐ | ☐ |
| Security-sensitive (`lock-emoji-remains-escaped`, `bidi-isolate-remains-escaped`) | ☐ | ☐ | ☐ |
| Query/fragment (`query-and-fragment`) | ☐ | ☐ | ☐ |

## Clipboard flavours per platform

Record the actual representations offered for a complete-URL copy. Known
starting points from source inspection (Chromium, 2026-12-10):

| Platform path | Plain text | URL-aware representation today |
|---|---|---|
| Chromium desktop (Views omnibox) | Adjusted text string returned by the textfield copy handler | None written by the copy path (the `GURL`/`write_url` outputs feed events/drag only) |
| Chromium iOS omnibox | `UTTypePlainText` = adjusted text | `UTTypeURL` = canonical URL, written separately when `writeURL` |
| Firefox desktop (pref on) | Human-readable percent-decoded URL (documented behaviour) | Record by inspection |

`text/uri-list` and native URL flavours on desktop are a **future**
enhancement in this proposal, not current Chromium behaviour; do not mark
them present until a platform test shows them.

## Results log

Append rows; newest first. Link the filed test-report issue for each row.

| Date | Browser + build | OS | Selection | Vector(s) | Result (plain text) | Flavours inspected | Report |
|---|---|---|---|---|---|---|---|
| — | — | — | — | — | No real-browser matrix results recorded yet. The only browser observation so far is the author's manual Firefox test with `browser.urlbar.decodeURLsOnCopy` enabled, in which complex Bengali conjuncts copied correctly; it still needs reproduction as matrix rows with exact builds. | — | — |
