#!/usr/bin/env node
// pofef: Reports hex colours with the wrong length or non-hex digits, and rgb() channels outside 0-255.
// Usage: node index.ts [--json] [--quiet] [--max N] FILE [FILE ...]
// Exit status: 0 nothing found, 1 findings, 2 a file could not be read.
// Needs Node.js 22.18 or newer (runs TypeScript directly). MIT License. See LICENSE.
import { readFileSync } from "node:fs";
import { dirname } from "node:path";
import { pathToFileURL } from "node:url";

export type Finding = { line: number; message: string };

export function check(text: string, base = "."): Finding[] {
  const out: Finding[] = [];
  text.split(/\r?\n/).forEach((l, i) => {
    const line = i + 1;
    for (const [, value] of l.matchAll(/:\s*([^;{}]+)/g)) {
      for (const [, hex] of value.matchAll(/#([0-9a-zA-Z]+)\b/g)) {
        if (!/^[0-9a-fA-F]+$/.test(hex) || ![3, 4, 6, 8].includes(hex.length)) {
          out.push({ line, message: `#${hex} is not a valid hex colour` });
        }
      }
      for (const m of value.matchAll(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/g)) {
        if (m.slice(1, 4).some((c) => Number(c) > 255)) out.push({ line, message: `${m[0]}) has a channel above 255` });
      }
    }
  });
  return out;
}

export function main(argv: string[]): number {
  const files: string[] = [];
  let json = false;
  let quiet = false;
  let max = 0;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--json") json = true;
    else if (a === "--quiet") quiet = true;
    else if (a === "--max") max = Number(argv[++i] ?? "0");
    else files.push(a);
  }
  if (files.length === 0 || Number.isNaN(max)) {
    console.error("usage: node index.ts [--json] [--quiet] [--max N] FILE [FILE ...]");
    return 2;
  }
  let total = 0;
  for (const f of files) {
    let text: string;
    try {
      text = readFileSync(f === "-" ? 0 : f, "utf8");
    } catch (e) {
      console.error(`pofef: ${f}: ${(e as Error).message}`);
      return 2;
    }
    const found = check(text, f === "-" ? "." : dirname(f));
    found.sort((x, y) => x.line - y.line || (x.message < y.message ? -1 : x.message > y.message ? 1 : 0));
    for (const x of found) {
      total++;
      if (!quiet) console.log(json ? JSON.stringify({ file: f, line: x.line, message: x.message }) : `${f}:${x.line}: ${x.message}`);
      if (max && total >= max) return 1;
    }
  }
  return total ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
