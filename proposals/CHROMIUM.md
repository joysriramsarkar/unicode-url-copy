# Draft Chromium issue / feature request

**Title:** Use safe Unicode display formatting for Omnibox plain-text URL copies

## Summary

When a user copies a complete URL from the Omnibox, Chromium currently writes the canonical `GURL::spec()` string to the copied text. This is ASCII and percent-escapes non-ASCII characters, even where the same URL is shown as readable Unicode in the address bar.

Please change the plain-text value for complete URL copies to use Chromium's existing safe URL display formatter, while retaining the canonical `GURL` for URL-aware clipboard formats.

## Suggested implementation

In `components/omnibox/browser/omnibox_text_util.cc`, `omnibox::AdjustTextForCopy()`, replace only the plain-text assignment from `url.spec()` with a full, non-elided `url_formatter::FormatUrl()` result using the existing IDN spoof checks and normal unescaping rules. Preserve `url_from_text`, Reader Mode mapping and Contextual Tasks origin-swapping behaviour.

## Reproduction

1. Open `https://bn.wikipedia.org/wiki/মাউন্ট_রাশমোর`.
2. Copy the complete URL from the address bar.
3. Paste into a plain-text editor.
4. Compare the visible address-bar string with the pasted value.

## Expected

`text/plain` contains `https://bn.wikipedia.org/wiki/মাউন্ট_রাশমোর` (assuming the browser's display formatter considers all parts safe).

## Actual

The path is copied in percent-encoded UTF-8 form.

## Tests

Please include Bengali conjuncts, other non-Latin scripts, reserved ASCII escapes, malformed UTF-8, IDN spoof checks, partial selections and tests confirming the canonical URL object is unchanged.
