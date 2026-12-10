# Draft Mozilla issue / feature request

**Title:** Consider making `browser.urlbar.decodeURLsOnCopy` default-on

Firefox already exposes `browser.urlbar.decodeURLsOnCopy`, documented as controlling whether copying the entire location-bar URL puts a human-readable percent-decoded URL on the clipboard. The default is currently documented as `false`.

Please consider making the behaviour default-on after validating compatibility, IDN and reserved-escape handling against an interoperable test corpus.

A user test for this proposal reports that the enabled preference correctly preserves Bengali, including complex conjuncts. The attached repository adds test vectors for Bengali, Chinese, Japanese, Korean, Arabic, Cyrillic, reserved escapes, malformed UTF-8 and IDNs.

The request is limited to complete address-bar URL copies; partial selection and non-URL text should remain unchanged.
