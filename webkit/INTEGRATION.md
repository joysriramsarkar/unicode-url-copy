# WebKit and Safari integration

WebKit is a browser engine. Safari's address bar and its copy-address UI are application-level components controlled by Apple. A change to WebKit alone cannot guarantee a change to Safari's address-bar copy command.

## Proposed work

1. Identify the address-bar owner for each WebKit-based browser being targeted.
2. Find the complete-address copy path and the native pasteboard writer.
3. Use the browser's existing URL display and IDN spoof-checking functions.
4. Write the full readable Unicode URL to the plain-text pasteboard type.
5. Keep canonical URL data in the established URL pasteboard type.
6. Add tests for full selection, partial selection, IDNs, reserved escapes, invalid UTF-8 and complex Indic shaping.

## Safari

A Safari change needs Apple's participation. Prepare a concise Feedback Assistant report with:

- the Bengali Wikipedia reproduction URL;
- the exact expected and actual copied strings;
- the tested Safari/macOS version;
- the Firefox preference result as evidence that the UX is feasible;
- a request to make whole-address copy use a readable Unicode plain-text value while preserving a canonical URL pasteboard representation.

Do not claim that WebKit has accepted or implemented this proposal until an upstream change is merged and released.
