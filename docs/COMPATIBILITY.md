# Compatibility notes

The live record is [BROWSER_TEST_MATRIX.md](BROWSER_TEST_MATRIX.md): which
cases were actually run, on which builds, and which clipboard flavours were
inspected. This page explains how to read that matrix.

## What this can guarantee

The source browser can write a readable Unicode `text/plain` value for a
complete-URL copy. Where the platform path already exposes a URL-aware
representation (for example Chromium iOS's `UTTypeURL`), a canonical URL
can be kept alongside it. Exact partial-selection behaviour additionally
requires the implementation to know the selection extent, not just its
start (see `SPEC.md` §3.2).

## What this cannot guarantee

The receiving application chooses which clipboard representation to read. A text editor usually consumes plain text; a browser, office app or link manager may prefer a native URL flavour or `text/uri-list` **where the source actually wrote one**. That destination may therefore display or store the canonical encoded URL. Source-browser changes alone cannot force every destination app to prefer `text/plain`.

## Reality check: formats written today (Chromium, inspected 2026-12-10)

- **Desktop (Views):** the omnibox copy path writes only the adjusted plain
  text. Its separate `GURL`/`write_url` results feed copy-event
  notification and drag-and-drop, not a clipboard URL flavour. There is no
  `text/uri-list` or native URL clipboard data from this path today.
- **iOS:** the pasteboard item carries `UTTypePlainText` (adjusted text)
  and, when a URL was recognized, `UTTypeURL` (canonical).

So `text/uri-list`/native desktop flavours are **future enhancements** in
this proposal. Matrix cells must record them as absent until a platform
test shows otherwise.

## Required platform matrix

Test complete-address copying and pasting with at least:

- Windows: Notepad, a Chromium browser address bar, Firefox address bar, and a rich-text app.
- macOS: TextEdit, Safari, Firefox and a rich-text app.
- Linux: a GTK text editor, a Qt text editor, Firefox and Chromium.
- Android: a plain-text editor, Chrome/Firefox address bar and the system share/paste surfaces.
- iOS: Safari/Firefox address bar and a plain-text editor, where platform APIs permit inspection.

Record the actual clipboard flavours; do not infer them from the visual paste result alone. Use the
browser test report template in `.github/ISSUE_TEMPLATE/` and log results in
[BROWSER_TEST_MATRIX.md](BROWSER_TEST_MATRIX.md).

## Expected behaviour

| Scenario | `text/plain` | URL-aware clipboard data |
|---|---|---|
| Complete URL copied | Readable Unicode IRI | Canonical URL **where the path already writes one** (iOS today; desktop Chromium: none yet) |
| Partial selection | Exact selected text | No URL format unless existing UI semantics require one |
| Search query | Exact selected text | None |
| Unsafe IDN display | Browser-approved Punycode form | Canonical URL where written |
| Invalid UTF-8 escape | Preserved escaped sequence | Canonical URL where written, if parser accepts it |
