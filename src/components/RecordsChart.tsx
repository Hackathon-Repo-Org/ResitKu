// FEAT-033 / TASK-060 · inline-SVG bar chart for S11 Records (no chart
// library). Two bars per period (sales = primary green, spending = accent
// orange), the current period highlighted, a legend, a visually hidden table
// with the same numbers, and role="img" + aria-label on the SVG.
// Loading: skeleton; error: the caller hides the chart only (totals remain);
// all-zero periods: the caller shows msg.nothingRecorded instead.

import { t } from '../i18n';
import { formatMoney } from '../lib/money';
import type { ChartPeriod } from '../lib/chartData';
import { periodLabel } from '../lib/chartLabels';

const SALES = 'var(--primary)';
const SPEND = 'var(--accent)';
const W = 480;
const H = 220;
const PAD_L = 8;
const PAD_B = 28;
const PAD_T = 10;

export function RecordsChart({ periods }: { periods: ChartPeriod[] }) {
  const n = Math.max(periods.length, 1);
  const slot = (W - PAD_L * 2) / n;
  const barW = Math.min(slot * 0.28, 26);
  const max = Math.max(...periods.map((p) => Math.max(p.salesSen, p.spendSen)), 1);
  const plotH = H - PAD_B - PAD_T;


  const ariaPeriods = periods
    .map((p) => t('chart.ariaPeriod', { label: periodLabel(p), sales: formatMoney(p.salesSen), spend: formatMoney(p.spendSen) }))
    .join('; ');
  const aria = t('chart.aria', { periods: ariaPeriods });

  return (
    <div>
      <h2 style={{ fontSize: '1rem', margin: '14px 0 4px' }}>{t('chart.title')}</h2>
      {/* Legend */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 6, fontSize: '0.85rem' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <span style={{ width: 12, height: 12, borderRadius: 3, background: SALES, flex: 'none' }} />
          {t('chart.legendSales')}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <span style={{ width: 12, height: 12, borderRadius: 3, background: SPEND, flex: 'none' }} />
          {t('chart.legendSpend')}
        </span>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        role="img"
        aria-label={aria}
        // Wide screens: cap the height so the chart doesn't grow to a full screen.
        style={{ display: 'block', maxHeight: 300, maxWidth: 720 }}
      >
        {/* zero baseline */}
        <line x1={PAD_L} y1={PAD_T + plotH} x2={W - PAD_L} y2={PAD_T + plotH} stroke="var(--border)" strokeWidth={1} />
        {periods.map((p, i) => {
          const cx = PAD_L + slot * i + slot / 2;
          const salesH = Math.max((p.salesSen / max) * plotH, p.salesSen > 0 ? 2 : 0);
          const spendH = Math.max((p.spendSen / max) * plotH, p.spendSen > 0 ? 2 : 0);
          return (
            <g key={p.label}>
              {/* sales bar (left) */}
              <rect
                x={cx - barW - 2}
                y={PAD_T + plotH - salesH}
                width={barW}
                height={salesH}
                rx={3}
                fill={SALES}
                opacity={p.current ? 1 : 0.55}
              />
              {/* spending bar (right) */}
              <rect
                x={cx + 2}
                y={PAD_T + plotH - spendH}
                width={barW}
                height={spendH}
                rx={3}
                fill={SPEND}
                opacity={p.current ? 1 : 0.55}
              />
              {/* axis label */}
              <text
                x={cx}
                y={H - 8}
                textAnchor="middle"
                fontSize={12}
                fill={p.current ? 'var(--text)' : 'var(--text-soft)'}
                fontWeight={p.current ? 700 : 400}
              >
                {periodLabel(p)}
              </text>
              {/* current-period underline */}
              {p.current && (
                <line
                  x1={cx - slot / 2 + 4}
                  y1={H - PAD_B + 4}
                  x2={cx + slot / 2 - 4}
                  y2={H - PAD_B + 4}
                  stroke="var(--primary)"
                  strokeWidth={2}
                />
              )}
            </g>
          );
        })}
      </svg>
      {/* Visually hidden table with the same numbers (a11y) */}
      <table style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }}>
        <caption>{t('chart.title')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('label.month')}</th>
            <th scope="col">{t('chart.legendSales')}</th>
            <th scope="col">{t('chart.legendSpend')}</th>
          </tr>
        </thead>
        <tbody>
          {periods.map((p) => (
            <tr key={p.label}>
              <th scope="row">{periodLabel(p)}{p.current ? ` (${t('chart.current')})` : ''}</th>
              <td>{formatMoney(p.salesSen)}</td>
              <td>{formatMoney(p.spendSen)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Loading skeleton with the chart's proportions. */
export function ChartSkeleton() {
  return (
    <div aria-hidden="true" style={{ padding: '14px 0' }}>
      <div style={{ height: 14, width: 160, borderRadius: 7, background: 'var(--bg-soft, #f0eee9)', marginBottom: 10 }} />
      <div style={{ height: 200, borderRadius: 10, background: 'var(--bg-soft, #f0eee9)' }} />
    </div>
  );
}
