// FQ-063 / §8.8.2 · re-encode for AI: an over-600KB photo is re-encoded at
// quality 0.7 then 0.6; if it is STILL over, the caller skips AI (null).
// The canvas path needs createImageBitmap — the jsdom setup polyfills it via
// node-canvas, so a real round-trip runs here with JPEG blobs.

import { describe, expect, it } from 'vitest';
import * as nodeCanvas from 'canvas';
import { reencodeForAi, AI_MAX_BYTES } from '../lib/image';

// build a REAL decodable JPEG with node-canvas, padded with an APP1-like filler
// segment after the header so the file is over the AI limit but still decodable
async function realJpegPaddedTo(bytes: number): Promise<Blob> {
  const canvas = nodeCanvas.createCanvas(64, 64) as unknown as nodeCanvas.Canvas;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#89a';
  ctx.fillRect(0, 0, 64, 64);
  const base = (canvas as unknown as { toBuffer: (enc: string, q?: number) => Buffer }).toBuffer('image/jpeg', 0.5);
  // pad with 65533-byte JPEG comment segments (FFFE) after the SOI marker —
  // still decodable; decoders ignore comments
  const head = base.subarray(0, 2);
  const rest = base.subarray(2);
  const segs: Buffer[] = [];
  let remaining = Math.max(0, bytes - base.length - 20);
  while (remaining > 0) {
    const payload = Buffer.alloc(Math.min(remaining, 65533), 0x41);
    const seg = Buffer.alloc(payload.length + 4);
    seg[0] = 0xff; seg[1] = 0xfe;
    seg.writeUInt16BE(payload.length + 2, 2);
    payload.copy(seg, 4);
    segs.push(seg);
    remaining -= seg.length;
  }
  const full = Buffer.concat([head, ...segs, rest]);
  return new Blob([full], { type: 'image/jpeg' });
}

describe('FQ-063: reencodeForAi', () => {
  it('a photo already under 600 KB passes through untouched', { timeout: 20_000 }, async () => {
    const photo = { full: await realJpegPaddedTo(1000), thumb: await realJpegPaddedTo(200) };
    expect(photo.full.size).toBeLessThanOrEqual(AI_MAX_BYTES);
    const out = await reencodeForAi(photo);
    expect(out).not.toBeNull();
    expect(out!.full.size).toBe(photo.full.size);
  });

  it('an over-600KB photo is re-encoded smaller (or skipped with null)', { timeout: 20_000 }, async () => {
    const photo = {
      full: await realJpegPaddedTo(700 * 1024),
      thumb: await realJpegPaddedTo(1000),
    };
    const out = await reencodeForAi(photo);
    // contract: either the caller skips AI (null) or the result fits the limit
    expect(out === null || out.full.size <= AI_MAX_BYTES).toBe(true);
    if (out) expect(out.full.size).toBeLessThan(photo.full.size);
  });
});
