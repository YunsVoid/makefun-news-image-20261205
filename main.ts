// News-image entry for 5 December 2026 (Node 22, standard library only):
// the image is the entry.png beside this file. The program validates it
// thoroughly — PNG signature, IHDR chunk CRC, bit depth 8, colour type
// RGB (2) or RGBA (6), exactly 1024 by 1024 pixels, at most 1 MiB, a
// trailing IEND chunk, and the expected sha256 — then copies it
// byte-for-byte to /output/entry.png and prints its sha256.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { createHash } from 'node:crypto';
import { copyFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ENTRY = new URL('./entry.png', import.meta.url);
const OUT = join(process.env.MAKEFUN_OUTPUT_DIR ?? '/output', 'entry.png');
// sha256 of entry.png as recorded in DOSSIER.md §4 — the file must match.
const EXPECTED_SHA256 =
  '929013bb1591907c403a669801a9b7bb5d67554041213a7a9680f9e50c5832a7';

const bytes = readFileSync(ENTRY);

// CRC-32 (IEEE 802.3, polynomial 0xedb88320), table-driven, no deps.
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const problems: string[] = [];

// 1. PNG signature.
const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
if (bytes.length < 8 || !PNG_SIG.every((v, i) => bytes[i] === v)) {
  console.error('main.ts: entry.png is not a PNG file');
  process.exit(1);
}

// 2. IHDR chunk: length 13, type 'IHDR', CRC over type + data.
if (bytes.length < 33) {
  problems.push('entry.png is too short for an IHDR chunk');
} else {
  const ihdrLen = bytes.readUInt32BE(8);
  const ihdrType = bytes.subarray(12, 16).toString('ascii');
  const ihdrCrc = bytes.readUInt32BE(29);
  if (ihdrLen !== 13) problems.push(`IHDR length is ${ihdrLen} (must be 13)`);
  if (ihdrType !== 'IHDR') {
    problems.push(`first chunk is ${ihdrType} (must be IHDR)`);
  }
  if (crc32(bytes.subarray(12, 29)) !== ihdrCrc) {
    problems.push('IHDR CRC mismatch — file is corrupt');
  }
  // 3. Bit depth (offset 24) and colour type (offset 25) from IHDR data.
  const bitDepth = bytes[24];
  const colorType = bytes[25];
  if (bitDepth !== 8) problems.push(`bit depth is ${bitDepth} (must be 8)`);
  if (colorType !== 2 && colorType !== 6) {
    problems.push(`colour type is ${colorType} (must be 2 RGB or 6 RGBA)`);
  }
}

// 4. Size and dimensions.
const width = bytes.length >= 24 ? bytes.readUInt32BE(16) : 0;
const height = bytes.length >= 24 ? bytes.readUInt32BE(20) : 0;
if (bytes.length > 1048576) {
  problems.push(`entry.png is ${bytes.length} bytes (max 1048576)`);
}
if (width !== 1024 || height !== 1024) {
  problems.push(`entry.png is ${width}x${height} pixels (must be 1024x1024)`);
}

// 5. Trailing IEND chunk: length 0, type 'IEND', CRC 0xae426082.
if (bytes.length < 12) {
  problems.push('entry.png is too short for an IEND chunk');
} else {
  const tail = bytes.subarray(bytes.length - 12);
  const iendLen = tail.readUInt32BE(0);
  const iendType = tail.subarray(4, 8).toString('ascii');
  const iendCrc = tail.readUInt32BE(8);
  if (iendLen !== 0 || iendType !== 'IEND' || iendCrc !== 0xae426082) {
    problems.push('entry.png has no valid trailing IEND chunk — file is truncated');
  }
}

// 6. Expected sha256.
const sha256 = createHash('sha256').update(bytes).digest('hex');
if (sha256 !== EXPECTED_SHA256) {
  problems.push(`sha256 ${sha256} does not match expected ${EXPECTED_SHA256}`);
}

if (problems.length > 0) {
  for (const p of problems) console.error(`main.ts: gate refuses it: ${p}`);
  process.exit(1);
}
copyFileSync(ENTRY, OUT);
console.error(
  `main.ts: copied entry.png (${bytes.length} bytes, ${width}x${height}, sha256 ${sha256})`,
);
