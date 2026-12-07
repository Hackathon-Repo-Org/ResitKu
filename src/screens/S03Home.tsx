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
import { useToast } from '../components/useToast';
import { Tile, Card } from '../components/Card';
import { Icon } from '../components/Icon';
import { useApp } from '../AppContext';
import { FirstRunTour } from '../components/FirstRunTour';
import { InstallCard } from '../components/InstallCard';

export function S03Home() {
  // Date captured once per mount (purity: no impure call during render).
  const [today] = useState(() => new Date().toLocaleDateString('en-GB'));
  const [counts, setCounts] = useState<{ receipts: number; sales: number } | null>(null);
  const [error, setError] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const { demo, session } = useApp();
  const { showToast, ToastEl } = useToast();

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
    // FQ-072(a): the reset result must be surfaced (msg.notSaved on failure) —
    // a swallowed error looked like a successful reset while data stayed.
    setConfirmingReset(false);
    setResetting(true);
    const r = await resetDemo();
    setResetting(false);
    showToast(t(r.ok ? 'msg.deleted' : 'msg.notSaved'));
    void load();
  }

  return (
    // Responsive: `.home-grid` puts the summary card and actions side by side
    // on desktop (spec §4.1); plain stack on mobile/tablet.
    <div className="home-grid">
      {ToastEl}
      {/* FEAT-032: first-run tour, once per user (demo users: every new demo) */}
      {session?.user?.id && <FirstRunTour userId={session.user.id} />}
      {/* Greeting card with today's date and counts (§8.7); summary panel on desktop */}
      <Card>
        <div className="hint">{today}</div>
        {counts === null && !error && <p className="hint">…</p>}
        {error && <ErrorState onRetry={() => void load()} />}
        {counts && counts.receipts + counts.sales > 0 && (
          <strong>{t('label.todayCount', { r: counts.receipts, s: counts.sales })}</strong>
        )}
        {counts && counts.receipts + counts.sales === 0 && (
          <span>{t('msg.nothingToday')}</span>
        )}
      </Card>

      <div className="stack">
      {/* Hero: the one main action (§8.7) */}
      <Link to="/receipt/new" style={{ textDecoration: 'none' }}>
        <Button variant="hero" className="hero primary">
          <Icon name="camera" size={28} />
          {t('btn.snapReceipt')}
        </Button>
      </Link>

      {/* 2×2 tile grid (§8.7); 3 columns from tablet */}
      <div className="tile-grid">
        <Tile to="/receipts" icon="search" label={t('btn.findReceipt')} />
        <Tile to="/sell" icon="cart" label={t('btn.sell')} />
        <Tile to="/records" icon="chart" label={t('btn.records')} />
        <Tile to="/privacy" icon="shield" label={t('btn.privacy')} />
      </div>

      <InstallCard />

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

      {/* LangSwitch moved to the sidebar (desktop) / header (mobile) — one toggle only */}
      </div>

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
