"""Conservative reference formatter for Unicode URL clipboard text.

This is a test/demo implementation, not a replacement for a browser's trusted
URL display formatter. In particular, it deliberately leaves the authority
(host and user-info) untouched; a browser must use its own IDN spoof-checking
formatter for that component.
"""

from __future__ import annotations

import unicodedata

_HEX = frozenset("0123456789abcdefABCDEF")
_ASCII_ALPHA = frozenset("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ")
_ASCII_ALNUM = _ASCII_ALPHA | frozenset("0123456789")


def _is_hex_pair(value: str, start: int) -> bool:
    return (
        start + 2 < len(value)
        and value[start] == "%"
        and value[start + 1] in _HEX
        and value[start + 2] in _HEX
    )


def _is_unicode_safe_for_reference(ch: str) -> bool:
    """Conservative non-ASCII display filter for this reference implementation.

    Marks (Mn/Mc/Me), including Indic vowel signs and viramas, are allowed.
    Join controls U+200C/U+200D are allowed because some scripts use them for
    orthographic shaping. Other Unicode control/format/private/unassigned
    characters and separators remain percent-encoded. Characters that mimic
    browser security UI (lock/key emoji), the U+FFFD replacement character
    (which would mask malformed input), the combining grapheme joiner and
    Unicode tag characters also remain encoded. A production browser
    should use its existing URL display security policy instead.
    """
    cp = ord(ch)
    if cp < 0x80:
        return False

    # Unicode noncharacters: FDD0..FDEF and the last two code points of each plane.
    if 0xFDD0 <= cp <= 0xFDEF or (cp & 0xFFFF) in (0xFFFE, 0xFFFF):
        return False

    # Security/appearance-sensitive code points the reference keeps encoded:
    # lock and key emoji can mimic browser security UI; U+FFFD would mask
    # malformed input; U+034F is a default-ignorable combining mark; tag
    # characters (U+E0001, U+E0020..U+E007F) are invisible format characters.
    if cp in (0x034F, 0xFFFD, 0x1F510, 0x1F511, 0x1F512, 0x1F513):
        return False
    if cp == 0xE0001 or 0xE0020 <= cp <= 0xE007F:
        return False

    if cp in (0x200C, 0x200D):  # ZWNJ / ZWJ: preserve script shaping semantics.
        return True

    category = unicodedata.category(ch)
    if category[0] in ("C", "Z"):
        return False

    return True


def _decode_percent_run(tokens: list[str]) -> str:
    """Decode valid non-ASCII UTF-8 sequences; preserve ASCII escapes verbatim."""
    raw = bytes(int(token[1:], 16) for token in tokens)
    out: list[str] = []
    i = 0

    while i < len(raw):
        first = raw[i]

        # ASCII bytes stay encoded, including reserved delimiters and %25.
        if first < 0x80:
            out.append(tokens[i])
            i += 1
            continue

        if 0xC2 <= first <= 0xDF:
            length = 2
        elif 0xE0 <= first <= 0xEF:
            length = 3
        elif 0xF0 <= first <= 0xF4:
            length = 4
        else:
            out.append(tokens[i])
            i += 1
            continue

        chunk = raw[i : i + length]
        if len(chunk) != length:
            out.extend(tokens[i:])
            break

        try:
            decoded = chunk.decode("utf-8", errors="strict")
        except UnicodeDecodeError:
            out.append(tokens[i])
            i += 1
            continue

        if len(decoded) == 1 and _is_unicode_safe_for_reference(decoded):
            out.append(decoded)
        else:
            out.extend(tokens[i : i + length])
        i += length

    return "".join(out)


def _decode_non_ascii_percent_utf8(value: str) -> str:
    out: list[str] = []
    i = 0
    while i < len(value):
        if not _is_hex_pair(value, i):
            out.append(value[i])
            i += 1
            continue

        tokens: list[str] = []
        while _is_hex_pair(value, i):
            tokens.append(value[i : i + 3])
            i += 3
        out.append(_decode_percent_run(tokens))

    return "".join(out)


def _authority_end(url: str) -> int:
    """Return the index after authority, preserving the hostname for IDN policy."""
    start = 0
    colon = url.find(":")
    if colon > 0:
        # A scheme begins with an ASCII alpha and continues with scheme chars
        # (RFC 3986 section 3.1). Non-ASCII letters are not scheme chars, so a
        # relative reference whose first segment merely contains a colon after
        # non-ASCII text is not mistaken for a scheme/authority.
        scheme = url[:colon]
        if scheme[0] in _ASCII_ALPHA and all(
            c in _ASCII_ALNUM or c in "+-." for c in scheme
        ):
            start = colon + 1

    if url.startswith("//", start):
        authority_start = start + 2
        ends = [p for p in (url.find("/", authority_start),
                            url.find("?", authority_start),
                            url.find("#", authority_start)) if p >= 0]
        return min(ends) if ends else len(url)

    return start


def format_url_for_copy(url: str) -> str:
    """Return a readable plain-text URL without changing its structure.

    The scheme and authority are preserved. In the remainder, valid UTF-8
    percent-encoded non-ASCII characters are rendered as Unicode. ASCII
    percent-escapes (including reserved delimiters, spaces and percent signs),
    malformed escapes and invalid UTF-8 are preserved verbatim.

    The function assumes the input is already a URL string. It is not a URL
    parser, canonicalizer, IDN formatter, or security decision function.
    """
    if not isinstance(url, str):
        raise TypeError("url must be str")
    boundary = _authority_end(url)
    return url[:boundary] + _decode_non_ascii_percent_utf8(url[boundary:])
