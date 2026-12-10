## Summary

<!-- What does this change, and under which SPEC.md section? -->

## Checklist

- [ ] `python -m unittest discover -s tests -v` passes
- [ ] `node --test tests/test_reference.mjs` passes
- [ ] Formatter changes include/adjust shared vectors in `tests/vectors.json`
      and **both** implementations pass them
- [ ] Plain-text (`text/plain`) vs canonical-URL effects are explained
- [ ] No display-formatted text is proposed for URL security comparisons
- [ ] No live personal URLs, credentials, tokens, or private query data in
      tests, examples, screenshots, or commit messages
- [ ] Docs updated (`README.md` / `README.bn.md` / `SPEC.md` / `TEST_RESULTS.md`)
      where counts or behaviour changed
- [ ] Browser testing (if any) recorded with browser build, OS, complete vs
      partial selection, and clipboard formats inspected — see
      `docs/BROWSER_TEST_MATRIX.md`
