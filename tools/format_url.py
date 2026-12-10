#!/usr/bin/env python3
"""Format an encoded URL as readable Unicode text (reference demo only)."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "reference"))

from python.unicode_url_copy import format_url_for_copy  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Decode safe percent-encoded non-ASCII UTF-8 for readable URL text."
    )
    parser.add_argument(
        "url",
        nargs="?",
        help="URL to format; reads stdin when omitted or when '-' is given",
    )
    args = parser.parse_args()
    if args.url is None or args.url == "-":
        value = sys.stdin.read().rstrip("\r\n")
        # Tolerate a UTF-8 BOM added by Windows shells when piping input.
        if value.startswith(chr(0xFEFF)):
            value = value[1:]
    else:
        value = args.url
    print(format_url_for_copy(value))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
