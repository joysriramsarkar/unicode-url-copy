# Test results

Last full run: **2026-12-10**, on the completed v0.1.0 tree.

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

Both suites load and verify all **31 vectors** in `tests/vectors.json`
(Bengali including a U+200D joiner sequence, Devanagari, Chinese, Japanese,
Korean, Arabic including U+200C shaping, Hebrew, Cyrillic, emoji, combining
marks, reserved/double-encoded escapes, malformed percent and UTF-8, bidi
controls, private use, noncharacters, authority/IPv6 boundaries, and
query/fragment cases), plus idempotence, raw-Unicode, relative-reference,
empty-input and type-validation checks.

Both command-line demos were run against the motivating Bengali Wikipedia
URL and produced:

```text
https://bn.wikipedia.org/wiki/মাউন্ট_রাশমোর
```

Piping a URL through stdin (`-`) was also verified for both CLIs, including
tolerance of a UTF-8 BOM added by Windows shells.

## Chromium candidate patch

`git apply --stat chromium/patches/0001-unicode-url-plain-text-copy.patch`
parses cleanly (2 files changed, 25 insertions, 5 deletions). This only
proves the patch file is structurally well-formed; it has **not** been
applied to, built in, or tested against a Chromium checkout.

## Demo page

Serving the repository root with `python -m http.server` returned HTTP 200
for `/demo/`, `/reference/javascript/unicode_url_copy.mjs` and
`/tests/vectors.json`. The demo's formatter logic is the same module covered
by the Node tests above; interactive copy-button behaviour was not
browser-tested in this run.

**Scope of these results:** only the Python and JavaScript reference
formatters, their CLIs, the shared corpus and the static demo were executed.
No Chromium, Firefox, WebKit or Safari source tree was built or modified.
The Chromium candidate patch is uncompiled and requires rebasing,
regression tests, platform clipboard testing and upstream review.
