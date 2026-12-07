// FEAT-033 · chart label helpers (kept out of the component file for
// fast-refresh): MYT month names and period display labels via t().

import { t } from '../i18n';
import type { ChartPeriod } from './chartData';

export function monthName(num: number): string {
  const names = t('chart.monthNames').split(',');
  return names[(num - 1 + 12) % 12] ?? String(num);
}

export function periodLabel(p: ChartPeriod): string {
  // Weeks: the current week reads "Minggu ini"; earlier weeks show their
  // Monday as DD/MM. Months use the MYT month name.
  if (p.label.startsWith('W')) {
    if (p.current) return t('tab.thisWeek');
    const [, mm, dd] = p.range.start.split('-');
    return `${dd}/${mm}`;
  }
  return monthName(Number(p.label));
}
