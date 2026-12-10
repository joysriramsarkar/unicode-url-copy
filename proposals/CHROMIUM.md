# Draft Chromium issue / feature request

**Title:** Use safe Unicode display formatting for Omnibox plain-text URL copies

## Summary

When a user copies a complete URL from the Omnibox, Chromium currently writes the canonical `GURL::spec()` string to the copied text. This is ASCII and percent-escapes non-ASCII characters, even where the same URL is shown as readable Unicode in the address bar.

Please change the plain-text value for complete URL copies to use Chromium's existing safe URL display formatter, while retaining the canonical `GURL` for URL-aware clipboard formats.

## Suggested implementation

In `components/omnibox/browser/omnibox_text_util.cc`, `omnibox::AdjustTextForCopy()`, format the plain text with a full, non-elided `url_formatter::FormatUrl()` result (existing IDN spoof checks, `base::UnescapeRule::NORMAL`) — but only for complete URL copies. The helper today receives only `sel_min`, which cannot distinguish a complete copy from a partial copy starting at position 0, so thread an explicit `is_complete_url_copy` flag from callers that know the select-all state (`IsSelectAll()` in Views, the popup handler's select-all computation, the iOS selected range). Non-complete copies keep today's canonical `spec()` text byte-for-byte. Preserve `url_from_text`, Reader Mode mapping and Contextual Tasks origin-swapping behaviour. Scope note: the desktop copy path writes only plain text today, so this change targets `text/plain` only; iOS already writes a canonical `UTTypeURL` separately and keeps doing so. Desktop `text/uri-list`/native URL writing is separate future work.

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

Please include Bengali conjuncts, other non-Latin scripts, reserved ASCII escapes, malformed UTF-8, IDN spoof checks, complete vs partial selections (including partials starting at position 0, which require the new completeness flag), security-sensitive characters such as lock emoji (with security review of what `FormatUrl()` does with them), and tests confirming the canonical URL object is unchanged.
