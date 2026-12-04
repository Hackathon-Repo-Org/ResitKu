// TASK-019 · S07 Find receipts (FEAT-007, REQ-012, 025, 026) · FUNC-010.
// No query → latest 20. With query → supplier_norm ilike. "Belum lengkap" chip (ISS-009/TEST-055).
// Empty: no receipts at all → msg.noReceiptsYet; no match → msg.noMatch. Error → retry, no list.

import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { searchReceipts } from '../api/receipts';
import { formatDate } from '../lib/dates';
import { formatMoney, parseMoney } from '../lib/money';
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
  // FQ-090: category chips, total range and sort
  const [category, setCategory] = useState<'all' | 'bahan_mentah' | 'pembungkusan' | 'lain_lain' | 'none'>('all');
  const [minText, setMinText] = useState('');
  const [maxText, setMaxText] = useState('');
  const [sort, setSort] = useState<'newest' | 'totalHigh' | 'totalLow'>('newest');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState(false);
  const navigate = useNavigate();

  // FQ-090: parse the amount inputs (same money parsing as the app); invalid
  // text → err.money, no search. min > max → err.amountRange, no search.
  const minParsed = minText.trim() === '' ? undefined : parseMoney(minText);
  const maxParsed = maxText.trim() === '' ? undefined : parseMoney(maxText);
  // FQ-090: valid → number; invalid text → undefined (err.money shows; no search)
  const minSen = minParsed !== undefined && minParsed.ok ? minParsed.sen : undefined;
  const maxSen = maxParsed !== undefined && maxParsed.ok ? maxParsed.sen : undefined;
  const amountError =
    (minText.trim() !== '' && minSen === undefined) || (maxText.trim() !== '' && maxSen === undefined)
      ? t('err.money')
      : minSen !== undefined && maxSen !== undefined && minSen > maxSen
        ? t('err.amountRange')
        : null;

  const hasQuery = Boolean(
    text || date || incompleteOnly ||
    category !== 'all' || minText || maxText || sort !== 'newest',
  );

  // Any active filter counts as a query; the search runs on state change.
  useEffect(() => {
    let cancelled = false;
    if (amountError) return; // invalid filters → no search
    searchReceipts({
      text: text || undefined,
      date: date || undefined,
      incompleteOnly: incompleteOnly || undefined,
      category: category === 'all' ? undefined : category === 'none' ? null : category,
      minSen: minText.trim() === '' ? undefined : minSen,
      maxSen: maxText.trim() === '' ? undefined : maxSen,
      sort: sort === 'newest' ? undefined : sort,
      limit: hasQuery ? 50 : 20,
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
  }, [text, date, incompleteOnly, category, minText, maxText, sort, amountError, minSen, maxSen, hasQuery]);

  // FQ-090: retry after an error re-runs the same search (kept from the
  // original ErrorState contract).
  const load = useCallback(() => {
    setRows(null);
    setError(false);
    if (amountError) return; // invalid filters → no search
    void searchReceipts({
      text: text || undefined,
      date: date || undefined,
      incompleteOnly: incompleteOnly || undefined,
      category: category === 'all' ? undefined : category === 'none' ? null : category,
      minSen: minText.trim() === '' ? undefined : minSen,
      maxSen: maxText.trim() === '' ? undefined : maxSen,
      sort: sort === 'newest' ? undefined : sort,
      limit: hasQuery ? 50 : 20,
    }).then((r) => {
      if (r.ok) setRows(r.data);
      else setError(true);
    });
  }, [text, date, incompleteOnly, category, minText, maxText, sort, amountError, minSen, maxSen, hasQuery]);

  const noReceiptsAtAll = rows !== null && rows.length === 0 && !hasQuery && !error;

  // FQ-090: "no match" (a filter was active) vs "no receipts yet" (empty account)
  const noMatchShown = rows !== null && rows.length === 0 && hasQuery && !error;
  void noMatchShown;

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

      {/* FQ-090: category chips (one active at a time), total range and sort */}
      <div className="row" style={{ flexWrap: 'wrap' }}>
        {([['all', t('chip.allCategories')],
           ['bahan_mentah', t('cat.bahan_mentah')],
           ['pembungkusan', t('cat.pembungkusan')],
           ['lain_lain', t('cat.lain_lain')],
           ['none', t('label.noCategory')]] as const).map(([key, label]) => (
          <button
            key={key}
            className={`chip ${category === key ? 'active' : ''}`}
            onClick={() => setCategory(key as typeof category)}
            aria-pressed={category === key}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="row">
        <input
          inputMode="decimal"
          value={minText}
          onChange={(e) => setMinText(e.target.value)}
          placeholder={t('field.minAmount')}
          aria-label={t('field.minAmount')}
        />
        <input
          inputMode="decimal"
          value={maxText}
          onChange={(e) => setMaxText(e.target.value)}
          placeholder={t('field.maxAmount')}
          aria-label={t('field.maxAmount')}
        />
        <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label={t('field.sort')}>
          <option value="newest">{t('sort.newest')}</option>
          <option value="totalHigh">{t('sort.totalHigh')}</option>
          <option value="totalLow">{t('sort.totalLow')}</option>
        </select>
      </div>
      {amountError && <p className="error-text">{amountError}</p>}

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
