# Unicode URL Copy — Draft Specification

**Status:** Community proposal, version 0.2.0 (draft)  
**Normative terms:** The words MUST, MUST NOT, SHOULD, SHOULD NOT and MAY are to be interpreted as requirements for a conforming implementation.

## 1. Scope

This specification defines clipboard behaviour when a user explicitly copies a complete URL from a browser's address/location bar. It aims to make the plain-text clipboard value a readable Internationalized Resource Identifier (IRI)-style representation while preserving the canonical URL for machine-oriented consumers.

It does not define URL parsing, URL navigation, network transmission, storage, origin calculation, URL comparison, or the complete rendering policy for address bars.

## 2. Terminology

- **Canonical URL:** The browser engine's parsed and serialized URL representation used for navigation and security-sensitive operations. For special URLs it is normally ASCII with non-ASCII code points percent-encoded and internationalized hostnames represented in canonical IDNA form.
- **Display URL:** The browser's security-reviewed, user-visible representation of a URL. It may contain Unicode path/query characters and a Unicode hostname when the browser's IDN policy determines that display to be safe. The display URL may omit or elide UI text such as a scheme; this specification requires a complete copy to restore the complete URL.
- **Complete URL copy:** A copy operation in which the user selects the entire address-bar URL, invokes the browser's Copy address command, or activates an equivalent explicit copy-address control. Determining completeness requires knowing the selection's extent (start **and** end, or an equivalent select-all state). The selection start position alone — including a start position of 0 — does not establish completeness, because a partial selection may also start at the beginning.
- **Partial selection:** A selection that does not represent the complete URL.
- **IRI text:** The readable Unicode representation intended for a human, not a replacement for the canonical URL used by the engine.

## 3. Core requirements

### 3.1 Complete URL copy

When a complete URL copy is recognised, the user agent:

1. MUST retain the original canonical URL object without mutation.
2. MUST produce a complete URL string, including the scheme and any non-elided components required to identify the same resource.
3. MUST generate its human-readable clipboard value using the same security-reviewed URL display rules used by that user agent, or an equivalent shared formatter. It MUST NOT create a weaker, clipboard-only IDN spoofing policy.
4. MUST write that human-readable value to the clipboard as `text/plain`. This is the primary target of the first implementations of this specification.
5. MAY additionally write the canonical URL to the platform's native URL clipboard representation and to `text/uri-list` where the platform/browser already exposes such a representation on this copy path. When written, those representations MUST contain the canonical URL (see §3.6). A first implementation MUST NOT delay the `text/plain` change until such representations exist.
6. MUST NOT use the display-formatted string for URL equality, origin, permission, certificate, navigation, or other security decisions.
7. MUST determine completeness from explicit selection state (selection extent or select-all), never from the selection start alone. The human-readable formatting in this section MUST be applied only to a complete URL copy as defined in §2.

A user agent MAY omit credentials from clipboard output according to its existing security policy. It MUST NOT unexpectedly add credentials that were not already part of the browser's established copy behaviour.

### 3.2 Partial selection

For a partial selection, the user agent MUST copy the selected visible text as text. It MUST NOT decode, normalize, reserialize, prepend a scheme, or otherwise reinterpret that text solely because it contains URL-looking characters. Existing browser behaviour for rich clipboard flavours may continue where it does not alter the selected plain text.

*Implementation note (Chromium, inspected 2026-12-10):* Chromium's omnibox copy adjustment historically receives only the selection minimum (`sel_min`) and treats any copy starting at position 0 as a whole-URL copy, substituting the full canonical URL even for a partial selection that starts at the beginning. A conforming implementation therefore has to thread explicit complete-selection state from callers that know it (for example `IsSelectAll()` in desktop Views, the popup handler's select-all computation, or the iOS selected-text range). The candidate Chromium patch in this repository gates display formatting on that state while leaving the pre-existing from-the-start substitution semantics unchanged for a first change; whether those semantics themselves should change to match this section is recorded as open question 6 in §9 and must not be silently conflated with the formatting change.

### 3.3 Non-URL text

If the selected address-bar text is a search query, arbitrary text, or an invalid URL, the user agent MUST preserve the selected text as plain text and MUST NOT manufacture a URL clipboard flavour.

### 3.4 Safe Unicode decoding

The human-readable formatter:

- MUST decode valid percent-encoded UTF-8 sequences representing displayable non-ASCII characters, subject to the browser's existing display-safety policy.
- MUST preserve malformed percent-escapes and invalid UTF-8 sequences without lossy replacement.
- MUST NOT indiscriminately decode percent-encoded ASCII reserved delimiters. At minimum, `%2F`, `%3F`, `%23`, `%25` and `%20` MUST remain encoded unless an existing, explicitly specified browser display rule says otherwise and the resulting display string is unambiguous.
- MUST preserve the semantic distinction between encoded data and URL delimiters.
- MUST preserve valid combining marks and script-joining characters required by writing systems, including virama-based Indic conjuncts. Implementations MUST NOT remove combining marks merely because they are non-spacing marks.
- MUST apply bidi-control, invisible-character and noncharacter protections consistent with the browser's safe display policy.
- MUST NOT decode characters that can mimic browser security UI, at minimum lock and key emoji (U+1F510–U+1F513), and MUST keep U+FFFD (replacement character), default-ignorable combining marks such as U+034F, and Unicode tag characters (U+E0001, U+E0020–U+E007F) encoded in the reference policy. A browser display formatter used for copying MUST be verified against such characters during security review (see `SECURITY.md`); if it decodes them, that divergence must be an explicit, reviewed decision, not an accident of reuse.

