// MOD-007 · FUNC-021, 022 (§11) + FEAT-003, 012, REQ-007, 023–026.
// Receipts by receipt_date, sales by sale_date; integer sums in the browser (DF-5).
// Any query fails → error; never partial totals (REQ-026).

import { supabase } from '../lib/supabase';
import type { Result } from '../lib/result';
import { guard } from './errors';
import { todayMYT, mytDayWindow, weekRangeMYT, monthRangeMYT } from '../lib/dates';
import type { ReceiptRow } from './receipts';
import type { SaleRow } from './sales';

export type RecordsSummary = {
  salesSen: number;
  expenseSen: number;
  receiptCount: number;
  noTotalCount: number;
  netSen: number;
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
  // FQ-088: calendar month arithmetic must CLAMP the day of month — moving
  // 31 March back one month with a raw setUTCMonth overflows into March again
  // (31 Feb does not exist). Clamp to the target month's last day, then
  // monthRangeMYT(shifted) gives the right month (28/29 Feb, Dec of the year
  // before from January, and so on).
  const d = new Date(Date.UTC(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth() + offset,
    1,
  ));
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  const day = Math.min(shifted.getUTCDate(), lastDay);
  d.setUTCDate(day);
  return monthRangeMYT(d);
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
      items,
    };
  });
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
