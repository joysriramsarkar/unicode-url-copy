import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { formatUrlForCopy } from "../reference/javascript/unicode_url_copy.mjs";

const vectors = JSON.parse(
  await readFile(new URL("vectors.json", import.meta.url), "utf-8"),
);

test("shared vectors", () => {
  const failures = [];
  for (const vector of vectors) {
    const actual = formatUrlForCopy(vector.input);
    if (actual !== vector.expected) {
      failures.push(
        `${vector.id}: expected ${JSON.stringify(vector.expected)}, got ${JSON.stringify(actual)}`,
      );
    }
  }
  assert.deepEqual(failures, [], failures.join("\n"));
});

test("input is idempotent", () => {
  for (const vector of vectors) {
    const once = formatUrlForCopy(vector.input);
    assert.equal(formatUrlForCopy(once), once, vector.id);
  }
});

test("raw unicode is unchanged", () => {
  const url = "https://example.test/বাংলা/中文/日本語";
  assert.equal(formatUrlForCopy(url), url);
});

test("authority is not decoded", () => {
  assert.equal(
    formatUrlForCopy("https://xn--mgbh0fb.example/%E0%A6%AE"),
    "https://xn--mgbh0fb.example/ম",
  );
});

test("relative reference without authority", () => {
  assert.equal(formatUrlForCopy("/wiki/%E0%A6%AE"), "/wiki/ম");
});

test("protocol-relative authority", () => {
  assert.equal(
    formatUrlForCopy("//xn--mgbh0fb.example/%E0%A6%AE"),
    "//xn--mgbh0fb.example/ম",
  );
});

test("empty and plain ASCII are unchanged", () => {
  assert.equal(formatUrlForCopy(""), "");
  const plain = "https://example.test/plain?a=1#section";
  assert.equal(formatUrlForCopy(plain), plain);
});

test("query and fragment only references", () => {
  assert.equal(formatUrlForCopy("?q=%E0%A6%AE"), "?q=ম");
  assert.equal(formatUrlForCopy("#%E0%A6%AE"), "#ম");
});

test("IPv6 authority is not decoded", () => {
  assert.equal(
    formatUrlForCopy("https://[2001:db8::1]:8443/%E0%A6%AE"),
    "https://[2001:db8::1]:8443/ম",
  );
});

test("non-ASCII prefix is not a scheme", () => {
  // Schemes are ASCII-only (RFC 3986 section 3.1).
  assert.equal(
    formatUrlForCopy("বাংলা://%E0%A6%AE.example.test/%E0%A6%AE"),
    "বাংলা://ম.example.test/ম",
  );
});

test("non-string input raises TypeError", () => {
  for (const bad of [null, undefined, 42, {}, []]) {
    assert.throws(() => formatUrlForCopy(bad), TypeError);
  }
});
