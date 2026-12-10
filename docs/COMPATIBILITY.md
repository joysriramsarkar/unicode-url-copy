# Compatibility notes

## What this can guarantee

The source browser can write a readable Unicode `text/plain` value and keep a canonical URL in a URL-aware clipboard flavour. It can also preserve exact partial selections.

## What this cannot guarantee

The receiving application chooses which clipboard representation to read. A text editor usually consumes plain text; a browser, office app or link manager may prefer a native URL flavour or `text/uri-list`. That destination may therefore display or store the canonical encoded URL. Source-browser changes alone cannot force every destination app to prefer `text/plain`.

## Required platform matrix

Test complete-address copying and pasting with at least:

- Windows: Notepad, a Chromium browser address bar, Firefox address bar, and a rich-text app.
- macOS: TextEdit, Safari, Firefox and a rich-text app.
- Linux: a GTK text editor, a Qt text editor, Firefox and Chromium.
- Android: a plain-text editor, Chrome/Firefox address bar and the system share/paste surfaces.
- iOS: Safari/Firefox address bar and a plain-text editor, where platform APIs permit inspection.

Record the actual clipboard flavours; do not infer them from the visual paste result alone.

## Expected behaviour

| Scenario | `text/plain` | URL-aware clipboard data |
|---|---|---|
| Complete URL copied | Readable Unicode IRI | Canonical URL |
| Partial selection | Exact selected text | No URL format unless existing UI semantics require one |
| Search query | Exact selected text | None |
| Unsafe IDN display | Browser-approved Punycode form | Canonical URL |
| Invalid UTF-8 escape | Preserved escaped sequence | Canonical URL if parser accepts it |
