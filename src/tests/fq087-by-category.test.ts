// FQ-087 / FEAT-025 · unit tests for spendingByCategory:
// grouping, null category → "no category", receipts without a total ignored,
// group sums add up exactly to expenseSen, fixed category order.

import { describe, expect, it } from 'vitest';
import { spendingByCategory, type ReceiptRow } from '../api/records';

function receipt(category: string | null, totalSen: number | null): ReceiptRow {
  return {
    id: Math.random().toString(), user_id: 'u1', receipt_date: '2026-12-04',
    supplier_name: null, category, total_sen: totalSen, tax_sen: null,
    photo_path: null, thumb_path: null, version: 1, created_at: 'x',
  } as ReceiptRow;
}

describe('FQ-087: spendingByCategory', () => {
  it('groups receipts with a total by category; null → "no category" last', () => {
    const r = spendingByCategory([
      receipt('bahan_mentah', 1000),
      receipt(null, 500),
      receipt('lain_lain', 300),
      receipt('pembungkusan', 200),
    ]);
    expect(r.map((c) => c.category)).toEqual(['bahan_mentah', 'pembungkusan', 'lain_lain', null]);
    expect(r[0]).toMatchObject({ totalSen: 1000, count: 1 });
    expect(r[3]).toMatchObject({ totalSen: 500, count: 1 });
  });

  it('receipts without a total are ignored (REQ-007 rule as expenseSen)', () => {
    const r = spendingByCategory([receipt('bahan_mentah', null), receipt(null, null)]);
    expect(r).toEqual([]);
  });

  it('group sums add up exactly to expenseSen', () => {
    const receipts = [
      receipt('bahan_mentah', 1234),
      receipt('bahan_mentah', 2),
      receipt('pembungkusan', 555),
      receipt(null, 209),
      receipt('lain_lain', null),
    ];
    const r = spendingByCategory(receipts);
    const sum = r.reduce((a, c) => a + c.totalSen, 0);
    const expense = receipts.reduce((a, x) => a + (x.total_sen ?? 0), 0);
    expect(sum).toBe(expense);
  });

  it('empty groups are skipped; fixed order kept', () => {
    const r = spendingByCategory([receipt('lain_lain', 700)]);
    expect(r).toHaveLength(1);
    expect(r[0].category).toBe('lain_lain');
  });
});
