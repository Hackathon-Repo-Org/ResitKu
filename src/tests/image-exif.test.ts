// FQ-030 / §13.4.1 rule 3: FUNC-006 (canvas re-encode) must strip EXIF.
// Input: a JPEG with an EXIF APP1 segment (GPS + phone model, made-up values).
// Output: no FF E1 (APP1) segment anywhere in the file.

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { processImage } from '../lib/image';

describe('FUNC-006 strips EXIF (§13.4.1)', () => {
  it('a JPEG with EXIF GPS in → output has no EXIF APP1 (FF E1) segment', async () => {
    const fixturePath = join(process.cwd(), 'src', 'tests', 'fixtures', 'exif-input.jpg');
    const bytes = new Uint8Array(readFileSync(fixturePath));
    // sanity: the input really carries an APP1/Exif segment
    expect(hasApp1(bytes)).toBe(true);
    expect(looksLikeJpeg(bytes)).toBe(true);

    const file = new File([bytes], 'exif-input.jpg', { type: 'image/jpeg' });
    const { full } = await processImage(file);
    const out = new Uint8Array(await full.arrayBuffer());

    expect(looksLikeJpeg(out)).toBe(true); // still a valid JPEG
    expect(hasApp1(out)).toBe(false); // EXIF gone: no FF E1 anywhere
  }, 20000);
});

function looksLikeJpeg(b: Uint8Array): boolean {
  return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
}

// Scan JPEG segment markers for APP1 (0xE1). Skips entropy-coded data by
// walking the segment structure (SOS ends the walk; after SOS, scan naively
// for FFD9 then stop — EXIF cannot legally appear after the image data).
function hasApp1(b: Uint8Array): boolean {
  let i = 2;
  while (i + 4 < b.length) {
    if (b[i] !== 0xff) return naiveScan(b);
    const marker = b[i + 1];
    if (marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      return naiveScan(b);
    }
    if (marker === 0xda) return naiveScan(b); // start of scan: no metadata after
    const len = (b[i + 2] << 8) | b[i + 3];
    if (marker === 0xe1) return true; // APP1 (EXIF)
    i += 2 + len;
  }
  return naiveScan(b);
}

function naiveScan(b: Uint8Array): boolean {
  // find the EOI marker and scan everything before it for FF E1
  for (let i = b.length - 2; i >= 0; i--) {
    if (b[i] === 0xff && b[i + 1] === 0xd9) {
      for (let j = 0; j < i; j++) {
        if (b[j] === 0xff && b[j + 1] === 0xe1) return true;
      }
      return false;
    }
  }
  for (let j = 0; j < b.length - 1; j++) {
    if (b[j] === 0xff && b[j + 1] === 0xe1) return true;
  }
  return false;
}
