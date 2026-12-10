# Security and privacy considerations

Unicode URL Copy is a clipboard presentation change. It must not weaken URL parsing, origin handling, IDN spoof checks or navigation safety.

## Reporting a vulnerability

Please **do not** open a public issue for a security vulnerability (this
includes IDN-spoofing bypasses, clipboard-format confusion that could leak
credentials, or formatter bugs that turn encoded delimiters into URL syntax).

Report it privately instead:

- Preferred: GitHub **Security → Report a vulnerability** (private security
  advisory) on this repository, if enabled for your view; otherwise
- Email the maintainer: joysriram.sarkar.56@gmail.com

Please include: the affected component (reference formatter, demo, or a
specific browser integration note/patch), the exact input string, the
expected and actual outputs, and why you believe it is a security issue.
Do **not** include real credentials, tokens, or private browsing URLs in a
report — use a minimal synthetic example host such as `example.test`.
Acknowledgement is best-effort; premature public disclosure before a fix or
a documented wontfix decision helps attackers more than users.

Note: this repository contains no production browser code. Reports about
Chrome, Firefox or Safari proper should also be sent to that vendor's
security programme.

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

**Mitigation:** Follow the browser's established display safety policy for bidi controls, zero-width/invisible characters and Unicode noncharacters. Do not create a more permissive policy for copying. Do not indiscriminately block script marks needed for shaping or conjunct formation. In particular, the reference formatters additionally keep the following encoded even where their Unicode category would otherwise allow decoding: lock/key emoji (U+1F510–U+1F513) and other characters that mimic browser security UI such as a padlock, the replacement character U+FFFD (which would mask malformed input), the default-ignorable combining grapheme joiner U+034F, and Unicode tag characters (U+E0001, U+E0020–U+E007F). See the `lock-emoji-remains-escaped`, `replacement-char-remains-escaped`, `tag-character-remains-escaped`, `zero-width-space-remains-escaped` and `combining-grapheme-joiner-remains-escaped` vectors. A browser implementation using its own display formatter (for example Chromium `FormatUrl()`) must confirm what that formatter does with such characters during security review before landing, rather than assuming it matches the reference policy.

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
