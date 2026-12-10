# Explainer: Copy the readable URL users already see

## Summary

A browser can display an international URL in readable Unicode form and still copy an ASCII percent-encoded form when the user copies the whole address bar. Both strings may identify the same resource, but the copied version is unnecessarily difficult to read, share, quote, inspect or edit for users of non-Latin scripts.

Unicode URL Copy proposes that a browser's complete address-bar copy put its safe, fully formatted Unicode URL in `text/plain`, while preserving the canonical URL in URL-aware clipboard formats. It is a small UI/clipboard change, not a new URL protocol.

## User problem

Example:

- Readable address: `https://bn.wikipedia.org/wiki/মাউন্ট_রাশমোর`
- Current copied text in some browsers: `https://bn.wikipedia.org/wiki/%E0%A6%AE%E0%A6%BE%E0%A6%89%E0%A6%A8%E0%A7%8D%E0%A6%9F_%E0%A6%B0%E0%A6%BE%E0%A6%B6%E0%A6%AE%E0%A7%8B%E0%A6%B0`

The second form is technically valid and useful for transport, but it is not what the user saw. The problem applies to any non-ASCII script; Bengali is one clear example.

## Prior art

Firefox documents `browser.urlbar.decodeURLsOnCopy` as a preference that makes copying the entire URL from the location bar put a human-readable, percent-decoded URL on the clipboard. A user test accompanying this proposal reports that enabling the preference correctly copies Bengali, including complex conjuncts. This demonstrates that the desired user-facing behaviour is practical in at least one browser implementation.

Chromium has a separate omnibox copy path. Its current source comments explicitly say that recognized URLs are copied as the `GURL` spec, which is pure ASCII and percent-escaped. Chromium also has `url_formatter::FormatUrl()`, a safe display formatter that converts safe IDNs to Unicode and decodes percent-encoded UTF-8 in path/query components. The proposed Chromium change is therefore to reuse a formatter Chromium already maintains, rather than inventing a second decoder.

## Design principles

### Keep canonical data separate from human text

A canonical URL is for parsing, navigation, comparison and transport. A display URL is for humans. The browser already needs both concepts. Clipboard output should preserve that distinction rather than forcing one representation to serve every consumer.

### Let the browser's security formatter decide what is safe to show

Hostnames are especially sensitive: converting every Punycode label to Unicode can expose users to mixed-script and confusable-domain attacks. Browser URL formatters already implement spoof checks. The clipboard path must reuse them.

### Preserve URL syntax

Blind `decodeURIComponent()` on a complete URL is wrong. It can turn encoded reserved characters into delimiters and alter meaning. Only valid encoded UTF-8 non-ASCII characters should become readable, under the browser's display rules. ASCII escapes such as `%2F`, `%3F`, `%23`, `%20` and `%25` should remain encoded in this proposal.

### Preserve exact user selection

The special behaviour applies to a complete recognized URL, not arbitrary text or partial selection. If a user selects one word or one segment in the address bar, the browser should copy exactly what was selected.

## Clipboard model

Recommended values for a complete URL copy:

- `text/plain`: the complete, human-readable Unicode URL. **This is the first implementation target.**
- `text/uri-list`: canonical URL, where a platform copy path already writes it (optional future enhancement).
- Native OS URL flavour: canonical URL and established metadata, where already exposed (Chromium iOS already does this via `UTTypeURL`).

Two reality checks shape the rollout. First, what a browser writes today differs by platform: Chromium's desktop omnibox copy path writes only the adjusted plain text (its separate URL result currently feeds events/drag handling), whereas Chromium iOS writes plain text and a canonical URL representation side by side. The proposal therefore changes the plain-text value first and treats additional desktop clipboard formats as separate, platform-tested work. Second, completeness cannot be inferred from where a selection starts: an implementation must be told whether the selection covers the whole address-bar text (for example via `IsSelectAll()`), because a partial copy can also start at the beginning.

This lets a text editor show the Unicode URL while URL-aware applications retain a robust machine-readable value where such a representation exists. There is an unavoidable platform caveat: a receiving app chooses which clipboard representation to consume. The source browser can provide the right formats, but cannot force every destination app to choose `text/plain`.

## Why not an extension or userscript?

An extension cannot reliably own every browser's address-bar copy operation, and extensions do not provide a single cross-browser default for native clipboard flavours. The proposal belongs in browser UI/engine code and should become normal behaviour, not a user-installed workaround.

## Why not change the URL Standard parser?

The network URL and canonical serialization are not broken. Changing parsing or serialization would be a much broader compatibility and security risk. This proposal only changes the human-facing plain-text representation written during a user-initiated copy operation.

## Rollout

1. Land a shared test corpus and a Chromium desktop prototype.
2. Validate clipboard flavours on Windows, macOS and Linux.
3. Validate Chromium Android/iOS separately.
4. Ask Mozilla to make its existing preference default-on after security and compatibility review.
5. Discuss equivalent behaviour with WebKit browser vendors and Apple.
6. Bring an explainer and interoperable tests to the relevant standards groups if there is interest in formal cross-browser requirements.

## Success criteria

- Complete copy from the address bar produces readable Unicode in a plain-text editor.
- Bengali conjuncts, vowel signs and combining sequences are preserved byte-for-byte as Unicode scalar sequences.
- The canonical URL remains unchanged and continues to navigate to the same resource.
- ASCII reserved escapes are not accidentally reinterpreted.
- IDN spoof protection is identical to the browser's existing display policy.
- Partial text selections and search queries are not changed.
