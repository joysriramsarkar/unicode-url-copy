# Test results

Last full run: **2026-12-10**, on the v0.2.0 (unreleased) tree.

## Python reference formatter

```text
$ python --version
Python 3.14.6

$ python -m unittest discover -s tests -v
...
Ran 11 tests in 0.055s

OK
```

The same suite was also run with Python 3.13.5 (Debian/WSL):
`Ran 11 tests ... OK`.

## JavaScript reference formatter

```text
$ node --version
v24.18.0

$ node --test tests/test_reference.mjs
...
ℹ tests 11
ℹ pass 11
ℹ fail 0
```

## Shared corpus

Both suites load and verify all **36 vectors** in `tests/vectors.json`
(Bengali including a U+200D joiner sequence, Devanagari, Chinese, Japanese,
Korean, Arabic including U+200C shaping, Hebrew, Cyrillic, emoji, combining
marks, reserved/double-encoded escapes, malformed percent and UTF-8, bidi
controls, private use, noncharacters, authority/IPv6 boundaries,
query/fragment cases, and the security-sensitive set: lock emoji, U+FFFD,
Unicode tag characters, zero-width space and U+034F), plus idempotence,
raw-Unicode, relative-reference, empty-input and type-validation checks.

Both command-line demos were run against the motivating Bengali Wikipedia
URL and produced:

```text
https://bn.wikipedia.org/wiki/মাউন্ট_রাশমোর
```

Piping a URL through stdin (`-`) was also verified for both CLIs, including
tolerance of a UTF-8 BOM added by Windows shells.

## Chromium candidate patch

`git apply --check` and `git apply` succeed on copies of the seven
inspected chromium/chromium `main` files (2026-12-10) touched by
`chromium/patches/0001-unicode-url-plain-text-copy.patch`
(omnibox text util, edit model, desktop Views, webui popup handler, iOS
text controller), with the `is_complete_url_copy` argument threaded
consistently through the patched call sites (verified by grep on the
patched copies). This proves the patch applies to that source shape; it
has **not** been compiled, and remaining callers (WebUI toolbar mojom,
existing unit-test/test-util call sites, Android) still block compilation —
see the blockers in the patch header and `chromium/INTEGRATION.md`.

## Demo page

Serving the repository root with `python -m http.server` returned HTTP 200
for `/demo/`, `/reference/javascript/unicode_url_copy.mjs` and
`/tests/vectors.json`. The demo's formatter logic is the same module covered
by the Node tests above; interactive copy-button behaviour was not
browser-tested in this run.

**Scope of these results:** only the Python and JavaScript reference
formatters, their CLIs, the shared corpus and the static demo were executed.
No Chromium, Firefox, WebKit or Safari source tree was built or modified,
and no real-browser copy/paste results are recorded yet
(`docs/BROWSER_TEST_MATRIX.md` is still `not tested` throughout).
The Chromium candidate patch is uncompiled and requires completing the
remaining callers, rebasing, regression tests, platform clipboard testing
and upstream review.
