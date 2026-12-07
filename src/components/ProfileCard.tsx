/*
 * S16 Account · profile card.
 * Started from: From Uiverse.io by WattoRex - https://uiverse.io/WattoRex/odd-fish-37
 * MIT License, Copyright (c) WattoRex (Valentin Manier)
 * Redesigned for ResitKu (user request): green cover with the kuih-lapis
 * stripe from the welcome page, round initials avatar, name + status tag,
 * three stat tiles (receipts / sales / desserts) and an edit button that
 * jumps to the business-name field.
 */
import { useEffect, useState } from 'react';
import { getAccountCounts } from '../api/records';
import { t } from '../i18n';
import { Icon, type IconName } from './Icon';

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

  // Honest numbers: "…" while loading, "—" if the load failed (never a fake 0).
  const stat = (n: number | undefined) => (failed ? '—' : n === undefined ? '…' : String(n));
  const stats: Array<{ icon: IconName; value: string; label: string }> = [
    { icon: 'receipt', value: stat(counts?.receipts), label: t('profile.statReceipts') },
    { icon: 'cart', value: stat(counts?.sales), label: t('profile.statSales') },
    { icon: 'store', value: stat(counts?.desserts), label: t('profile.statDesserts') },
  ];

  return (
    <section className="rk-prof" data-testid="profile-card">
      <div className="rk-prof__cover" aria-hidden="true" />
      <div className="rk-prof__main">
        <div className="rk-prof__avatar" aria-hidden="true">
          {initials(businessName, email)}
        </div>
        <div className="rk-prof__who">
          <div className="rk-prof__name-row">
            <h2 className="rk-prof__name">{businessName ?? t('profile.noName')}</h2>
            <span className={`rk-prof__tag ${demo ? 'rk-prof__tag--demo' : ''}`}>
              {demo ? t('profile.statusDemo') : t('profile.statusActive')}
            </span>
          </div>
          <p className="rk-prof__handle">{demo ? t('label.demoAccount') : email ?? '—'}</p>
        </div>
        <button type="button" className="rk-prof__edit" onClick={onEdit}>
          <Icon name="edit" size={16} />
          {t('profile.edit')}
        </button>
      </div>

      <div className="rk-prof__stats">
        {stats.map((s) => (
          <div key={s.label} className="rk-prof__stat">
            <span className="rk-prof__stat-icon" aria-hidden="true">
              <Icon name={s.icon} size={18} />
            </span>
            <span className="rk-prof__stat-value">{s.value}</span>
            <span className="rk-prof__stat-label">{s.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
