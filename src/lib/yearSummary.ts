// FEAT-035 / TASK-062 · year summary: aggregation + CSV.
// MYT year boundaries (1 Jan 00:00 – 31 Dec 23:59 MYT), 12-month table with
// zero months shown, category totals in the FQ-087 order, and the
// "rujukan sahaja" disclaimer on screen and in the CSV.
// CSV reuses the recordsToCsv rules: RFC 4180 (CRLF, quoting), UTF-8 BOM,
// formula guard, 2-decimal money, no ids/paths/user id.

import { supabase } from './supabase';
import type { Result } from '../lib/result';
import { guard } from '../api/errors';
import type { ReceiptRow } from '../api/receipts';
import type { SaleRow } from '../api/sales';
import { t } from '../i18n';

const PAGE = 500;

export type YearMonthRow = {
  month: number; // 1..12
  salesSen: number;
  spendSen: number;
  netSen: number;
};

export type YearCategory = {
  category: 'bahan_mentah' | 'pembungkusan' | 'lain_lain' | null;
  totalSen: number;
};

export type YearSummary = {
  year: number;
  totalSalesSen: number;
  totalSpendSen: number;
  netSen: number;
  months: YearMonthRow[]; // 12 rows, zero months included
  categories: YearCategory[]; // FQ-087 order
  receiptCount: number;
  saleCount: number;
};

/** MYT year range as calendar dates: {start: YYYY-01-01, end: YYYY-12-31}. */
export function yearRange(year: number): { start: string; end: string } {
  return { start: `${year}-01-01`, end: `${year}-12-31` };
}

/** Years (newest first) that have any receipt or sale row. */
export async function yearsWithRecords(): Promise<Result<number[]>> {
  return guard(async () => {
    const years = new Set<number>();
    // receipts by receipt_date
    for (let from = 0; ; from += PAGE) {
      const res = await supabase
        .from('receipts')
        .select('receipt_date')
        .order('receipt_date', { ascending: false })
        .range(from, from + PAGE - 1);
      if (res.error) throw new Error(res.error.message);
      const rows = (res.data ?? []) as Array<{ receipt_date: string }>;
      for (const r of rows) years.add(Number(r.receipt_date.slice(0, 4)));
      if (rows.length < PAGE) break;
    }
    // sales by sale_date
    for (let from = 0; ; from += PAGE) {
      const res = await supabase
        .from('sales')
        .select('sale_date')
        .order('sale_date', { ascending: false })
        .range(from, from + PAGE - 1);
      if (res.error) throw new Error(res.error.message);
      const rows = (res.data ?? []) as Array<{ sale_date: string }>;
      for (const r of rows) years.add(Number(r.sale_date.slice(0, 4)));
      if (rows.length < PAGE) break;
    }
    years.add(new MYTYear().current);
    return [...years].sort((a, b) => b - a);
  });
}

/** MYT current year without importing the full dates lib (kept local/simple). */
class MYTYear {
  get current(): number {
    // MYT = UTC+8
    return new Date(Date.now() + 8 * 3600_000).getUTCFullYear();
  }
}

