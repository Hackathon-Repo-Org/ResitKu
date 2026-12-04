// FQ-089 / FEAT-027 · unit tests for recordsToCsv:
// headers in the current language, both row types, RFC 4180 quoting (comma,
// quote, newline), the formula guard, empty totals, 2-decimal money, the BOM,
// and no id / path / user id columns.

import { describe, expect, it } from 'vitest';
import { recordsToCsv, csvFileName } from '../lib/csv';
import type { RecordsSummary } from '../api/records';
import { t } from '../i18n';

type Item = RecordsSummary['items'][number];

function itemSale(name: string, opts: { qty?: number; unit?: number; disc?: number | null; total?: number } = {}): Item {
  return {
    type: 'sale' as const,
    row: {
      id: 'sale-1', user_id: 'u1', sale_date: '2026-12-04', kind: 'item' as const,
      dessert_id: null, item_name: name, unit_price_sen: opts.unit ?? 500,
      quantity: opts.qty ?? 2, discount_sen: opts.disc ?? null,
      total_sen: opts.total ?? 1000, version: 1, created_at: '2026-12-04T10:00:00Z',
    },
  };
}
function dailySale(total: number): Item {
  return {
    type: 'sale' as const,
    row: {
      id: 'sale-2', user_id: 'u1', sale_date: '2026-12-04', kind: 'daily_total' as const,
      dessert_id: null, item_name: null, unit_price_sen: null, quantity: null,
      discount_sen: null, total_sen: total, version: 1, created_at: 'x',
    },
  };
}
function receipt(name: string | null, category: string | null, total: number | null): Item {
  return {
    type: 'receipt',
    row: {
      id: 'receipt-1', user_id: 'u1', receipt_date: '2026-12-03', supplier_name: name,
      supplier_norm: '', category, total_sen: total, tax_sen: null,
      photo_path: 'u1/pic.jpg', thumb_path: 'u1/pic_thumb.jpg', version: 1, created_at: '2026-12-03T10:00:00Z',
    },
  } as Item;
}
function summary(items: RecordsSummary['items']): RecordsSummary {
  return {
    salesSen: 0, expenseSen: 0, receiptCount: 0, noTotalCount: 0, netSen: 0,
    topSellers: [], byCategory: [], items,
  };
}

describe('FQ-089: recordsToCsv', () => {
  it('starts with the UTF-8 BOM and the headers in the current language', () => {
    const csv = recordsToCsv(summary([]));
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const first = csv.slice(1).split('\r\n')[0];
    expect(first).toBe(
      [t('csv.type'), t('csv.date'), t('csv.name'), t('csv.category'),
        t('csv.quantity'), t('csv.unitPrice'), t('csv.discount'), t('csv.total')].join(','),
    );
  });

  it('writes sale and receipt rows with money as plain 2-decimal numbers', () => {
    const csv = recordsToCsv(summary([
      itemSale('Kek', { qty: 2, unit: 500, disc: 100, total: 900 }),
      receipt('Kedai Ujian', 'bahan_mentah', 1234),
    ]));
    const lines = csv.slice(1).split('\r\n').filter((l) => l.length > 0);
    expect(lines).toHaveLength(3);
    // oldest first: the receipt (3 Dec) precedes the sale (4 Dec)
    const recCols = lines[1].split(',');
    expect(recCols[0]).toBe(t('csv.expense'));
    expect(recCols[1]).toBe('2026-12-03');
    expect(recCols[2]).toBe('Kedai Ujian');
    expect(recCols[3]).toBe(t('cat.bahan_mentah'));
    expect(recCols[7]).toBe('12.34');
    const saleCols = lines[2].split(',');
    expect(saleCols[0]).toBe(t('csv.sale'));
    expect(saleCols[1]).toBe('2026-12-04');
    expect(saleCols[2]).toBe('Kek');
    expect(saleCols[4]).toBe('2');
    expect(saleCols[5]).toBe('5.00');
    expect(saleCols[6]).toBe('1.00');
    expect(saleCols[7]).toBe('9.00');
  });

  it('daily-total sales use label.dailyTotal as the name and empty qty/price', () => {
    const csv = recordsToCsv(summary([dailySale(7500)]));
    const cols = csv.slice(1).split('\r\n')[1].split(',');
    expect(cols[2]).toBe(t('label.dailyTotal'));
    expect(cols[4]).toBe('');
    expect(cols[5]).toBe('');
    expect(cols[7]).toBe('75.00');
  });

  it('quotes fields with a comma, a quote (doubled) or a newline', () => {
    const csv = recordsToCsv(summary([itemSale('Kek, "Terserap",\n2')]));
    const cols = csv.slice(1).split('\r\n')[1];
    expect(cols).toContain('"Kek, ""Terserap"",\n2"');
  });

  it('formula guard: a text cell starting with = + - @ gets a leading apostrophe', () => {
    for (const name of ['=SUM(A1)', '+2', '-5', '@x']) {
      const csv = recordsToCsv(summary([itemSale(name)]));
      const line = csv.slice(1).split('\r\n')[1];
      expect(line).toContain(`'${name}`);
    }
  });

  it('null receipt total and no supplier → empty cells', () => {
    const csv = recordsToCsv(summary([receipt(null, null, null)]));
    const cols = csv.slice(1).split('\r\n')[1].split(',');
    expect(cols[2]).toBe('');
    expect(cols[3]).toBe('');
    expect(cols[7]).toBe('');
  });

  it('no id, photo path, user id or email anywhere in the file', () => {
    const csv = recordsToCsv(summary([
      itemSale('Kek'), receipt('Kedai', null, 500),
    ]));
    expect(csv).not.toContain('sale-1');
    expect(csv).not.toContain('receipt-1');
    expect(csv).not.toContain('u1');
    expect(csv).not.toContain('pic.jpg');
    expect(csv).not.toContain('@test');
  });

  it('csvFileName uses the month shown', () => {
    expect(csvFileName({ start: '2026-11-01' })).toBe('resitku-2026-11.csv');
    expect(csvFileName({ start: '2026-12-04' })).toBe('resitku-2026-12.csv');
  });
});
