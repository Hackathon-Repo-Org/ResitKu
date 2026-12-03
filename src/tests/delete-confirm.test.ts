// FQ-050 / TEST-064 · the delete confirm-select must treat its own error as a
// failure — a select that errors (e.g. no signal) is NOT proof the row is gone,
// so "Dipadam"/"msg.deleted" must never be shown on that path (REQ-014, REQ-027).
// Mocked Supabase client: storage.remove and the row delete succeed, then the
// confirming select errors → { ok:false } for all three delete functions.

import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(async () => ({ data: { session: { user: { id: 'u1' } } } })),
    },
    from: vi.fn(),
    storage: {
      from: vi.fn(() => ({ remove: vi.fn(async () => ({ data: [], error: null })) })),
    },
  },
  sessionUserId: vi.fn(async () => 'u1'),
}));

import { supabase } from '../lib/supabase';
import { deleteReceipt } from '../api/receipts';
import { deleteSale } from '../api/sales';
import { deleteDessert } from '../api/desserts';

const from = supabase.from as unknown as ReturnType<typeof vi.fn>;

function chain(result: { data: unknown; error?: unknown }) {
  return {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    single: vi.fn(async () => result),
    maybeSingle: vi.fn(async () => result),
  };
}

// Chain where maybeSingle (the confirm select) fails.
function chainConfirmError() {
  const b = chain({ data: null });
  (b.maybeSingle as ReturnType<typeof vi.fn>).mockImplementation(async () => ({
    data: null,
    error: { message: 'TypeError: Failed to fetch' },
  }));
  return b;
}

beforeEach(() => {
  from.mockReset();
});

describe('FQ-050 / TEST-064: confirm-select error → { ok:false } (no false "Dipadam")', () => {
  it('deleteReceipt: confirm select errors → error, though the row delete "succeeded"', async () => {
    from.mockReturnValueOnce(chain({ data: { photo_path: null, thumb_path: null } })); // lookup
    from.mockReturnValueOnce(chain({ data: [] })); // delete
    from.mockReturnValueOnce(chainConfirmError()); // confirm select → network error

    const r = await deleteReceipt('r1');
    expect(r.ok).toBe(false);
    expect(from).toHaveBeenCalledTimes(3); // never a success path past the confirm select
  });

  it('deleteSale: confirm select errors → error', async () => {
    from.mockReturnValueOnce(chain({ data: [] })); // delete
    from.mockReturnValueOnce(chainConfirmError()); // confirm select → network error

    const r = await deleteSale('s1');
    expect(r.ok).toBe(false);
    expect(from).toHaveBeenCalledTimes(2);
  });

  it('deleteDessert: confirm select errors → error', async () => {
    from.mockReturnValueOnce(chain({ data: [] })); // delete
    from.mockReturnValueOnce(chainConfirmError()); // confirm select → network error

    const r = await deleteDessert('d1');
    expect(r.ok).toBe(false);
    expect(from).toHaveBeenCalledTimes(2);
  });

  it('deleteSale: row still present after delete → error (control)', async () => {
    from.mockReturnValueOnce(chain({ data: [] })); // delete
    from.mockReturnValueOnce(chain({ data: { id: 's1' } })); // confirm finds the row

    const r = await deleteSale('s1');
    expect(r.ok).toBe(false);
  });

  it('deleteSale: confirm select clean and row gone → ok (control)', async () => {
    from.mockReturnValueOnce(chain({ data: [] })); // delete
    from.mockReturnValueOnce(chain({ data: null })); // confirm: gone

    const r = await deleteSale('s1');
    expect(r.ok).toBe(true);
  });
});