/** The full year summary (paged fetches; REQ-007 no-total rule applies). */
export async function getYearSummary(year: number): Promise<Result<YearSummary>> {
  return guard(async () => {
    const range = yearRange(year);
    const receipts: ReceiptRow[] = [];
    const sales: SaleRow[] = [];

    for (let from = 0; ; from += PAGE) {
      const res = await supabase
        .from('receipts')
        .select('*')
        .gte('receipt_date', range.start)
        .lte('receipt_date', range.end)
        .order('created_at', { ascending: false })
        .range(from, from + PAGE - 1);
      if (res.error) throw new Error(res.error.message);
      const rows = (res.data ?? []) as ReceiptRow[];
      receipts.push(...rows);
      if (rows.length < PAGE) break;
    }
    for (let from = 0; ; from += PAGE) {
      const res = await supabase
        .from('sales')
        .select('*')
        .gte('sale_date', range.start)
        .lte('sale_date', range.end)
        .order('created_at', { ascending: false })
        .range(from, from + PAGE - 1);
      if (res.error) throw new Error(res.error.message);
      const rows = (res.data ?? []) as SaleRow[];
      sales.push(...rows);
      if (rows.length < PAGE) break;
    }

    const months: YearMonthRow[] = [];
    for (let m = 1; m <= 12; m++) {
      const mm = String(m).padStart(2, '0');
      const mReceipts = receipts.filter((r) => r.receipt_date.slice(5, 7) === mm);
      const mSales = sales.filter((s) => s.sale_date.slice(5, 7) === mm);
      const salesSen = mSales.reduce((a, s) => a + s.total_sen, 0);
      // REQ-007: receipts without a total are not counted in spending
      const spendSen = mReceipts
        .filter((r) => r.total_sen !== null)
        .reduce((a, r) => a + (r.total_sen ?? 0), 0);
      months.push({ month: m, salesSen, spendSen, netSen: salesSen - spendSen });
    }

    // FQ-087 order: bahan_mentah, pembungkusan, lain_lain, then "no category"
    const catSums = new Map<string, number>();
    for (const r of receipts) {
      if (r.total_sen === null) continue;
      const key = r.category ?? 'none';
      catSums.set(key, (catSums.get(key) ?? 0) + r.total_sen);
    }
    const order: Array<'bahan_mentah' | 'pembungkusan' | 'lain_lain' | null> = [
      'bahan_mentah', 'pembungkusan', 'lain_lain', null,
    ];
    const categories: YearCategory[] = order
      .map((c) => ({ category: c, totalSen: catSums.get(c ?? 'none') ?? 0 }))
      .filter((c) => c.totalSen > 0);

    const totalSalesSen = sales.reduce((a, s) => a + s.total_sen, 0);
    const totalSpendSen = receipts
      .filter((r) => r.total_sen !== null)
      .reduce((a, r) => a + (r.total_sen ?? 0), 0);

    return {
      year,
      totalSalesSen,
      totalSpendSen,
      netSen: totalSalesSen - totalSpendSen,
      months,
      categories,
      receiptCount: receipts.length,
      saleCount: sales.length,
    };
  });
}

// --- CSV ------------------------------------------------------------------

function csvField(text: string): string {
  let v = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  if (v.includes('"') || v.includes(',') || v.includes('\n') || v.includes('\r')) {
    v = `"${v.replace(/"/g, '""')}"`;
  }
  return v;
}

function moneyCell(sen: number): string {
  const sign = sen < 0 ? '-' : '';
  const abs = Math.abs(Math.trunc(sen));
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

function monthLabel(m: number): string {
  const names = t('chart.monthNames').split(',');
  return names[m - 1] ?? String(m);
}

function catLabel(c: YearCategory['category']): string {
  return c ? t(`cat.${c}`) : t('label.noCategory');
}

/** Year CSV: monthly rows + category totals + the disclaimer line. */
export function yearToCsv(summary: YearSummary): string {
  const header = [
    t('csv.yearMonth'), t('csv.yearSales'), t('csv.yearSpend'), t('csv.yearNet'),
  ];
  const rows: string[][] = [header.map(csvField)];

  for (const m of summary.months) {
    rows.push([
      csvField(`${summary.year}-${String(m.month).padStart(2, '0')} (${monthLabel(m.month)})`),
      moneyCell(m.salesSen),
      moneyCell(m.spendSen),
      moneyCell(m.netSen),
    ]);
  }

  // category totals
  rows.push([csvField(''), '', '', '']);
  rows.push([csvField(t('label.spendingByCategory')), csvField(t('csv.yearTotal')), '', '']);
  for (const c of summary.categories) {
    rows.push([csvField(catLabel(c.category)), moneyCell(c.totalSen), '', '']);
  }

  // grand totals
  rows.push([csvField(''), '', '', '']);
  rows.push([
    csvField(`${t('label.yearTotalSales')}`),
    moneyCell(summary.totalSalesSen),
    csvField(t('label.yearTotalSpend')),
    moneyCell(summary.totalSpendSen),
  ]);

  // disclaimer (plain text, formula-guarded)
  rows.push([csvField(''), '', '', '']);
  rows.push([csvField(t('msg.yearDisclaimer')), '', '', '']);

  return '\uFEFF' + rows.map((r) => r.join(',')).join('\r\n');
}

/** resitku-YYYY.csv */
export function yearCsvFileName(year: number): string {
  return `resitku-${year}.csv`;
}
