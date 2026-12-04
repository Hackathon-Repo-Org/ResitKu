// FQ-086 / FEAT-024 · unit tests for topSellers:
// grouping by stored item_name, sort order and tie-breaks, the top-5 cut,
// daily-total sales ignored, empty input → [].

import { describe, expect, it } from 'vitest';
import { topSellers, type SaleRow } from '../api/records';

function sale(name: string | null, kind: 'item' | 'daily_total', qty: number, totalSen: number): SaleRow {
  return {
    id: Math.random().toString(), user_id: 'u1', sale_date: '2026-12-04', kind,
    dessert_id: null, item_name: name, unit_price_sen: 100, quantity: qty,
    discount_sen: null, total_sen: totalSen, version: 1, created_at: 'x',
  };
}

describe('FQ-086: topSellers', () => {
  it('groups by stored item_name and sums quantity and total', () => {
    const r = topSellers([
      sale('Kek Lapis', 'item', 2, 2400),
      sale('Kek Lapis', 'item', 1, 1200),
      sale('Puding', 'item', 3, 900),
    ]);
    expect(r).toHaveLength(2);
    // tie on qty 3 → higher total first
    expect(r[0]).toEqual({ name: 'Kek Lapis', qty: 3, totalSen: 3600 });
    expect(r[1]).toEqual({ name: 'Puding', qty: 3, totalSen: 900 });
  });

  it('tie on quantity → higher total first; tie on both → name order', () => {
    const r = topSellers([
      sale('B', 'item', 2, 1000),
      sale('A', 'item', 2, 2000),
      sale('C', 'item', 2, 2000),
    ]);
    expect(r.map((x) => x.name)).toEqual(['A', 'C', 'B']);
  });

  it('keeps only the top 5', () => {
    const r = topSellers([
      sale('a', 'item', 1, 100), sale('b', 'item', 2, 100), sale('c', 'item', 3, 100),
      sale('d', 'item', 4, 100), sale('e', 'item', 5, 100), sale('f', 'item', 6, 100),
    ]);
    expect(r).toHaveLength(5);
    expect(r.map((x) => x.name)).toEqual(['f', 'e', 'd', 'c', 'b']);
  });

  it('daily-total sales are not counted', () => {
    const r = topSellers([sale(null, 'daily_total', 1, 5000), sale('Kek', 'item', 1, 500)]);
    expect(r).toHaveLength(1);
    expect(r[0].name).toBe('Kek');
  });

  it('empty input → []', () => {
    expect(topSellers([])).toEqual([]);
  });
});
