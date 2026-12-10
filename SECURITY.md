# Security and privacy considerations

Unicode URL Copy is a clipboard presentation change. It must not weaken URL parsing, origin handling, IDN spoof checks or navigation safety.

## Threats and mitigations

### 1. Homograph and mixed-script domains

**Threat:** A Punycode hostname may visually resemble a trusted hostname when converted to Unicode.

**Requirement:** Never decode IDN labels in a clipboard-only code path. Reuse the browser's safe URL display formatter and the same spoof-check result used in the address bar. If the address bar shows Punycode, the human-readable clipboard output must also show Punycode.

### 2. Encoded delimiters changing meaning

**Threat:** Turning `%2F` into `/`, `%3F` into `?`, `%23` into `#`, or `%25` into `%` can change how a receiving parser interprets the URL.

**Mitigation:** Decode only valid percent-encoded UTF-8 sequences representing non-ASCII displayable characters. Preserve ASCII percent escapes. Never repeatedly decode a value.

### 3. Invalid UTF-8 and malformed percent escapes

**Threat:** Lossy replacement could change the copied address or hide malformed input.

**Mitigation:** Keep invalid sequences escaped, exactly as received. Do not replace them with U+FFFD in a way that changes the text silently.

### 4. Bidi controls and invisible characters

**Threat:** Directional controls and invisible formatting characters can make a URL appear different from its underlying order.

**Mitigation:** Follow the browser's established display safety policy for bidi controls, zero-width/invisible characters and Unicode noncharacters. Do not create a more permissive policy for copying. Do not indiscriminately block script marks needed for shaping or conjunct formation.

### 5. Combining marks and script shaping

**Threat:** Overly broad “remove invisible characters” filters can corrupt legitimate Indic and other writing systems.

**Mitigation:** Preserve valid Unicode combining marks, viramas and grapheme-forming sequences. Test real Bengali sequences, including conjuncts, rather than testing only isolated letters.

### 6. Credentials

**Threat:** A URL may contain username/password fields.

**Mitigation:** Preserve each browser's established credential-copy policy. Do not newly expose credentials because a formatter was changed. A browser may choose to omit credentials from both plain-text and native URL clipboard values, but that is a separate user-visible policy decision.

### 7. Clipboard format confusion

**Threat:** Some destination apps prefer native URL formats over `text/plain` and may show a canonical encoded value.

**Mitigation:** Test destination applications. Keep formats clearly defined and canonical. Do not claim the source browser can control the format chosen by every paste target.

### 8. Clipboard content telemetry

**Threat:** Recording copied URLs would expose browsing history and sensitive query values.

**Mitigation:** Do not add clipboard-content telemetry. Avoid URL samples in crash reports or metrics.

## Security invariants

- The internal canonical URL object is unchanged.
- The copy formatter is display-only.
- No formatted URL is used for origin, permission, security or equality checks.
- IDN spoof checks are not bypassed.
- Invalid percent/UTF-8 input is not silently repaired.
- Partial selection remains exact.
