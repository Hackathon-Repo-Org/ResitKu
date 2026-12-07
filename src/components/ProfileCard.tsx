/*
 * From Uiverse.io by WattoRex - https://uiverse.io/WattoRex/odd-fish-37
 * MIT License, Copyright (c) WattoRex (Valentin Manier)
 *
 * Adapted for ResitKu (S16 Account): the profile card shows the business name,
 * the login email, demo/active status and all-time counts of receipts, sales
 * and desserts. Class names are prefixed rk-prof- to stay clear of app styles.
 * The button jumps to the business-name field.
 */
import { useEffect, useState } from 'react';
import { getAccountCounts } from '../api/records';
import { t } from '../i18n';

function initials(name: string | null, email: string | null): string {
  const src = (name ?? '').trim() || (email ?? '').split('@')[0] || 'Resit Ku';
  const words = src.split(/[\s._-]+/).filter(Boolean);
  const two = words.length > 1 ? words[0][0] + words[1][0] : src.slice(0, 2);
  return two.toUpperCase();
}

export function ProfileCard({
  businessName,
  email,
  demo,
  onEdit,
}: {
  businessName: string | null;
  email: string | null;
  demo: boolean;
  onEdit: () => void;
}) {
  const [counts, setCounts] = useState<{ receipts: number; sales: number; desserts: number } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getAccountCounts().then((r) => {
      if (cancelled) return;
      if (r.ok) setCounts(r.data);
      else setFailed(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const mono = initials(businessName, email);
  const name = businessName ?? t('profile.noName');
  // Honest numbers: "…" while loading, "—" if the load failed (never a fake 0).
  const stat = (n: number | undefined) => (failed ? '—' : n === undefined ? '…' : String(n));

  return (
    <div className="rk-prof-card" data-testid="profile-card">
      <div className="rk-prof-photo">
        <div className="rk-prof-photo-num" aria-hidden="true">{mono}</div>
        <div className="rk-prof-avatar" aria-hidden="true">{mono}</div>
        <div className={`rk-prof-status ${demo ? 'rk-prof-status--demo' : ''}`}>
          ● {demo ? t('profile.statusDemo') : t('profile.statusActive')}
        </div>
      </div>

      <div className="rk-prof-body">
        <div className="rk-prof-handle">{demo ? t('profile.handleDemo') : email ?? '—'}</div>
        <div className="rk-prof-name">{name}</div>
        <div className="rk-prof-bio">{demo ? t('label.demoAccount') : t('profile.bio')}</div>
      </div>

      <div className="rk-prof-stats">
        <div className="rk-prof-stat">
          <span className="rk-prof-sv">{stat(counts?.receipts)}</span>
          <span className="rk-prof-sl">{t('profile.statReceipts')}</span>
        </div>
        <div className="rk-prof-stat">
          <span className="rk-prof-sv">{stat(counts?.sales)}</span>
          <span className="rk-prof-sl">{t('profile.statSales')}</span>
        </div>
        <div className="rk-prof-stat">
          <span className="rk-prof-sv">{stat(counts?.desserts)}</span>
          <span className="rk-prof-sl">{t('profile.statDesserts')}</span>
        </div>
      </div>

      <button type="button" className="rk-prof-btn" onClick={onEdit}>
        + {t('profile.edit')}
      </button>
    </div>
  );
}
