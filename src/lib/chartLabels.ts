// FEAT-033 · chart label helpers (kept out of the component file for
// fast-refresh): MYT month names and period display labels via t().

import { t } from '../i18n';
import type { ChartPeriod } from './chartData';

export function monthName(num: number): string {
  const names = t('chart.monthNames').split(',');
  return names[(num - 1 + 12) % 12] ?? String(num);
}

export function periodLabel(p: ChartPeriod): string {
  // weeks use W1..W4 (W-last = current); months use the MYT month name
  if (p.label.startsWith('W')) {
    return t('tab.thisWeek') + ' ' + p.label.replace('W', '#');
  }
  return monthName(Number(p.label));
}
