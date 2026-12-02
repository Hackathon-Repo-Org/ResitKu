// TASK-024 · S11 Records (FEAT-012, REQ-007, 023–026) · FUNC-021, 027.
// TASK-039 · monthly tab (FEAT-013, REQ-037): calendar month MYT, same summary.
// Today / this week (Mon–Sun MYT). Honest totals: no-total count shown, no fake zeros,
// nothing shown if the load failed. "Jualan tolak perbelanjaan", never "profit".

import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getRecordsSummary, rangeFor } from '../api/records';
import { formatDate, formatWeekRange, monthRangeMYT } from '../lib/dates';
import { formatMoney } from '../lib/money';
import { t } from '../i18n';
import { Button } from '../components/Button';
import { EmptyState } from '../components/states';
import { ErrorState } from '../components/states';
import type { RecordsSummary } from '../api/records';

type Tab = 'today' | 'week' | 'month';

export function S11Records() {
  const [tab, setTab] = useState<Tab>('today');
  const [summary, setSummary] = useState<RecordsSummary | null>(null);
  const [error, setError] = useState(false);
  const navigate = useNavigate();

  // External data fetch: results land in state from the async callback
  // (no synchronous setState inside the effect body). The summary is keyed by
  // tab, so a stale summary is simply replaced by the fresh result.
  useEffect(() => {
    let cancelled = false;
    getRecordsSummary(rangeFor(tab)).then((r) => {
      if (cancelled) return;
      if (r.ok) {
        setSummary(r.data);
        setError(false);
      } else {
        setError(true);
        setSummary(null);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [tab]);

  const load = useCallback(() => {
    setSummary(null);
    setError(false);
    void getRecordsSummary(rangeFor(tab)).then((r) => {
      if (r.ok) setSummary(r.data);
      else setError(true);
    });
  }, [tab]);

  const range = rangeFor(tab);

  return (
    <div className="stack">
      <h1 className="screen-title">{t('title.records')}</h1>

      <div className="row">
        <button
          className={`chip ${tab === 'today' ? 'active' : ''}`}
          onClick={() => setTab('today')}
        >
          {t('tab.today')}
        </button>
        <button className={`chip ${tab === 'week' ? 'active' : ''}`} onClick={() => setTab('week')}>
          {t('tab.thisWeek')}
        </button>
        <button className={`chip ${tab === 'month' ? 'active' : ''}`} onClick={() => setTab('month')}>
          {t('tab.thisMonth')}
        </button>
      </div>
      {tab === 'week' && <p className="hint">{formatWeekRange(range)}</p>}
      {tab === 'month' && (
        <p className="hint">
          {formatDate(monthRangeMYT().start)} – {formatDate(monthRangeMYT().end)}
        </p>
      )}

      {error && <ErrorState onRetry={load} />}
      {summary === null && !error && <p className="hint">…</p>}

      {summary && (
        <>
          {summary.receiptCount === 0 && summary.salesSen === 0 && (
            <EmptyState message={t('msg.nothingRecorded')} />
          )}

          <div className="list-item">
            <div style={{ flex: 1 }}>{t('label.salesTotal')}</div>
            <div style={{ fontWeight: 700 }}>{formatMoney(summary.salesSen)}</div>
          </div>
          <div className="list-item">
            <div style={{ flex: 1 }}>{t('label.expenseTotal')}</div>
            <div style={{ fontWeight: 700 }}>{formatMoney(summary.expenseSen)}</div>
          </div>
          <div className="list-item">
            <div style={{ flex: 1 }}>{t('label.receiptCount')}</div>
            <div style={{ fontWeight: 700 }}>{summary.receiptCount}</div>
          </div>
          <div className="list-item">
            <div style={{ flex: 1 }}>{t('label.salesMinusExpenses')}</div>
            <div style={{ fontWeight: 700 }}>{formatMoney(summary.netSen)}</div>
          </div>

          {summary.noTotalCount > 0 && (
            <p className="hint">{t('msg.noTotalCount', { n: summary.noTotalCount })}</p>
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
