// FQ-004 / TASK-045.5 · unit tests with a mocked Supabase client:
// 1) an empty version-filtered update maps to CONFLICT (ISS-035 mapping);
// 2) deleteReceipt stops when storage.remove errors — the row must survive
//    so "Dipadam" is never shown while the photo still exists (ISS-034).
// The real client module is mocked; each test injects canned query chains.

import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getUser: vi.fn(async () => ({ data: { user: { id: 'u1' } } })),
      getSession: vi.fn(async () => ({ data: { session: { user: { id: 'u1' } } } })),
    },
    from: vi.fn(),
    storage: {
      from: vi.fn(() => ({ remove: vi.fn() })),
    },
  },
  sessionUserId: vi.fn(async () => 'u1'),
}));

import { supabase } from '../lib/supabase';
import { updateSale } from '../api/sales';
import { deleteReceipt } from '../api/receipts';

const from = supabase.from as unknown as ReturnType<typeof vi.fn>;

function chain(result: { data: unknown; error?: unknown }) {
  const builder: Record<string, unknown> = {
    update: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn(async () => result),
    single: vi.fn(async () => result),
  };
  return builder;
}

beforeEach(() => {
  from.mockReset();
});

describe('FUNC-019 updateSale: empty version-filtered update → CONFLICT (ISS-035)', () => {
  it('maps an empty result to CONFLICT, not UNKNOWN/NOT_FOUND', async () => {
    from.mockReturnValueOnce(chain({ data: [] })); // 0 rows matched the stale version
    const r = await updateSale('sale-1', 7, { total_sen: 500 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('CONFLICT');
  });

  it('passes the updated row through on success', async () => {
    const row = { id: 'sale-1', version: 8, total_sen: 500 };
    const b = chain({ data: [row], error: null });
    // .select() must resolve to the result; everything else chains
    (b.select as ReturnType<typeof vi.fn>).mockImplementation(async () => ({ data: [row], error: null }));
    from.mockReturnValueOnce(b);
    const r = await updateSale('sale-1', 7, { total_sen: 500 });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data).toEqual(row);
  });
});

describe('FUNC-013 deleteReceipt: photo removal error stops the delete (ISS-034)', () => {
  function storageMock(removeResult: { data?: unknown; error?: unknown }) {
    const remove = vi.fn(async () => removeResult);
    const storageFrom = vi.fn(() => ({ remove }));
    (supabase.storage as { from: unknown }).from = storageFrom;
    return { remove, storageFrom };
  }

  it('returns an error and does NOT delete the row when storage.remove fails', async () => {
    const { remove } = storageMock({ data: null, error: { message: 'storage down' } });

    // First from() call: the select for photo paths.
    from.mockReturnValueOnce(chain({ data: { photo_path: 'u1/r1.jpg', thumb_path: 'u1/r1_thumb.jpg' } }));
    // If the code (incorrectly) proceeded, a second from() for the delete would be called.
    from.mockReturnValueOnce(chain({ data: [] })); // would be the .delete() chain

    const r = await deleteReceipt('r1');
    expect(r.ok).toBe(false);
    expect(remove).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledWith(['u1/r1.jpg', 'u1/r1_thumb.jpg']); // no '' path
    // The delete chain must never have been reached: only ONE from() call so far.
    expect(from).toHaveBeenCalledTimes(1);
  });

  it('completes when storage.remove succeeds (row delete + gone-check)', async () => {
    const { remove } = storageMock({ data: [], error: null });

    from.mockReturnValueOnce(chain({ data: { photo_path: 'u1/r1.jpg', thumb_path: null } })); // lookup
    from.mockReturnValueOnce(chain({ data: [] })); // .delete() chain
    from.mockReturnValueOnce(chain({ data: null })); // gone-check maybeSingle

    const r = await deleteReceipt('r1');
    expect(r.ok).toBe(true);
    expect(remove).toHaveBeenCalledWith(['u1/r1.jpg']); // null thumb not sent
  });
});
