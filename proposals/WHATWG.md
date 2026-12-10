# Draft discussion starter for WHATWG

**Title:** Human-readable Unicode text when copying a complete URL from a browser address bar

## Problem

A browser may display a readable Unicode URL but place a percent-encoded ASCII serialization on the clipboard when the user copies the complete address bar. This is technically valid, but creates a poor experience for users whose URLs contain non-ASCII scripts.

## Proposal

Define or discuss interoperable guidance for complete address-bar URL copying:

- preserve the canonical URL object and URL parser/serializer unchanged;
- place a safe, complete display-formatted IRI in `text/plain`;
- preserve canonical URL data in URL-aware clipboard formats;
- reuse the browser's existing IDN spoof checks and display rules;
- preserve partial selections exactly, distinguishing complete from partial copies by the selection's extent (a selection starting at position 0 is not necessarily complete);
- do not decode reserved ASCII escapes indiscriminately.

## Prior art

Firefox documents `browser.urlbar.decodeURLsOnCopy`, which makes complete location-bar URL copying human-readable. Chromium's URL formatter already has safe display formatting for IDNs and percent-encoded UTF-8 URL components, while its omnibox copy helper currently uses the canonical URL spec for the copied text.

## Questions for discussion

1. Is this topic in scope for WHATWG URL, or is it best handled as browser UI/clipboard guidance outside the URL Standard?
2. Is there existing normative language for a browser's human-readable URL representation that clipboard behaviour can reuse?
3. Should the canonical URL be retained in a separate URL clipboard flavour while `text/plain` contains IRI text?
4. What compatibility tests would be appropriate?

This is a discussion starter, not a formal pull request or claim of group endorsement. The likely scope should be confirmed with editors before proposing normative URL Standard changes.
