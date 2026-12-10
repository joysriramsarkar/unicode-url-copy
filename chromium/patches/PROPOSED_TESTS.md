# Chromium regression tests required before landing

The candidate patch must not land without tests in the exact Chromium
checkout. Proposed test bodies live in [../tests/](../tests/) and are meant
to be appended to the existing `OmniboxTextUtilTest` fixture in
`components/omnibox/browser/omnibox_text_util_unittest.cc` (verified on
main, 2026-12-10). That file's existing table-driven `AdjustTextForCopy`
test and `AdjustTextForCopyReaderMode` test also need the new
`is_complete_url_copy` argument threaded through.

| Test name | Input URL / state | Plain-text expectation |
|---|---|---|
| `CompleteBengaliCopyIsReadable` | Unmodified Bengali page, `sel_min=0`, complete=true | `https://bn.wikipedia.org/wiki/মাউন্ট_রাশমোর`; GURL stays canonical |
| `IncompleteCopyKeepsCanonicalSpec` | Same, complete=false | Canonical `spec()` text, byte-for-byte as today |
| `PartialSelectionNotAtStartUntouched` | `sel_min>0`, partial text | Exact selected text, `write_url=false` |
| `CompleteCopyPreservesReservedEscapes` | `/a%2Fb?q=x%3Fy%23z%20w&p=%25`, complete=true | Escapes unchanged |
| `PreservesMalformedUtf8` | `%C0%AF` and incomplete UTF-8, complete=true | Escaped bytes unchanged (add beside the snippet) |
| `CompleteCopyLockEmoji` | `%F0%9F%94%92` (U+1F512), complete=true | Stays encoded, **or fails loudly for security review** if `FormatUrl()` decodes it — do not just flip the expectation (see `../../SECURITY.md`) |
| `CopiesReadableCJKURL` | Encoded Chinese/Japanese/Korean, complete=true | Unicode text (add beside the snippet) |
| `UsesSafeIDNDisplay` | Safe and spoofed IDN hostnames, complete=true | Exactly the formatter's approved display form |
| `KeepsCanonicalGURL` | All URL cases | `url_from_text` remains byte-for-byte canonical |
| `ReaderModeCompleteCopyIsReadable` | Reader Mode Bengali article, complete=true | Readable article URL; destination semantics unchanged |
| Contextual-tasks copy | Existing special case, complete true/false | Existing origin-swapping semantics; formatting follows the completeness flag |

Also required:

- Update `chrome/browser/ui/views/toolbar/webui_test_utils.cc` call sites
  for the new signature.
- Browser-level tests asserting what is actually written per platform:
  desktop Views today writes only plain text (no `text/uri-list`, no
  native URL flavour from the copy path); iOS writes plain text plus a
  canonical `UTTypeURL`. Run on Windows, macOS and Linux; run Android and
  iOS separately. Record results in
  `../../docs/BROWSER_TEST_MATRIX.md`.
- The WebUI-toolbar path cannot be tested until its mojom copy interface
  carries selection completeness (see the patch header blockers).
