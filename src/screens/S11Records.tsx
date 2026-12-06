// TASK-024 · S11 Records (FEAT-012, REQ-007, 023–026) · FUNC-021, 027.
// TASK-039 · monthly tab (FEAT-013, REQ-037): calendar month MYT, same summary.
// Today / this week (Mon–Sun MYT). Honest totals: no-total count shown, no fake zeros,
// nothing shown if the load failed. "Jualan tolak perbelanjaan", never "profit".

import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getRecordsSummary, rangeFor } from '../api/records';
import { recordsToCsv, csvFileName } from '../lib/csv';
import { formatDate, formatWeekRange } from '../lib/dates';
import { formatMoney } from '../lib/money';
import { t } from '../i18n';
import { Button } from '../components/Button';
import { EmptyState, ErrorState } from '../components/states';
import { StatCard } from '../components/Card';
import { Icon } from '../components/Icon';
import { useToast } from '../components/useToast';
import { getBusinessName } from '../api/resit';
import { yearsWithRecords, getYearSummary, yearToCsv, yearCsvFileName, type YearSummary } from '../lib/yearSummary';
import { monthName } from '../lib/chartLabels';

import { RecordsChart, ChartSkeleton } from '../components/RecordsChart';
import { chartBuckets, chartPeriodsFromSummaries, type ChartPeriod } from '../lib/chartData';
import { renderWeekSummaryPng, shareOrDownloadWeekSummary } from '../lib/weekSummary';
import type { RecordsSummary } from '../api/records';

type Tab = 'today' | 'week' | 'month' | 'year';

