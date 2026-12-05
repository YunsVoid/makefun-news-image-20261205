// News-image entry for 5 December 2026 (Node 22, standard library only):
// the image is the entry.png beside this file. The program checks it is a
// whole PNG within the gate limits (at most 1 MiB, at most 1024 by 1024
// pixels) and copies it byte-for-byte to /output/entry.png.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ENTRY = new URL('./entry.png', import.meta.url);
const OUT = join(process.env.MAKEFUN_OUTPUT_DIR ?? '/output', 'entry.png');

const bytes = readFileSync(ENTRY);
const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const isPng =
  bytes.length >= 24 && PNG_SIG.every((v, i) => bytes[i] === v);
if (!isPng) {
  console.error('main.ts: entry.png is not a PNG file');
  process.exit(1);
}
const width = bytes.readUInt32BE(16);
const height = bytes.readUInt32BE(20);
const problems: string[] = [];
if (bytes.length > 1048576) {
  problems.push(`entry.png is ${bytes.length} bytes (max 1048576)`);
}
if (width > 1024 || height > 1024) {
  problems.push(`entry.png is ${width}x${height} pixels (max 1024x1024)`);
}
if (problems.length > 0) {
  for (const p of problems) console.error(`main.ts: gate refuses it: ${p}`);
  process.exit(1);
}
copyFileSync(ENTRY, OUT);
console.error(
  `main.ts: copied entry.png (${bytes.length} bytes, ${width}x${height})`,
);
