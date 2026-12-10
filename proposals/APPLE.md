# Draft Apple Feedback Assistant request

**Title:** Copy the readable Unicode URL from Safari's address bar

When Safari displays a URL containing non-Latin text in readable Unicode, copying the complete address currently may put a percent-encoded form into plain text. This makes links difficult to read and share for users of Bengali and other writing systems.

Please make a complete address-bar copy put Safari's safe, full Unicode display URL in the plain-text pasteboard representation, while retaining the canonical URL in a URL-aware pasteboard representation. The change should reuse Safari's existing IDN spoof protection, preserve partial selections exactly, and avoid decoding reserved URL delimiters.

A Firefox implementation already offers this behaviour behind `browser.urlbar.decodeURLsOnCopy`; a Bengali test including complex conjuncts succeeded when enabled.