export function S11Records() {
  const [tab, setTab] = useState<Tab>('today');
  const [summary, setSummary] = useState<RecordsSummary | null>(null);
  const [error, setError] = useState(false);
  // FEAT-033: chart periods for the loaded view (week/month tabs)
  const [chart, setChart] = useState<ChartPeriod[] | null>(null);
  const [chartError, setChartError] = useState(false);
  const [shareBusy, setShareBusy] = useState(false);
  const [businessName, setBusinessName] = useState<string | null>(null);
  // FEAT-035: year summary state
  const [years, setYears] = useState<number[] | null>(null);
  // purity: the MYT year is captured once per mount (no impure call during render)
  const [year, setYear] = useState<number>(() => new Date().getFullYear());
  const [yearSummary, setYearSummary] = useState<YearSummary | null>(null);
  const [yearError, setYearError] = useState(false);
  const { showToast } = useToast();
  const navigate = useNavigate();

  // FQ-077: the tab buttons clear the summary via pickTab() (no setState
  // inside an effect); the effect only FETCHES. FQ-088: changing tab resets
  // the offset to 0 (back to the current period).
  const [offset, setOffset] = useState(0);
  const pickTab = (t: Tab) => {
    setSummary(null); // FQ-068: clear the previous tab's totals immediately
    setOffset(0); // FQ-088: back to the current period
    setTab(t);
  };
  // FQ-088: changing the offset clears the old totals first (no setState
  // inside an effect — same FQ-068/077 pattern).
  const shift = (delta: number) => {
    setSummary(null);
    setOffset((o) => o + delta);
  };
  // FEAT-034: business name for the shared week summary (async load).
  useEffect(() => {
    let cancelled2 = false;
    getBusinessName().then((r) => {
      if (!cancelled2 && r.ok) setBusinessName(r.data);
    });
    return () => {
      cancelled2 = true;
    };
  }, []);

  // FEAT-035: year list (for the picker), loaded once.
  useEffect(() => {
    let cancelled3 = false;
    yearsWithRecords().then((r) => {
      if (cancelled3) return;
      if (r.ok) setYears(r.data);
    });
    return () => {
      cancelled3 = true;
    };
  }, []);

  // FEAT-035: year summary for the picked year (async, chart-pattern).
  useEffect(() => {
    let cancelled4 = false;
    if (tab !== 'year') {
      Promise.resolve().then(() => {
        if (!cancelled4) {
          setYearSummary(null);
          setYearError(false);
        }
      });
      return () => {
        cancelled4 = true;
      };
    }
    setYearSummary(null);
    setYearError(false);
    getYearSummary(year).then((r) => {
      if (cancelled4) return;
      if (r.ok) {
        setYearSummary(r.data);
        setYearError(false);
      } else {
        setYearError(true);
        setYearSummary(null);
      }
    });
    return () => {
      cancelled4 = true;
    };
  }, [tab, year]);


  // External data fetch: results land in state from the async callback
  // (no synchronous setState inside the effect body).
  useEffect(() => {
    let cancelled = false;
    // FEAT-035: the year tab fetches via getYearSummary instead; the period
    // summary (and chart) run only on the today/week/month tabs.
    if (tab !== 'year') {
      getRecordsSummary(rangeFor(tab, offset)).then((r) => {
        if (cancelled) return;
        if (r.ok) {
          setSummary(r.data);
          setError(false);
        } else {
          setError(true);
          setSummary(null);
        }
      });
    }

    // FEAT-033: chart data — 4 buckets (week tab) or 6 (month tab); none on
    // the today or year tabs. One summary per bucket reuses getRecordsSummary
    // (FQ-068 paging inside each). A chart failure hides only the chart (the
    // totals still show); the summary fetch above is untouched.
    if (tab === 'today' || tab === 'year') {
      Promise.resolve().then(() => {
        if (cancelled) return;
        setChart(null);
        setChartError(false);
      });
    } else {
      const buckets = chartBuckets(tab, tab === 'week' ? 4 : 6);
      Promise.all(
        buckets.map((b) => getRecordsSummary(b.range).then((r) => (r.ok ? r.data : null))),
      ).then((summaries) => {
        if (cancelled) return;
        if (summaries.some((x) => x === null)) {
          setChartError(true);
          setChart(null);
        } else {
          setChart(chartPeriodsFromSummaries(buckets, summaries));
          setChartError(false);
        }
      });
    }
    return () => {
      cancelled = true;
    };
  }, [tab, offset]);

  // FQ-089: CSV export (month tab only). Downloads the month shown (including
  // past months via FQ-088) as resitku-YYYY-MM.csv with a temporary link.
  const exportCsv = useCallback(() => {
    if (!summary) return;
    const blob = new Blob([recordsToCsv(summary)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = csvFileName(rangeFor(tab === 'year' ? 'month' : tab, offset));
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }, [summary, tab, offset]);

  const range = rangeFor(tab === 'year' ? 'month' : tab, offset);

  // FEAT-034: share the loaded week summary as a PNG (WhatsApp-friendly).
  // Enabled only after the week has loaded; errors show msg.notSaved.
  const shareWeek = useCallback(async () => {
    if (!summary) return;
    setShareBusy(true);
    try {
      const blob = await renderWeekSummaryPng({ businessName, range, summary });
      await shareOrDownloadWeekSummary(blob, range); // cancelled is not an error
    } catch {
      showToast(t('msg.notSaved'), true);
    } finally {
      setShareBusy(false);
    }
  }, [summary, businessName, range, showToast]);

  // FEAT-035: year CSV export (resitku-YYYY.csv) via the same temp-link pattern.
  const exportYearCsv = useCallback(() => {
    if (!yearSummary) return;
    const blob = new Blob([yearToCsv(yearSummary)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = yearCsvFileName(yearSummary.year);
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }, [yearSummary]);

  const load = useCallback(() => {
    setSummary(null);
    setError(false);
    void getRecordsSummary(rangeFor(tab === 'year' ? 'month' : tab, offset)).then((r) => {
      if (r.ok) setSummary(r.data);
      else setError(true);
    });
  }, [tab, offset]);

  return (
    <div className="stack">
      <h1 className="screen-title">{t('title.records')}</h1>

      <div className="segmented">
        <button
          className={tab === 'today' ? 'active' : ''}
          onClick={() => pickTab('today')}
        >
          {t('tab.today')}
        </button>
        <button className={tab === 'week' ? 'active' : ''} onClick={() => pickTab('week')}>
          {t('tab.thisWeek')}
        </button>
        <button className={tab === 'month' ? 'active' : ''} onClick={() => pickTab('month')}>
          {t('tab.thisMonth')}
        </button>
        <button className={tab === 'year' ? 'active' : ''} onClick={() => pickTab('year')}>
          {t('tab.year')}
        </button>
      </div>
      {/* FQ-088: ◀ / ▶ around the period label; ▶ disabled at offset 0.
          The label is always shown: day → date, week → Mon–Sun, month → first–last. */}
      <div className="row" style={{ alignItems: 'center', justifyContent: 'center' }}>
        <Button
          onClick={() => shift(-1)}
          aria-label={t('btn.prevPeriod')}
          disabled={false}
          style={{ width: 44, height: 44, padding: 0, justifyContent: 'center' }}
        >
          <Icon name="back" size={18} />
        </Button>
        <span className="hint" style={{ flex: 1, textAlign: 'center' }}>
          {tab === 'today' && formatDate(range.start)}
          {tab === 'week' && formatWeekRange(range)}
          {tab === 'month' && `${formatDate(range.start)} – ${formatDate(range.end)}`}
        </span>
        <Button
          onClick={() => shift(1)}
          aria-label={t('btn.nextPeriod')}
          disabled={offset === 0}
          style={{ width: 44, height: 44, padding: 0, justifyContent: 'center' }}
        >
          {/* FQ-088 rework: the back icon mirrored so ▶ points right */}
          <span style={{ display: 'inline-flex', transform: 'scaleX(-1)' }}>
            <Icon name="back" size={18} />
          </span>
        </Button>
      </div>



      {/* FQ-089: export only on the month tab, only after a successful load,
          disabled when the period has no records. */}
      {/* FEAT-034: week-summary share — only on the week tab, only after a
          successful load (enabled after the week has loaded). */}
      {tab === 'week' && (
        <Button onClick={() => void shareWeek()} disabled={!summary || error} busy={shareBusy}>
          {t('btn.shareWeek')}
        </Button>
      )}

      {tab === 'month' && summary && !error && (
        <Button onClick={exportCsv} disabled={summary.items.length === 0}>
          {t('btn.exportCsv')}
        </Button>
      )}

      {/* FEAT-035: year summary — picker, totals, month table, categories,
          CSV export, disclaimer. Totals stay hidden on error (no fake zeros). */}
      {tab === 'year' && (
        <div className="stack">
          <div className="row" style={{ alignItems: 'center' }}>
            <label htmlFor="year-pick" className="hint" style={{ margin: 0, fontWeight: 600 }}>{t('label.yearPick')}</label>
            <select
              id="year-pick"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              style={{ flex: 1 }}
            >
              {(years ?? [year]).map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>

          {yearError && <p className="hint">{t('msg.couldNotLoad')}</p>}
          {yearSummary === null && !yearError && <p className="hint">…</p>}
          {yearSummary && (
            <>
              <div className="stat-row">
                <StatCard label={t('label.yearTotalSales')} value={formatMoney(yearSummary.totalSalesSen)} variant="positive" />
                <StatCard label={t('label.yearTotalSpend')} value={formatMoney(yearSummary.totalSpendSen)} variant="cost" />
                <StatCard label={t('label.yearNet')} value={formatMoney(yearSummary.netSen)} full />
              </div>
              <div className="callout">
                <Icon name="info" size={18} />
                {t('msg.yearDisclaimer')}
              </div>
              <Button onClick={exportYearCsv} disabled={yearSummary.receiptCount === 0 && yearSummary.saleCount === 0}>
                {t('btn.exportYearCsv')}
              </Button>
              <h2 style={{ fontSize: '1rem', margin: '14px 0 4px' }}>{t('label.month')}</h2>
              <div className="stack">
                {yearSummary.months.map((m) => (
                  <div key={m.month} className="list-item">
                    <div style={{ flex: 1 }}>{monthName(m.month)}</div>
                    <div className="hint">{t('label.yearMonthSales')} {formatMoney(m.salesSen)} · {t('label.yearMonthSpend')} {formatMoney(m.spendSen)}</div>
                  </div>
                ))}
              </div>
              {yearSummary.categories.length > 0 && (
                <div>
                  <h2 style={{ fontSize: '1rem', margin: '14px 0 4px' }}>{t('label.spendingByCategory')}</h2>
                  <div className="stack">
                    {yearSummary.categories.map((c) => (
                      <div key={c.category ?? 'none'} className="list-item">
                        <div style={{ flex: 1 }}>{c.category ? t(`cat.${c.category}`) : t('label.noCategory')}</div>
                        <div>{formatMoney(c.totalSen)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {error && <ErrorState onRetry={load} />}
      {/* FQ-086: best sellers — hidden on error (REQ-026) or with no item sales;
          a daily-total sale in the period shows the hint. */}
      {summary && !error && summary.topSellers.length > 0 && (
        <div>
          <h2 style={{ fontSize: '1rem', margin: '14px 0 4px' }}>{t('label.topSellers')}</h2>
          <div className="stack">
            {summary.topSellers.map((ts) => (
              <div key={ts.name} className="list-item">
                <div style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {ts.name}
                </div>
                <div style={{ textAlign: 'right' }}>
                  {t('label.soldQty', { n: ts.qty })}
                  <div>{formatMoney(ts.totalSen)}</div>
                </div>
              </div>
            ))}
          </div>
          {summary.items.some((it) => it.type === 'sale' && it.row.kind === 'daily_total') && (
            <p className="hint">{t('hint.dailyTotalNotInTopSellers')}</p>
          )}
        </div>
      )}
      {/* FQ-087: spending by category — hidden when nothing has a total. */}
      {summary && !error && summary.byCategory.length > 0 && (
        <div>
          <h2 style={{ fontSize: '1rem', margin: '14px 0 4px' }}>{t('label.spendingByCategory')}</h2>
          <div className="stack">
            {summary.byCategory.map((c) => (
              <div key={c.category ?? 'none'} className="list-item">
                <div style={{ flex: 1 }}>
                  {c.category ? t(`cat.${c.category}`) : t('label.noCategory')}
                </div>
                <div>{formatMoney(c.totalSen)}</div>
              </div>
            ))}
          </div>
        </div>
      )}
      {summary === null && !error && <p className="hint">…</p>}

      {summary && (
        <>
          {summary.receiptCount === 0 && summary.salesSen === 0 && (
            <EmptyState message={t('msg.nothingRecorded')} />
          )}

          <div className="stat-row">
            <StatCard label={t('label.salesTotal')} value={formatMoney(summary.salesSen)} variant="positive" />
            <StatCard label={t('label.expenseTotal')} value={formatMoney(summary.expenseSen)} variant="cost" />
            <StatCard label={t('label.receiptCount')} value={String(summary.receiptCount)} />
            <StatCard label={t('label.salesMinusExpenses')} value={formatMoney(summary.netSen)} full />
          </div>

          {/* FEAT-033: chart (week/month tabs). Error hides only the chart;
              all-zero shows the empty message instead of empty bars. */}
          {(tab === 'week' || tab === 'month') && !error && (
            chart === null && !chartError ? (
              <ChartSkeleton />
            ) : chartError ? (
              <p className='hint'>{t('msg.couldNotLoad')}</p>
            ) : chart && chart.every((p) => p.salesSen === 0 && p.spendSen === 0) ? (
              <p className='hint' style={{ padding: '14px 0' }}>{t('msg.nothingRecorded')}</p>
            ) : (
              chart && <RecordsChart periods={chart} />
            )
          )}

          {summary.noTotalCount > 0 && (
            <div className="callout">
              <Icon name="alert" size={18} />
              {t('msg.noTotalCount', { n: summary.noTotalCount })}
            </div>
          )}

          <h2 style={{ fontSize: '1rem', margin: '14px 0 4px' }}>{t('title.records')}</h2>
          <div className="stack">
            {summary.items.map((item) =>
              item.type === 'receipt' ? (
                <button
                  key={item.row.id}
                  className="list-item"
                  onClick={() => navigate(`/receipt/${item.row.id}`)}
                >
                  <div style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.row.supplier_name ?? t('label.noSupplier')}
                  </div>
                  <div>
                    {item.row.total_sen === null ? t('label.noTotal') : formatMoney(item.row.total_sen)}
                  </div>
                </button>
              ) : (
                <button
                  key={item.row.id}
                  className="list-item"
                  onClick={() => navigate(`/sales/${item.row.id}`)}
                >
                  <div style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.row.item_name ?? t('label.dailyTotal')}
                    <span className="hint" style={{ marginLeft: 8 }}>
                      {formatDate(item.row.sale_date)}
                    </span>
                  </div>
                  <div>{formatMoney(item.row.total_sen)}</div>
                </button>
              ),
            )}
          </div>
        </>
      )}

      <Button variant="linklike" onClick={() => navigate('/')}>
        {t('btn.back')}
      </Button>
    </div>
  );
}