This section is not an instruction to implement a home-grown Unicode decoder in each clipboard path. Reusing the engine's well-tested URL formatter is preferred.

### 3.5 Internationalized hostnames

The hostname MUST be formatted using the browser's existing IDNA and IDN spoof-checking policy. The clipboard formatter MUST NOT decode Punycode to Unicode by itself or disable mixed-script/confusable checks. If the browser would display a hostname in Punycode for safety, the clipboard's human-readable representation MUST retain that safe display form.

### 3.6 Clipboard representations

For a complete URL copy, implementations MUST expose the first row and MAY expose the others where the platform copy path already supports them:

| Clipboard representation | Value when written |
|---|---|
| `text/plain` (**required**) | Complete, readable Unicode URL (IRI-style text) |
| `text/uri-list` (optional, future) | Canonical URL in the form expected by that format/platform |
| Native URL flavour (optional, where already exposed) | Canonical URL and any established title/metadata |

A user agent MUST follow the platform's clipboard API and security restrictions. This specification does not require every operating system to expose every format.

*Reality check (Chromium, inspected 2026-12-10):* the desktop omnibox copy path writes only the adjusted plain text to the clipboard; its `url_from_text`/`write_url` outputs currently feed event notification and drag-and-drop, not a clipboard URL flavour. The first Chromium implementation of this specification therefore changes only the plain-text value. Chromium on iOS already writes `UTTypeURL` (canonical) alongside `UTTypePlainText`, and that separation is preserved. Adding `text/uri-list` or a native desktop URL flavour is a separate, platform-tested enhancement, not a precondition for the plain-text change.

## 4. Interaction with visible address-bar formatting

A complete URL copy MUST not inherit visual elision that would make the copied address incomplete. If a browser hides `https://`, the copied `text/plain` value SHOULD include it. If the browser displays an IDN as Punycode due to spoof checks, the copied value MUST preserve that representation.

## 5. Compatibility and parsing

A pasted Unicode URL is expected to be accepted by modern URL parsers through their existing IRI/URL input handling. The source browser's canonical URL remains available in the URL clipboard flavour for applications that explicitly request it.

A receiving application may choose a different clipboard representation. This specification guarantees what the source browser writes, not which representation every destination application will prefer.

## 6. Accessibility and internationalisation

Implementations MUST treat text as Unicode scalar values and MUST NOT split a surrogate pair or UTF-8 sequence. Tests MUST include scripts with combining marks, shaping behaviour, bidirectional text and non-Latin path/query values. Matching visual appearance is not a requirement; preserving the underlying sequence and equivalent URL meaning is.

## 7. Conformance tests

A conforming implementation MUST pass the shared tests in `tests/` and browser-specific tests covering:

- Complete copy from address bar.
- Copy-address command/menu item.
- Keyboard shortcut.
- Partial selection, in three forms: starting after the beginning, starting at the beginning but not covering the whole URL, and ending at the end but not starting at the beginning. The implementation must demonstrate how it distinguishes these from a complete copy (explicit selection state), not merely that `sel_min`/`selection_start == 0`.
- Search text and malformed URL.
- Encoded UTF-8 in path, query and fragment.
- Reserved ASCII escapes and double encoding.
- Bengali conjuncts and combining marks.
- Chinese, Japanese, Korean, Arabic and Cyrillic samples.
- IDN safe-display and spoofing cases.
- Security-sensitive characters: lock/key emoji, bidi controls and isolates, U+FFFD, Unicode tag characters, zero-width and default-ignorable characters (vectors `lock-emoji-remains-escaped`, `bidi-isolate-remains-escaped`, `replacement-char-remains-escaped`, `tag-character-remains-escaped`, `zero-width-space-remains-escaped`, `combining-grapheme-joiner-remains-escaped`).
- Clipboard format inspection on each supported OS, recording only the representations the copy path actually writes (on desktop Chromium today: plain text only; on Chromium iOS: plain text plus `UTTypeURL`). Optional formats in §3.6 must be tested before being claimed.
- Firefox: the shared corpus run with `browser.urlbar.decodeURLsOnCopy` both enabled and disabled, with exact builds recorded in `docs/BROWSER_TEST_MATRIX.md`.

## 8. Privacy

The feature MUST NOT introduce telemetry containing copied URLs. Any optional telemetry MUST be aggregate, opt-in or governed by the browser's established privacy review and MUST NOT record clipboard content.

## 9. Open questions for standards discussion

1. Should `text/uri-list`, in implementations that eventually write it, contain the canonical ASCII URI or an IRI-form value? (Desktop Chromium writes no such representation today; this is deferred future work, see §3.6.)
2. Should the readable `text/plain` output be exactly the browser's current fully formatted address-bar string, or a complete non-elided variant of the same formatter?
3. How should credential-bearing URLs be handled consistently across platforms?
4. Should the behaviour be mandatory for all complete address-bar copies or configurable by user preference/enterprise policy?
5. Which existing URL display unescape rules should be normatively referenced, rather than copied into a new algorithm?
6. Should a partial selection that starts at the beginning of the address bar be copied exactly (this specification's §3.2), or is an existing engine behaviour that expands it to the full URL (Chromium's current `sel_min == 0` substitution) acceptable to retain? This is a behaviour change separate from Unicode formatting and needs explicit vendor/user-expectation discussion.
7. How should completeness be threaded through non-Views omnibox paths (for example a WebUI toolbar whose copy interface currently carries only a selection start, and Android)?

These questions are intentionally left open for implementer and standards-group feedback.
