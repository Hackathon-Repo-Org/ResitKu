// FQ-052 · photo-edit retry must never delete the saved photo (REQ-013, REQ-029).
// Lost-reply scenario: attempt 1 committed (the row now points at
// {id}-<uuid>.jpg) but the reply was lost. The retry uploads to a NEW unique
// path (never the version-derived path), gets CONFLICT, and its cleanup must
// not remove any path the saved row uses. Mocked Supabase client.

import { beforeEach, describe, expect, it, vi } from 'vitest';

const storage = vi.hoisted(() => ({
  upload: vi.fn(async () => ({ data: null, error: null })),
  remove: vi.fn(async () => ({ data: [], error: null })),
}));

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(async () => ({ data: { session: { user: { id: 'u1' } } } })),
    },
    from: vi.fn(),
    storage: {
      from: vi.fn(() => ({ upload: storage.upload, remove: storage.remove })),
    },
  },
  sessionUserId: vi.fn(async () => 'u1'),
}));

import { supabase } from '../lib/supabase';
import { updateReceipt } from '../api/receipts';

const from = supabase.from as unknown as ReturnType<typeof vi.fn>;

beforeEach(() => {
  from.mockReset();
  storage.upload.mockClear();
  storage.remove.mockClear();
});

describe('FQ-052: lost-reply retry on updateReceipt keeps the saved photo', () => {
  it('on CONFLICT, cleanup never removes a path the row uses; the new upload path is unique, not version-derived', async () => {
    
    // Attempt 1 committed: the row's photo_path is the FIRST attempt's unique path.
    const savedPath = 'u1/r1-11111111-1111-4111-8111-111111111111.jpg';
    const savedThumb = 'u1/r1-11111111-1111-4111-8111-111111111111_thumb.jpg';
    from.mockReturnValueOnce({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn(async () => ({
        data: { photo_path: savedPath, thumb_path: savedThumb, total_sen: 1000 },
      })),
    });
    // The retry's version-checked update matches 0 rows → CONFLICT.
    from.mockReturnValueOnce({
      update: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      select: vi.fn(async () => ({ data: [], error: null })),
    });

    const r = await updateReceipt(
      'r1',
      1,
      { total_sen: 2000 },
      { full: new Blob(['x']), thumb: new Blob(['y']) },
    );

    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('CONFLICT');

    // Cleanup must have removed ONLY the retry's own fresh objects.
    expect(storage.remove).toHaveBeenCalledTimes(2);
    const removed = storage.remove.mock.calls.map((c: unknown[]) => c[0] as string[]).flat() as string[];
    expect(removed).not.toContain(savedPath);
    expect(removed).not.toContain(savedThumb);
    for (const p of removed) expect(p).toMatch(/^u1\/r1-[0-9a-f-]{36}(_thumb)?\.jpg$/);
    // The retry's path must differ from the saved row's path (unique per attempt).
    expect(removed.some((p) => p === savedPath)).toBe(false);

    // And the uploads used a unique suffix, not the version ("-v1").
    const uploads = storage.upload.mock.calls.map((c: unknown[]) => c[0] as string);
    expect(uploads.length).toBe(2);
    expect(uploads.every((p: string) => !p.includes('-v1'))).toBe(true);
  });

  it('on CONFLICT after a plain (no saved photo) edit, the fresh objects are removed (no orphans)', async () => {
    
    from.mockReturnValueOnce({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn(async () => ({ data: { photo_path: null, thumb_path: null, total_sen: 1000 } })),
    });
    from.mockReturnValueOnce({
      update: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      select: vi.fn(async () => ({ data: [], error: null })),
    });

    const r = await updateReceipt(
      'r2',
      3,
      { total_sen: 3000 },
      { full: new Blob(['x']), thumb: new Blob(['y']) },
    );

    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('CONFLICT');
    expect(storage.remove).toHaveBeenCalledTimes(2); // fresh upload cleaned up
    const uploads = storage.upload.mock.calls.map((c: unknown[]) => c[0] as string);
    expect(uploads.every((p: string) => p.startsWith('u1/r2-'))).toBe(true);
  });

  it('on success, the old objects are removed but the new ones stay', async () => {
    
    const oldPath = 'u1/r1-old.jpg';
    from.mockReturnValueOnce({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn(async () => ({
        data: { photo_path: oldPath, thumb_path: null, total_sen: 1000 },
      })),
    });
    from.mockReturnValueOnce({
      update: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      select: vi.fn(async () => ({
        data: [{ id: 'r1', version: 2, photo_path: 'u1/r1-new.jpg' }],
        error: null,
      })),
    });

    const r = await updateReceipt(
      'r1',
      1,
      { total_sen: 2000 },
      { full: new Blob(['x']), thumb: new Blob(['y']) },
    );

    expect(r.ok).toBe(true);
    expect(storage.remove).toHaveBeenCalledTimes(1);
    expect((storage.remove.mock.calls[0] as unknown as string[][])[0]).toEqual([oldPath]);
  });
});
