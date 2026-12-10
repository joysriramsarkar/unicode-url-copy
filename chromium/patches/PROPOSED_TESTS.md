# Chromium regression tests required before landing

The candidate patch is intentionally not marked ready: the source change must not land without tests in the exact Chromium checkout.

In the current tree, locate the tests for `omnibox::AdjustTextForCopy()` (search for `AdjustTextForCopy` in `components/omnibox/browser/*unittest.cc`) and add cases equivalent to:

| Test name | Input URL / state | Plain-text expectation |
|---|---|---|
| `CopiesReadableBengaliURL` | Bengali Wikipedia path | `https://bn.wikipedia.org/wiki/মাউন্ট_রাশমোর` |
| `CopiesBengaliConjuncts` | `%E0%A6%95%E0%A7%8D%E0%A6%B7...` | Preserves conjunct sequence (ক্ষ…) |
| `CopiesReadableCJKURL` | Encoded Chinese/Japanese/Korean | Unicode text |
| `PreservesReservedEscapes` | `/a%2Fb?q=x%3Fy%23z%20w&p=%25` | Escapes unchanged |
| `PreservesMalformedUtf8` | `%C0%AF` and incomplete UTF-8 | Escaped bytes unchanged |
| `UsesSafeIDNDisplay` | Safe and spoofed IDN hostnames | Exactly the formatter's approved display form |
| `KeepsCanonicalGURL` | Same tests | `url_from_text` remains byte-for-byte canonical |
| `LeavesPartialSelectionUntouched` | Partial address-bar selection | Exact selected text |
| `LeavesSearchQueryUntouched` | Search text | Exact text and no URL flavour |
| `PreservesReaderModeAndContextualTaskCopy` | Existing special cases | Existing destination semantics unchanged |

Also add an integration test that inspects `text/plain` and the native URL clipboard representation separately. Run it on Windows, macOS and Linux, and run Android Omnibox tests separately.

The exact unit-test file and fixture APIs can move between Chromium revisions, so locate them in the checkout used for the CL rather than relying on a fixed filename in this proposal.
