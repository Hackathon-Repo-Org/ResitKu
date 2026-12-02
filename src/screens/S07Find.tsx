// TASK-019 · S07 Find receipts (FEAT-007, REQ-012, 025, 026) · FUNC-010.
// No query → latest 20. With query → supplier_norm ilike. "Belum lengkap" chip (ISS-009/TEST-055).
// Empty: no receipts at all → msg.noReceiptsYet; no match → msg.noMatch. Error → retry, no list.

import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { searchReceipts } from '../api/receipts';
import { formatDate } from '../lib/dates';
import { formatMoney } from '../lib/money';
import { t } from '../i18n';
import { Button } from '../components/Button';
import { EmptyState, ErrorState } from '../components/states';
import { Tag } from '../components/Card';
import { Icon } from '../components/Icon';

type Row = {
  id: string;
  receipt_date: string;
  supplier_name: string | null;
  total_sen: number | null;
  thumbUrl: string | null;
};

export function S07Find() {
  const [text, setText] = useState('');
  const [date, setDate] = useState('');
  const [incompleteOnly, setIncompleteOnly] = useState(false);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState(false);
  const navigate = useNavigate();

  const load = useCallback(() => {
    setRows(null);
    setError(false);
    void searchReceipts({
      text: text || undefined,
      date: date || undefined,
      incompleteOnly: incompleteOnly || undefined,
      limit: text || date || incompleteOnly ? 50 : 20,
    }).then((r) => {
      if (r.ok) {
        setRows(r.data);
        setError(false);
      } else setError(true);
    });
  }, [text, date, incompleteOnly]);

  // External data fetch: results land in state from the async callback
  // (no synchronous setState inside the effect body).
  useEffect(() => {
    let cancelled = false;
    searchReceipts({
      text: text || undefined,
      date: date || undefined,
      incompleteOnly: incompleteOnly || undefined,
      limit: text || date || incompleteOnly ? 50 : 20,
    }).then((r) => {
      if (cancelled) return;
      if (r.ok) {
        setRows(r.data);
        setError(false);
      } else setError(true);
    });
    return () => {
      cancelled = true;
    };
  }, [text, date, incompleteOnly]);

  const noReceiptsAtAll = rows !== null && rows.length === 0 && !text && !date && !incompleteOnly && !error;

  return (
    <div className="stack">
      <h1 className="screen-title">{t('title.find')}</h1>

      <div style={{ position: 'relative' }}>
        <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-soft)', pointerEvents: 'none' }}>
          <Icon name="search" size={20} />
        </span>
        <input
          placeholder={t('placeholder.search')}
          value={text}
          onChange={(e) => setText(e.target.value)}
          style={{ paddingLeft: 44 }}
        />
      </div>
      <div className="row">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label={t('field.receiptDate')} />
        <button
          className={`chip ${incompleteOnly ? 'active' : ''}`}
          onClick={() => setIncompleteOnly((v) => !v)}
          aria-pressed={incompleteOnly}
        >
          {t('chip.incomplete')}
        </button>
      </div>

      {error && <ErrorState onRetry={() => void load()} />}

      {rows === null && !error && <p className="hint">…</p>}

      {rows !== null && (
        <div className="stack">
          {rows.length === 0 && !noReceiptsAtAll && <EmptyState message={t('msg.noMatch')} />}
          {noReceiptsAtAll && <EmptyState message={t('msg.noReceiptsYet')} />}
          {rows.map((r) => (
            <button key={r.id} className="list-item" onClick={() => navigate(`/receipt/${r.id}`)}>
              <span className="item-icon">
                {r.thumbUrl ? (
                  <img src={r.thumbUrl} alt="" style={{ width: 44, height: 44, borderRadius: 999, objectFit: 'cover' }} />
                ) : (
                  <Icon name="receipt" size={22} />
                )}
              </span>
              <div className="item-body">
                <div className="item-title">
                  {r.supplier_name ?? t('label.noSupplier')}
                </div>
                <div className="item-sub">{formatDate(r.receipt_date)}</div>
                {(r.supplier_name === null || r.total_sen === null) && (
                  <Tag>{t('label.incomplete')}</Tag>
                )}
              </div>
              <div className="item-amount">
                {r.total_sen === null ? t('label.noTotal') : formatMoney(r.total_sen)}
              </div>
            </button>
          ))}
        </div>
      )}

      <Button variant="linklike" onClick={() => navigate(-1)}>
        {t('btn.back')}
      </Button>
    </div>
  );
}
