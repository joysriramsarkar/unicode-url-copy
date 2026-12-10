# Chromium patch status

A **candidate patch** is included:
[0001-unicode-url-plain-text-copy.patch](0001-unicode-url-plain-text-copy.patch),
against the Chromium source shape inspected for this proposal
(`components/omnibox/browser/omnibox_text_util.cc` /
`omnibox_text_util.h`, base blob
`8203a5a643ecfb0afc41ba04a6322ace6821b7af`).

**Status: NOT built, NOT compile-tested, NOT ready to submit.** The patch has
not been applied to a Chromium checkout in this repository. Before use it
must be:

1. rebased onto a named Chromium commit and checked against that revision's
   `url_formatter::FormatUrl()` signature and include/GN dependencies;
2. built, with the regression tests in [PROPOSED_TESTS.md](PROPOSED_TESTS.md)
   implemented and passing;
3. tested at browser level for the `text/plain` and native URL clipboard
   flavours on Windows, macOS and Linux, plus Android separately;
4. run through Chromium formatting, presubmit and CQ.

The design rationale and source-level integration notes are in
[../INTEGRATION.md](../INTEGRATION.md). Avoid submitting a patch derived only
from copied snippets of a moving `main` branch.
