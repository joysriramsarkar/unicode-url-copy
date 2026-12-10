# Draft discussion starter for W3C Clipboard API

**Title:** Interoperable plain-text and URI clipboard representations for international URLs copied from browser chrome

## Problem

Browser chrome may display a safe Unicode URL but copy the ASCII percent-encoded canonical form as plain text. Users then see encoded bytes instead of the URL they intended to share.

## Proposal

Discuss guidance for user-agent chrome (not web-page script) when copying a complete URL:

- `text/plain` contains the browser's safe, complete human-readable IRI-style representation;
- `text/uri-list` and native URL formats preserve a canonical machine-readable value where supported;
- URL display and IDN security policy remains owned by the browser;
- partial selection remains exact.

## Existing specification hook

The Clipboard API lists `text/uri-list` among optional clipboard types that user agents may expose when the corresponding native clipboard type exists. The proposal builds on multi-format clipboard data, but does not assume that all platforms support identical flavours. Browser reality today is uneven: Chromium's desktop omnibox copy writes only plain text, while Chromium iOS writes plain text plus a canonical URL representation — which is why the first implementation step proposed here is the plain-text value, with additional representations treated as per-platform follow-ups rather than assumed.

## Questions

- Should Clipboard API provide a note or example for Unicode IRI plain-text values paired with canonical URI values?
- Can the specification clarify that the source app may expose multiple equivalent representations and the destination chooses one?
- Is browser chrome copy behaviour in scope for this specification, or should the work live in a separate browser-UI interoperability document?

This draft does not propose allowing untrusted web content to write arbitrary native clipboard types.
