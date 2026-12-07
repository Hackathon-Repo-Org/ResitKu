// MOD-007 · FUNC-021, 022 (§11) + FEAT-003, 012, REQ-007, 023–026.
// Receipts by receipt_date, sales by sale_date; integer sums in the browser (DF-5).
// Any query fails → error; never partial totals (REQ-026).

import { supabase } from '../lib/supabase';
import type { Result } from '../lib/result';
import { guard } from './errors';
import { todayMYT, mytDayWindow, weekRangeMYT, monthRangeMYT } from '../lib/dates';
import type { ReceiptRow } from './receipts';
import type { SaleRow } from './sales';
export type { ReceiptRow, SaleRow };

export type RecordsSummary = {
  salesSen: number;
  expenseSen: number;
  receiptCount: number;
  noTotalCount: number;
  netSen: number;
  topSellers: TopSeller[];
  byCategory: CategorySpend[];
  items: Array<
    | { type: 'receipt'; row: ReceiptRow }
    | { type: 'sale'; row: SaleRow }
  >;
};

export type DateRange = { start: string; end: string };

// FQ-088: `offset` shifts the period back (0 = current, -1 = the one before, …).
// Pure date math on MYT; `now` is injectable for tests.
export function rangeFor(
  kind: 'today' | 'week' | 'month',
  offset = 0,
  now: Date = new Date(),
): DateRange {
  const shifted = new Date(now);
  if (kind === 'today') {
    shifted.setUTCDate(shifted.getUTCDate() + offset);
    const d = todayMYT(shifted);
    return { start: d, end: d };
  }
  if (kind === 'week') {
    shifted.setUTCDate(shifted.getUTCDate() + offset * 7);
    return weekRangeMYT(shifted);
  }
  // FQ-088 rework: take year/month from the MYT CALENDAR date (todayMYT), not
  // from the instant — between 00:00 and 08:00 MYT on the 1st, the raw instant
  // is still the last day of the PREVIOUS month, so getUTCMonth() showed the
  // wrong month (reproduced: 2027-01-31T18:00Z → January instead of February).
  // The offset moves whole months on the calendar date; the day is CLAMPED to
  // the target month's last day (31 Mar − 1 month = 28/29 Feb).
  const cal = todayMYT(shifted); // "YYYY-MM-DD" in MYT
  const [y, m, dayOfMonth] = cal.split('-').map(Number);
  const target = new Date(Date.UTC(y, m - 1 + offset, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(dayOfMonth, lastDay));
  return monthRangeMYT(target);
}

// FUNC-021: getRecordsSummary ---------------------------------------------------
// FQ-068: pages until fewer than PAGE rows come back, so a busy month's totals
// are never silently truncated at 500 rows (REQ-026).
const PAGE = 500;

export async function getRecordsSummary(range: DateRange): Promise<Result<RecordsSummary>> {
  return guard(async () => {
    const receipts: ReceiptRow[] = [];
    const sales: SaleRow[] = [];

    // page receipts by receipt_date range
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

    // page sales by sale_date range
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

    // REQ-007: only receipts with NO total are excluded; a missing supplier still counts.
    const withTotal = receipts.filter((r) => r.total_sen !== null);
    const expenseSen = withTotal.reduce((a, r) => a + (r.total_sen ?? 0), 0);
    const salesSen = sales.reduce((a, s) => a + s.total_sen, 0);

    const items: RecordsSummary['items'] = [
      ...receipts.map((row) => ({ type: 'receipt' as const, row })),
      ...sales.map((row) => ({ type: 'sale' as const, row })),
    ].sort((a, b) => (a.row.created_at < b.row.created_at ? 1 : -1));

    return {
      salesSen,
      expenseSen,
      receiptCount: receipts.length,
      noTotalCount: receipts.length - withTotal.length,
      netSen: salesSen - expenseSen,
      topSellers: topSellers(sales),
      byCategory: spendingByCategory(receipts),
      items,
    };
  });
}

// FQ-086 / FEAT-024: best sellers — the period's ITEM sales grouped by the
// stored item_name (REQ-018 copy, no normalising), quantity and total_sen
// summed; sorted by quantity desc, then total desc, then name; top 5.
// Daily-total sales are not counted.
export type TopSeller = { name: string; qty: number; totalSen: number };

export function topSellers(sales: SaleRow[]): TopSeller[] {
  const byName = new Map<string, { qty: number; totalSen: number }>();
  for (const s of sales) {
    if (s.kind !== 'item' || !s.item_name) continue;
    const cur = byName.get(s.item_name) ?? { qty: 0, totalSen: 0 };
    cur.qty += s.quantity ?? 0;
    cur.totalSen += s.total_sen;
    byName.set(s.item_name, cur);
  }
  return Array.from(byName.entries())
    .map(([name, v]) => ({ name, ...v }))
    .sort((a, b) => b.qty - a.qty || b.totalSen - a.totalSen || a.name.localeCompare(b.name))
    .slice(0, 5);
}

// FQ-087 / FEAT-025: spending by category — receipts WITH a total only (the
// same rule as expenseSen, REQ-007), grouped by category. Order: the three
// fixed categories then "no category" last; empty groups skipped. The group
// sums add up exactly to expenseSen (integer sen).
export const CATEGORY_KEYS = ['bahan_mentah', 'pembungkusan', 'lain_lain'] as const;

export type CategorySpend = { category: string | null; totalSen: number; count: number };

export function spendingByCategory(receipts: ReceiptRow[]): CategorySpend[] {
  const sums = new Map<string, { totalSen: number; count: number }>();
  for (const r of receipts) {
    if (r.total_sen === null) continue; // receipts without a total are excluded
    const key = r.category ?? '__none__';
    const cur = sums.get(key) ?? { totalSen: 0, count: 0 };
    cur.totalSen += r.total_sen;
    cur.count += 1;
    sums.set(key, cur);
  }
  const out: CategorySpend[] = [];
  for (const cat of CATEGORY_KEYS) {
    const v = sums.get(cat);
    if (v) out.push({ category: cat, ...v });
  }
  const none = sums.get('__none__');
  if (none) out.push({ category: null, ...none });
  return out;
}

// FUNC-022: getTodayCounts — by created_at within today MYT (REQ-041, TEST-054).
export async function getTodayCounts(): Promise<Result<{ receipts: number; sales: number }>> {
  return guard(async () => {
    const w = mytDayWindow(todayMYT());
    const receiptsPromise = supabase
      .from('receipts')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', w.startUTC)
      .lte('created_at', w.endUTC);
    const salesPromise = supabase
      .from('sales')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', w.startUTC)
      .lte('created_at', w.endUTC);

    const [receiptsRes, salesRes] = await Promise.all([receiptsPromise, salesPromise]);
    if (receiptsRes.error) throw new Error(receiptsRes.error.message);
    if (salesRes.error) throw new Error(salesRes.error.message);

    return { receipts: receiptsRes.count ?? 0, sales: salesRes.count ?? 0 };
  });
}

// Profile card (S16): all-time counts for the signed-in user (RLS limits the
// rows to the user's own). head:true + count:'exact' returns no row data.
export async function getAccountCounts(): Promise<
  Result<{ receipts: number; sales: number; desserts: number }>
> {
  return guard(async () => {
    const count = (table: 'receipts' | 'sales' | 'desserts') =>
      supabase.from(table).select('id', { count: 'exact', head: true });
    const [r, s, d] = await Promise.all([count('receipts'), count('sales'), count('desserts')]);
    for (const x of [r, s, d]) if (x.error) throw new Error(x.error.message);
    return { receipts: r.count ?? 0, sales: s.count ?? 0, desserts: d.count ?? 0 };
  });
}
