// FEAT-033 / TASK-060 · chart data aggregation for the S11 records chart.
// Pure functions: period buckets (last N weeks / months, MYT via rangeFor),
// sales and spending sums per bucket from the existing RecordsSummary shape
// (rows already filtered by range; daily-total sales count as sales —
// getRecordsSummary sums all sales, which covers it).
// Deleted rows: S11 data comes from getRecordsSummary, which reads live
// tables only (rows are hard-deleted, not soft-deleted) — nothing to exclude.

import { rangeFor, type DateRange } from '../api/records';
import type { ReceiptRow } from '../api/receipts';
import type { SaleRow } from '../api/sales';

export type ChartPeriod = {
  range: DateRange;
  label: string; // short axis label: "W-3"… or "Jan"…
  salesSen: number;
  spendSen: number;
  current: boolean;
};

export type ChartBucket = { range: DateRange; label: string; current: boolean };

/**
 * The last N periods ending at the current one, oldest first.
 * kind 'week' → 4 week buckets (Mon–Sun MYT, offset 0..-3);
 * kind 'month' → 6 month buckets. Labels are locale-independent short keys:
 * weeks "W1".."W4" (W4 = current) rendered via t(); months use the MYT month
 * number, rendered by the caller.
 */
export function chartBuckets(
  kind: 'week' | 'month',
  n: number,
  now: Date = new Date(),
): ChartBucket[] {
  const out: ChartBucket[] = [];
  for (let i = -(n - 1); i <= 0; i++) {
    const range = rangeFor(kind, i, now);
    if (kind === 'week') {
      // W1 is the OLDEST; the current week is the last (W4 for n=4).
      out.push({ range, label: `W${i + n}`, current: i === 0 });
    } else {
      const monthNum = Number(range.start.slice(5, 7));
      out.push({ range, label: String(monthNum), current: i === 0 });
    }
  }
  return out;
}

/** Sum a receipt/sale row's period into the bucket whose range contains it. */
export function aggregatePeriods(
  buckets: ChartBucket[],
  receipts: ReceiptRow[],
  sales: SaleRow[],
): ChartPeriod[] {
  // byStart maps a range's start ISO date to its index (ranges are unique)
  const byStart = new Map(buckets.map((b, i) => [b.range.start, i]));
  const sums = buckets.map(() => ({ sales: 0, spend: 0 }));

  for (const r of receipts) {
    const idx = indexFor(byStart, buckets, r.receipt_date);
    if (idx === -1) continue;
    // REQ-007: receipts without a total are not counted in spending
    if (r.total_sen !== null) sums[idx].spend += r.total_sen;
  }
  for (const s of sales) {
    const idx = indexFor(byStart, buckets, s.sale_date);
    if (idx === -1) continue;
    sums[idx].sales += s.total_sen; // daily-total sales count as sales
  }

  return buckets.map((b, i) => ({
    range: b.range,
    label: b.label,
    salesSen: sums[i].sales,
    spendSen: sums[i].spend,
    current: b.current,
  }));
}

/** The ranges are contiguous and sorted; a date before the first start or after
 *  the last end maps to -1, otherwise to the last bucket whose start ≤ date. */
function indexFor(
  byStart: Map<string, number>,
  buckets: ChartBucket[],
  isoDate: string,
): number {
  const exact = byStart.get(isoDate);
  if (exact !== undefined) return exact;
  if (isoDate < buckets[0].range.start || isoDate > buckets[buckets.length - 1].range.end) {
    return -1;
  }
  // binary-ish scan: last bucket with start ≤ date
  for (let i = buckets.length - 1; i >= 0; i--) {
    if (buckets[i].range.start <= isoDate) return i;
  }
  return -1;
}

/**
 * Aggregate from many loaded periods: the caller fetches one summary per
 * bucket (reusing getRecordsSummary) and passes the salesSen/expenseSen.
 */
export function chartPeriodsFromSummaries(
  buckets: ChartBucket[],
  summaries: Array<{ salesSen: number; expenseSen: number } | null>,
): ChartPeriod[] {
  return buckets.map((b, i) => ({
    range: b.range,
    label: b.label,
    salesSen: summaries[i]?.salesSen ?? 0,
    spendSen: summaries[i]?.expenseSen ?? 0,
    current: b.current,
  }));
}
