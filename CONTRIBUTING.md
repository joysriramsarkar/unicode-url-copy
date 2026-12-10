# Contributing

Thanks for helping make international URLs easier to read and share.

## Before proposing a change

1. Read `SPEC.md` and `SECURITY.md`.
2. Add or update a test vector before changing the formatter.
3. Explain whether the change affects `text/plain`, canonical URL data, or both.
4. Never use display-formatted text for URL security comparisons.

## Run tests

```bash
python -m unittest discover -s tests -v
node --test tests/test_reference.mjs
```

Both the Python (`reference/python/`) and JavaScript
(`reference/javascript/`) formatters must pass every shared vector in
`tests/vectors.json`. If a behaviour change is intended, update the vectors
first and make both implementations pass them; a vector that only one
implementation passes is a bug in one of them (or an unrecorded, intentional
difference that must be documented).

## Test-vector rules

Each vector should include:

- a short stable ID;
- a category;
- an input URL;
- the expected plain-text output;
- a sentence explaining why the case matters.

Include both ordinary and adversarial cases. Do not add live personal URLs or URLs containing credentials, access tokens or private query data.

## Browser test reports

A useful report includes browser name, exact version/build, operating system and version, whether the whole URL or a partial selection was copied, clipboard formats inspected, and the exact test vector ID. Do not attach private browsing URLs. Use the browser test report issue template (`.github/ISSUE_TEMPLATE/browser_test_report.yml`) and record results in `docs/BROWSER_TEST_MATRIX.md`. For security vulnerabilities, follow `SECURITY.md` instead of opening a public issue, and follow `CODE_OF_CONDUCT.md` in all project spaces.

## Standards contributions

The `proposals/` files are drafts. Before submitting to a standards group or browser vendor, read that organisation's current contribution, patent, copyright and code-of-conduct policies. A repository licence does not override those policies.
