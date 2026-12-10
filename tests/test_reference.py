from __future__ import annotations

import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "reference"))

from python.unicode_url_copy import format_url_for_copy  # noqa: E402


class ReferenceFormatterTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with (ROOT / "tests" / "vectors.json").open(encoding="utf-8") as f:
            cls.vectors = json.load(f)

    def test_shared_vectors(self):
        failures = []
        for vector in self.vectors:
            actual = format_url_for_copy(vector["input"])
            expected = vector["expected"]
            if actual != expected:
                failures.append(
                    f"{vector['id']}: expected {expected!r}, got {actual!r}"
                )
        self.assertFalse(failures, "\n".join(failures))

    def test_input_is_idempotent(self):
        for vector in self.vectors:
            once = format_url_for_copy(vector["input"])
            twice = format_url_for_copy(once)
            self.assertEqual(once, twice, vector["id"])

    def test_raw_unicode_is_unchanged(self):
        url = "https://example.test/বাংলা/中文/日本語"
        self.assertEqual(format_url_for_copy(url), url)

    def test_authority_is_not_decoded(self):
        url = "https://xn--mgbh0fb.example/%E0%A6%AE"
        self.assertEqual(
            format_url_for_copy(url),
            "https://xn--mgbh0fb.example/ম",
        )

    def test_relative_reference_without_authority(self):
        self.assertEqual(
            format_url_for_copy("/wiki/%E0%A6%AE"),
            "/wiki/ম",
        )

    def test_protocol_relative_authority(self):
        self.assertEqual(
            format_url_for_copy("//xn--mgbh0fb.example/%E0%A6%AE"),
            "//xn--mgbh0fb.example/ম",
        )

    def test_empty_and_plain_ascii_unchanged(self):
        self.assertEqual(format_url_for_copy(""), "")
        plain = "https://example.test/plain?a=1#section"
        self.assertEqual(format_url_for_copy(plain), plain)

    def test_query_and_fragment_only_references(self):
        self.assertEqual(format_url_for_copy("?q=%E0%A6%AE"), "?q=ম")
        self.assertEqual(format_url_for_copy("#%E0%A6%AE"), "#ম")

    def test_ipv6_authority_is_not_decoded(self):
        url = "https://[2001:db8::1]:8443/%E0%A6%AE"
        self.assertEqual(
            format_url_for_copy(url),
            "https://[2001:db8::1]:8443/ম",
        )

    def test_non_ascii_prefix_is_not_a_scheme(self):
        # Schemes are ASCII-only (RFC 3986 §3.1): a non-ASCII prefix before
        # ':' or '//' must not make the following '//' an authority, so the
        # percent-encoded sequences in it are ordinary relative-reference text.
        self.assertEqual(
            format_url_for_copy("বাংলা://%E0%A6%AE.example.test/%E0%A6%AE"),
            "বাংলা://ম.example.test/ম",
        )

    def test_non_string_raises(self):
        with self.assertRaises(TypeError):
            format_url_for_copy(None)  # type: ignore[arg-type]


if __name__ == "__main__":
    unittest.main()
