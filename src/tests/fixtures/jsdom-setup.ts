// Test setup: polyfill createImageBitmap (a browser API jsdom lacks) using the
// node `canvas` package, so FUNC-006 (EXIF strip) can run under jsdom.
// The returned object is a real node-canvas Image with added width/height/close,
// which jsdom's canvas drawImage (backed by node-canvas) accepts directly.
import * as nodeCanvas from 'canvas';

const g = globalThis as unknown as Record<string, unknown>;

if (typeof g.createImageBitmap !== 'function') {
  g.createImageBitmap = async (file: Blob | Buffer, _opts?: unknown): Promise<unknown> => {
    const buffer = Buffer.from(
      file instanceof Blob ? new Uint8Array(await file.arrayBuffer()) : file,
    );
    const img = (await nodeCanvas.loadImage(buffer)) as unknown as Record<string, unknown>;
    img.close = () => {}; // ImageBitmap API surface used by FUNC-006
    return img;
  };
}
