# Proposed Chromium regression tests

Status: **proposed, not yet in any Chromium tree and not compiled.**
`omnibox_text_util_unicode_copy_unittest.cc` contains `TEST_F` bodies to be
appended to the existing fixture in Chromium's
`components/omnibox/browser/omnibox_text_util_unittest.cc`
(`OmniboxTextUtilTest`, verified present on main 2026-12-10, with existing
`AdjustTextForCopy` and `AdjustTextForCopyReaderMode` tests). Do not add it
as a separate build target.

## Required mechanical updates in the Chromium tree

Applying `../patches/0001-unicode-url-plain-text-copy.patch` changes the
`AdjustTextForCopy()` signatures, so before the snippet can run:

1. `omnibox_text_util_unittest.cc`: the table-driven `AdjustTextForCopy`
   test passes `input[i].sel_start` — add an `is_complete_url_copy` field to
   the input struct (default `true` for the existing rows; the existing
   expectations are canonical-spec outputs for what are effectively
   incomplete/exact-copy cases, so set the flag per-row to match each row's
   documented intent and adjust `expected_output` only where a Unicode
   complete-copy expectation is intended), then pass it after `sel_start`.
   The `AdjustTextForCopyReaderMode` test passes `true`.
2. `chrome/browser/ui/views/toolbar/webui_test_utils.cc`: pass the test's
   intended completeness (`true` for its complete-copy scenarios).
3. Resolve the remaining signature callers listed as blockers in the patch
   header (webui toolbar mojom, Android).

## Cases in the snippet

| Test | Asserts |
|---|---|
| `CompleteBengaliCopyIsReadable` | Complete copy of the Bengali Wikipedia URL yields readable Unicode plain text; `url_from_text` stays canonical; `write_url` true |
| `IncompleteCopyKeepsCanonicalSpec` | Same setup with `is_complete_url_copy=false` keeps today's canonical-spec text byte-for-byte |
| `PartialSelectionNotAtStartUntouched` | `sel_min != 0` leaves the selected text exactly unchanged |
| `CompleteCopyPreservesReservedEscapes` | `%2F %3F %23 %20 %25` stay encoded on a complete copy |
| `CompleteCopyLockEmoji` | Lock emoji stays encoded **or the test fails loudly** for security review — see the comment in the snippet; never just flip the expectation |
| `ReaderModeCompleteCopyIsReadable` | Reader Mode copy of a Bengali article URL is readable and still copies the article URL |

Browser-level clipboard tests (actual `text/plain` vs any URL flavour on
Windows/macOS/Linux, Android and iOS separately) are still required; these
unit tests only cover the returned text/`GURL` pair. See
`../../docs/BROWSER_TEST_MATRIX.md`.
