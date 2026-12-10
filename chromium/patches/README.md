# Chromium patch status

A **candidate patch** is included:
[0001-unicode-url-plain-text-copy.patch](0001-unicode-url-plain-text-copy.patch),
against the Chromium `main` source shape inspected on 2026-12-10
(components omnibox text util, edit model, desktop Views omnibox, webui
popup handler, and the iOS omnibox text controller).

Verified so far: the patch **applies cleanly** (`git apply --check`, then
applied) to copies of those seven inspected files downloaded from
chromium/chromium `main`, and the `is_complete_url_copy` argument is
threaded consistently through the patched call sites.

**NOT built, NOT compile-tested, NOT ready to submit.** Before use it must:

1. be rebased onto a named Chromium commit;
2. complete the remaining signature callers listed as blockers in the
   patch header (WebUI toolbar mojom interface, the existing
   `omnibox_text_util_unittest.cc` / `webui_test_utils.cc` call sites, and
   the Android caller in that checkout);
3. build, with the regression tests in [../tests/](../tests/) implemented
   in the Chromium tree and passing;
4. pass browser-level clipboard tests (plain text only on desktop today;
   plain text + `UTTypeURL` on iOS) on Windows, macOS and Linux, plus
   Android/iOS separately — see `../../docs/BROWSER_TEST_MATRIX.md`;
5. pass Chromium formatting, presubmit and CQ, including security review
   of `FormatUrl()` behaviour for sensitive characters.

The design rationale, verified source facts and caller inventory are in
[../INTEGRATION.md](../INTEGRATION.md). Avoid submitting a patch derived
only from copied snippets of a moving `main` branch.
