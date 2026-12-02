// TASK-016 · S03 Home (FEAT-003, REQ-026, 041, 045) · FUNC-022.
// Count line: created_at today MYT → "{r} resit · {s} jualan"; zero → msg.nothingToday.
// Error → could-not-load state with retry; never a fake 0.

import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getTodayCounts } from '../api/records';
import { resetDemo } from '../api/demo';
import { t } from '../i18n';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ErrorState } from '../components/states';
import { LangSwitch } from '../components/LangSwitch';
import { useApp } from '../AppShell';

export function S03Home() {
  const [counts, setCounts] = useState<{ receipts: number; sales: number } | null>(null);
  const [error, setError] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const { demo } = useApp();

  // External data fetch: results land in state from the async callback
  // (no synchronous setState inside the effect body).
  useEffect(() => {
    let cancelled = false;
    getTodayCounts().then((r) => {
      if (cancelled) return;
      if (r.ok) {
        setCounts(r.data);
        setError(false);
      } else setError(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const load = useCallback(() => {
    setCounts(null);
    setError(false);
    void getTodayCounts().then((r) => {
      if (r.ok) setCounts(r.data);
      else setError(true);
    });
  }, []);

  async function doReset() {
    setConfirmingReset(false);
    setResetting(true);
    await resetDemo();
    setResetting(false);
    void load();
  }

  return (
    <div className="stack">
      <Link to="/receipt/new" style={{ textDecoration: 'none' }}>
        <Button variant="hero" className="hero">
          📷 {t('btn.snapReceipt')}
        </Button>
      </Link>

      {counts === null && !error && <p className="hint">…</p>}
      {error && <ErrorState onRetry={() => void load()} />}
      {counts && counts.receipts + counts.sales > 0 && (
        <p style={{ textAlign: 'center', fontWeight: 600 }}>
          {t('label.todayCount', { r: counts.receipts, s: counts.sales })}
        </p>
      )}
      {counts && counts.receipts + counts.sales === 0 && (
        <p style={{ textAlign: 'center' }}>{t('msg.nothingToday')}</p>
      )}

      <div className="row">
        <Link to="/receipts" style={{ textDecoration: 'none', flex: 1 }}>
          <Button>{t('btn.findReceipt')}</Button>
        </Link>
        <Link to="/sell" style={{ textDecoration: 'none', flex: 1 }}>
          <Button>{t('btn.sell')}</Button>
        </Link>
      </div>
      <div className="row">
        <Link to="/records" style={{ textDecoration: 'none', flex: 1 }}>
          <Button>{t('btn.records')}</Button>
        </Link>
        <Link to="/privacy" style={{ textDecoration: 'none', flex: 1 }}>
          <Button>{t('btn.privacy')}</Button>
        </Link>
      </div>

      {demo && (
        <>
          <Button variant="danger" onClick={() => setConfirmingReset(true)} busy={resetting}>
            {t('btn.resetDemo')}
          </Button>
          <p className="hint" style={{ textAlign: 'center' }}>
            {t('hint.sampleReceipt').split('{link}')[0]}
            <a href="/demo/sample-receipt.jpg" download="sample-receipt.jpg">
              {t('label.sampleReceipt')}
            </a>
          </p>
        </>
      )}

      <LangSwitch />

      {confirmingReset && (
        <ConfirmDialog
          message={`${t('btn.resetDemo')}?`}
          onConfirm={() => void doReset()}
          onCancel={() => setConfirmingReset(false)}
        />
      )}
    </div>
  );
}
