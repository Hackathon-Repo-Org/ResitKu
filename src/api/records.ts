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

export function rangeFor(kind: 'today' | 'week' | 'month'): DateRange {
  if (kind === 'today') {
    const d = todayMYT();
    return { start: d, end: d };
  }
  if (kind === 'week') return weekRangeMYT();
  return monthRangeMYT();
}

// FUNC-021: getRecordsSummary ---------------------------------------------------
export async function getRecordsSummary(range: DateRange): Promise<Result<RecordsSummary>> {
  return guard(async () => {
    const receiptsPromise = supabase
      .from('receipts')
      .select('*')
      .gte('receipt_date', range.start)
      .lte('receipt_date', range.end)
      .order('created_at', { ascending: false })
      .limit(500);

    const salesPromise = supabase
      .from('sales')
      .select('*')
      .gte('sale_date', range.start)
      .lte('sale_date', range.end)
      .order('created_at', { ascending: false })
      .limit(500);

    const [receiptsRes, salesRes] = await Promise.all([receiptsPromise, salesPromise]);
    if (receiptsRes.error) throw new Error(receiptsRes.error.message);
    if (salesRes.error) throw new Error(salesRes.error.message);

    const receipts = (receiptsRes.data ?? []) as ReceiptRow[];
    const sales = (salesRes.data ?? []) as SaleRow[];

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
