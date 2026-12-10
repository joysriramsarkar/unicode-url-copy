# Firefox integration

## Existing preference

Firefox documents:

```text
browser.urlbar.decodeURLsOnCopy
```

Current documented default: `false`.

The preference controls whether copying the entire URL from the location bar puts a human-readable (percent-decoded) URL on the clipboard.

Official docs: https://source.firefox.dev/docs/browser/urlbar/preferences.html

## Project proposal

1. Reproduce the complete shared test corpus with the preference off and on.
2. Confirm how Firefox treats `%20`, `%2F`, `%3F`, `%23`, `%25`, malformed UTF-8, IDNs and credentials.
3. Check whether the preference is limited to complete URL selection and whether all desktop platforms behave the same.
4. If the behaviour passes security and compatibility review, propose making the preference default `true`.
5. Add the shared vectors as regression tests where appropriate.

The project's author manually reports successful copying of complex Bengali conjuncts with the preference enabled. This is a useful real-world observation; upstream tests are still needed. Status: **not yet reproduced as matrix entries** — recording the shared corpus with the preference enabled *and* disabled, exact builds, partial-selection cases and inspected clipboard flavours in `../docs/BROWSER_TEST_MATRIX.md` remains pending (v0.2.0 roadmap item), so no Firefox compatibility claim beyond that single manual observation should be made yet.

## Do not assume

- Do not assume that every Firefox platform/version uses identical clipboard flavours.
- Do not assume the current preference already satisfies every requirement in `SPEC.md`.
- Do not replace Mozilla's security formatter with the Python reference implementation.
