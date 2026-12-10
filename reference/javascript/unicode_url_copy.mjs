/**
 * Conservative reference formatter for Unicode URL clipboard text.
 *
 * JavaScript port of the Python reference implementation in
 * ../python/unicode_url_copy.py. Both implementations are verified against
 * the same shared test vectors in ../../tests/vectors.json.
 *
 * This is a test/demo implementation, not a replacement for a browser's
 * trusted URL display formatter. In particular, it deliberately leaves the
 * authority (host and user-info) untouched; a browser must use its own IDN
 * spoof-checking formatter for that component.
 */

const HEX = new Set("0123456789abcdefABCDEF".split(""));
const ASCII_ALPHA = new Set(
  "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""),
);
const ASCII_ALNUM = new Set([...ASCII_ALPHA, ..."0123456789"]);
// General categories C (controls, format, surrogates, private use,
// unassigned) and Z (separators), via Unicode property escapes.
const UNSAFE_CATEGORY = /[\p{C}\p{Z}]/u;

function isHexPair(value, start) {
  return (
    start + 2 < value.length &&
    value[start] === "%" &&
    HEX.has(value[start + 1]) &&
    HEX.has(value[start + 2])
  );
}

/**
 * Conservative non-ASCII display filter, mirroring the Python reference.
 *
 * Marks (Mn/Mc/Me), including Indic vowel signs and viramas, are allowed.
 * Join controls U+200C/U+200D are allowed because some scripts use them for
 * orthographic shaping. Other Unicode control/format/private/unassigned
 * characters and separators remain percent-encoded. Characters that mimic
 * browser security UI (lock/key emoji), the U+FFFD replacement character
 * (which would mask malformed input), the combining grapheme joiner and
 * Unicode tag characters also remain encoded. A production browser
 * should use its existing URL display security policy instead.
 */
function isUnicodeSafeForReference(ch) {
  const cp = ch.codePointAt(0);
  if (cp < 0x80) {
    return false;
  }

  // Unicode noncharacters: FDD0..FDEF and the last two code points of each plane.
  if ((cp >= 0xfdd0 && cp <= 0xfdef) || (cp & 0xffff) === 0xfffe || (cp & 0xffff) === 0xffff) {
    return false;
  }

  // Security/appearance-sensitive code points the reference keeps encoded:
  // lock and key emoji can mimic browser security UI; U+FFFD would mask
  // malformed input; U+034F is a default-ignorable combining mark; tag
  // characters (U+E0001, U+E0020..U+E007F) are invisible format characters.
  if (
    cp === 0x034f ||
    cp === 0xfffd ||
    cp === 0x1f510 ||
    cp === 0x1f511 ||
    cp === 0x1f512 ||
    cp === 0x1f513 ||
    cp === 0xe0001 ||
    (cp >= 0xe0020 && cp <= 0xe007f)
  ) {
    return false;
  }

  if (cp === 0x200c || cp === 0x200d) {
    // ZWNJ / ZWJ: preserve script shaping semantics.
    return true;
  }

  return !UNSAFE_CATEGORY.test(ch);
}

const strictUtf8 = new TextDecoder("utf-8", { fatal: true });

/** Decode valid non-ASCII UTF-8 sequences; preserve ASCII escapes verbatim. */
function decodePercentRun(tokens) {
  const raw = Uint8Array.from(tokens, (token) => parseInt(token.slice(1), 16));
  const out = [];
  let i = 0;

  while (i < raw.length) {
    const first = raw[i];

    // ASCII bytes stay encoded, including reserved delimiters and %25.
    if (first < 0x80) {
      out.push(tokens[i]);
      i += 1;
      continue;
    }

    let length;
    if (first >= 0xc2 && first <= 0xdf) {
      length = 2;
    } else if (first >= 0xe0 && first <= 0xef) {
      length = 3;
    } else if (first >= 0xf0 && first <= 0xf4) {
      length = 4;
    } else {
      out.push(tokens[i]);
      i += 1;
      continue;
    }

    const chunk = raw.subarray(i, i + length);
    if (chunk.length !== length) {
      out.push(...tokens.slice(i));
      break;
    }

    let decoded;
    try {
      decoded = strictUtf8.decode(chunk);
    } catch {
      out.push(tokens[i]);
      i += 1;
      continue;
    }

    // Spread counts Unicode code points, so astral characters count as one.
    if ([...decoded].length === 1 && isUnicodeSafeForReference(decoded)) {
      out.push(decoded);
    } else {
      out.push(...tokens.slice(i, i + length));
    }
    i += length;
  }

  return out.join("");
}

function decodeNonAsciiPercentUtf8(value) {
  const out = [];
  let i = 0;
  while (i < value.length) {
    if (!isHexPair(value, i)) {
      out.push(value[i]);
      i += 1;
      continue;
    }

    const tokens = [];
    while (isHexPair(value, i)) {
      tokens.push(value.slice(i, i + 3));
      i += 3;
    }
    out.push(decodePercentRun(tokens));
  }

  return out.join("");
}

/** Return the index after authority, preserving the hostname for IDN policy. */
function authorityEnd(url) {
  let start = 0;
  const colon = url.indexOf(":");
  if (colon > 0) {
    // A scheme begins with an ASCII alpha and continues with scheme chars
    // (RFC 3986 section 3.1). Non-ASCII letters are not scheme chars, so a
    // relative reference whose first segment merely contains a colon after
    // non-ASCII text is not mistaken for a scheme/authority.
    const scheme = url.slice(0, colon);
    if (
      ASCII_ALPHA.has(scheme[0]) &&
      [...scheme].every((c) => ASCII_ALNUM.has(c) || "+-.".includes(c))
    ) {
      start = colon + 1;
    }
  }

  if (url.startsWith("//", start)) {
    const authorityStart = start + 2;
    const ends = [
      url.indexOf("/", authorityStart),
      url.indexOf("?", authorityStart),
      url.indexOf("#", authorityStart),
    ].filter((p) => p >= 0);
    return ends.length > 0 ? Math.min(...ends) : url.length;
  }

  return start;
}

/**
 * Return a readable plain-text URL without changing its structure.
 *
 * The scheme and authority are preserved. In the remainder, valid UTF-8
 * percent-encoded non-ASCII characters are rendered as Unicode. ASCII
 * percent-escapes (including reserved delimiters, spaces and percent signs),
 * malformed escapes and invalid UTF-8 are preserved verbatim.
 *
 * The function assumes the input is already a URL string. It is not a URL
 * parser, canonicalizer, IDN formatter, or security decision function.
 *
 * @param {string} url
 * @returns {string}
 */
export function formatUrlForCopy(url) {
  if (typeof url !== "string") {
    throw new TypeError("url must be string");
  }
  const boundary = authorityEnd(url);
  return url.slice(0, boundary) + decodeNonAsciiPercentUtf8(url.slice(boundary));
}

export default formatUrlForCopy;
