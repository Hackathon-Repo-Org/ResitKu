// FUNC-006: photo compression in the browser before upload (REQ-050).
// Longest side ≤ 1600px full / 400px thumb, JPEG quality 0.8.
// Raw files > 20MB or undecodable files are rejected (msg.fileNotAccepted).
// HEIC that createImageBitmap cannot decode is rejected (§15; no HEIC library in v1).

export const MAX_RAW_BYTES = 20 * 1024 * 1024;
export const FULL_MAX_SIDE = 1600;
export const THUMB_MAX_SIDE = 400;
export const JPEG_QUALITY = 0.8;

export type ProcessedImage = { full: Blob; thumb: Blob };

export async function processImage(file: File): Promise<ProcessedImage> {
  if (!file.type.startsWith('image/')) throw new ImageRejected();
  if (file.size > MAX_RAW_BYTES) throw new ImageRejected();

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new ImageRejected();
  }
  try {
    const full = await render(bitmap, FULL_MAX_SIDE);
    const thumb = await render(bitmap, THUMB_MAX_SIDE);
    return { full, thumb };
  } finally {
    bitmap.close();
  }
}

export class ImageRejected extends Error {
  readonly code = 'VALIDATION' as const;
}

async function render(bitmap: ImageBitmap, maxSide: number): Promise<Blob> {
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new ImageRejected();
  ctx.drawImage(bitmap, 0, 0, w, h);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY),
  );
  if (!blob) throw new ImageRejected();
  return blob;
}
