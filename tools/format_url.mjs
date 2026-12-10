#!/usr/bin/env node
/**
 * Format an encoded URL as readable Unicode text (reference demo only).
 *
 * Usage:
 *   node tools/format_url.mjs 'https://example.test/%E0%A6%AE'
 *   printf '%s' 'https://example.test/%E0%A6%AE' | node tools/format_url.mjs
 *   node tools/format_url.mjs -          # explicit stdin
 */

import { formatUrlForCopy } from "../reference/javascript/unicode_url_copy.mjs";

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) {
    chunks.push(chunk);
  }
  let text = Buffer.concat(chunks).toString("utf-8").replace(/\r?\n$/, "");
  // Tolerate a UTF-8 BOM added by Windows shells when piping input.
  if (text.charCodeAt(0) === 0xfeff) {
    text = text.slice(1);
  }
  return text;
}

const arg = process.argv[2];
const value = arg === undefined || arg === "-" ? await readStdin() : arg;
process.stdout.write(formatUrlForCopy(value) + "\n");
