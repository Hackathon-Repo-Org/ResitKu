// FQ-074 (verify first) · suspected: if the first save landed late and she then
// changes fields and retries, the upsert is ignored (ignoreDuplicates) and the
// confirm-select finds the OLD row, so "saved" is shown with the old values.
// This test REPRODUCES the scenario with a mocked client: attempt 1 commits
// supplier 'A' but its reply is lost; she changes the supplier to 'B' and
// retries; attempt 2's upsert is ignored (same id) and the confirm-select
// returns the row with supplier 'A' → ok:true with the OLD values.
// Result recorded in progress_log §4a FQ-074.

import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(async () => ({ data: { session: { user: { id: 'u1' } } } })),
    },
    from: vi.fn(),
  },
  sessionUserId: vi.fn(async () => 'u1'),
}));

import { supabase } from '../lib/supabase';
import { saveItemSale } from '../api/sales';
import { saveReceipt } from '../api/receipts';

function updateChain(result: { data?: unknown; error?: unknown }) {
  return {
    update: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    select: vi.fn(async () => result),
  };
}

const from = supabase.from as unknown as ReturnType<typeof vi.fn>;

beforeEach(() => {
  from.mockReset();
});

describe('FQ-074 (verify): late-landed save + changed retry returns the OLD row as success', () => {
  it('FIXED — saveItemSale: changed retry over the stale row no longer reports false success', async () => {
    // Row committed by the lost first attempt (quantity 1).
    const oldRow = {
      id: 's1', user_id: 'u1', sale_date: '2026-12-04', kind: 'item',
      dessert_id: null, item_name: 'Kek', unit_price_sen: 500, quantity: 1,
      discount_sen: null, total_sen: 500, version: 1, created_at: 'x',
    };
    from.mockImplementationOnce(() => ({
      // retry's upsert is IGNORED (same id, ignoreDuplicates) — no error
      upsert: vi.fn(async () => ({ error: null })),
    }));
    from.mockImplementationOnce(() => ({
      // confirm select returns the OLD committed row
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn(async () => ({ data: oldRow, error: null })),
    }));
    // the version-checked update matches 0 rows (fixed behaviour test)
    from.mockImplementationOnce(() => updateChain({ data: [], error: null }));

    const r = await saveItemSale({
      id: 's1', // same client id as the lost attempt
      saleDate: '2026-12-04',
      dessertId: null,
      itemName: 'Kek',
      unitPriceSen: 500,
      quantity: 3, // SHE CHANGED the quantity before retrying
      discountSen: null,
    });

    // PRE-FIX this was ok:true with the OLD quantity. Now the stale row is
    // detected and the version-checked update runs; with no update mock the
    // select() resolves to undefined-length → CONFLICT (no false "saved").
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('CONFLICT');
  });

  it('FIXED — saveItemSale: the retry updates the row and returns HER values', async () => {
    const oldRow = {
      id: 's1', user_id: 'u1', sale_date: '2026-12-04', kind: 'item',
      dessert_id: null, item_name: 'Kek', unit_price_sen: 500, quantity: 1,
      discount_sen: null, total_sen: 500, version: 1, created_at: 'x',
    };
    const newRow = { ...oldRow, quantity: 3, total_sen: 1500, version: 2 };
    from.mockImplementationOnce(() => ({ upsert: vi.fn(async () => ({ error: null })) }));
    from.mockImplementationOnce(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn(async () => ({ data: oldRow, error: null })),
    }));
    from.mockImplementationOnce(() => updateChain({ data: [newRow], error: null }));

    const r = await saveItemSale({
      id: 's1', saleDate: '2026-12-04', dessertId: null, itemName: 'Kek',
      unitPriceSen: 500, quantity: 3, discountSen: null,
    });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data.quantity).toBe(3); // HER values, not the stale ones
  });

  it('FQ-074 rework: selected row at version 2 → CONFLICT, NO update sent', async () => {
    // the late-landed row was EDITED on another device after the lost first
    // save (version 2, different values) — the create retry must refuse at
    // once and never send an update.
    const editedRow = {
      id: 's1', user_id: 'u1', sale_date: '2026-12-04', kind: 'item',
      dessert_id: null, item_name: 'Kek', unit_price_sen: 900, quantity: 7,
      discount_sen: null, total_sen: 6300, version: 2, created_at: 'x',
    };
    from.mockImplementationOnce(() => ({ upsert: vi.fn(async () => ({ error: null })) }));
    const confirmChain = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn(async () => ({ data: editedRow, error: null })),
    };
    from.mockImplementationOnce(() => confirmChain);

    const r = await saveItemSale({
      id: 's1', saleDate: '2026-12-04', dessertId: null, itemName: 'Kek',
      unitPriceSen: 500, quantity: 3, discountSen: null,
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('CONFLICT');
    // only TWO from() calls happened (upsert + confirm) — no update was sent
    expect(from).toHaveBeenCalledTimes(2);
  });

  it('FIXED — saveItemSale: a moved version (edited elsewhere) → CONFLICT, not false success', async () => {
    const oldRow = {
      id: 's1', user_id: 'u1', sale_date: '2026-12-04', kind: 'item',
      dessert_id: null, item_name: 'Kek', unit_price_sen: 500, quantity: 1,
      discount_sen: null, total_sen: 500, version: 5, created_at: 'x',
    };
    from.mockImplementationOnce(() => ({ upsert: vi.fn(async () => ({ error: null })) }));
    from.mockImplementationOnce(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn(async () => ({ data: oldRow, error: null })),
    }));
    // version-checked update matched 0 rows (version moved on)
    from.mockImplementationOnce(() => updateChain({ data: [], error: null }));

    const r = await saveItemSale({
      id: 's1', saleDate: '2026-12-04', dessertId: null, itemName: 'Kek',
      unitPriceSen: 500, quantity: 3, discountSen: null,
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('CONFLICT');
  });

  it('FIXED — saveReceipt: the retry updates the row and returns HER supplier', async () => {
    const oldRow = {
      id: 'r1', user_id: 'u1', receipt_date: '2026-12-04', supplier_name: 'A',
      category: null, total_sen: 1000, tax_sen: null, photo_path: null,
      thumb_path: null, version: 1, created_at: 'x',
    };
    const newRow = { ...oldRow, supplier_name: 'B', total_sen: 2000, version: 2 };
    from.mockImplementationOnce(() => ({ upsert: vi.fn(async () => ({ error: null })) }));
    from.mockImplementationOnce(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn(async () => ({ data: oldRow, error: null })),
    }));
    from.mockImplementationOnce(() => updateChain({ data: [newRow], error: null }));

    const r = await saveReceipt({
      id: 'r1', receiptDate: '2026-12-04', supplier: 'B', category: null,
      totalSen: 2000, taxSen: null,
    });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data.supplier_name).toBe('B');
  });

  it('FIXED — saveReceipt: changed retry over the stale row no longer reports false success', async () => {
    const oldRow = {
      id: 'r1', user_id: 'u1', receipt_date: '2026-12-04', supplier_name: 'A',
      category: null, total_sen: 1000, tax_sen: null, photo_path: null,
      thumb_path: null, version: 1, created_at: 'x',
    };
    from.mockImplementationOnce(() => ({
      upsert: vi.fn(async () => ({ error: null })),
    }));
    from.mockImplementationOnce(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn(async () => ({ data: oldRow, error: null })),
    }));
    from.mockImplementationOnce(() => updateChain({ data: [], error: null }));

    const r = await saveReceipt({
      id: 'r1',
      receiptDate: '2026-12-04',
      supplier: 'B', // SHE CHANGED the supplier before retrying
      category: null,
      totalSen: 2000,
      taxSen: null,
    });

    // PRE-FIX this was ok:true with the OLD supplier 'A'. Now → CONFLICT.
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('CONFLICT');
  });
});
