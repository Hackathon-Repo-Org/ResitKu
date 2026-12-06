// FEAT-031 / TASK-058 · S20 Welcome (/welcome) — the first screen a logged-out
// visitor sees: what ResitKu is, who it is for, how it helps, optional AI,
// privacy, and three actions (sign up / log in / demo).
// Auth-style screen (no sidebar, no session needed). Plain text only — no
// unbacked claims, no "untung"/"profit".

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { startDemo } from '../api/demo';
import { t } from '../i18n';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Icon, type IconName } from '../components/Icon';
import { LangSwitch } from '../components/LangSwitch';

const HELP_CARDS: Array<{ icon: IconName; text: string }> = [
  { icon: 'camera', text: t('welcome.cardReceipt') },
  { icon: 'cart', text: t('welcome.cardSale') },
  { icon: 'chart', text: t('welcome.cardRecords') },
  { icon: 'receipt', text: t('welcome.cardExport') },
];

export function S20Welcome() {
  const navigate = useNavigate();
  const [demoBusy, setDemoBusy] = useState(false);
  const [demoError, setDemoError] = useState(false);

  async function tryDemo() {
    setDemoBusy(true);
    setDemoError(false);
    const r = await startDemo();
    setDemoBusy(false);
    if (!r.ok) setDemoError(true);
    // success: the auth listener reroutes to Home automatically.
  }

  return (
    <div className="stack">
      {/* Headline block */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '16px 0 8px' }}>
        <span
          style={{
            width: 72,
            height: 72,
            borderRadius: 999,
            background: 'var(--primary)',
            color: '#fff',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="receipt" size={34} />
        </span>
        <h1 className="screen-title" style={{ margin: 0, textAlign: 'center' }}>
          {t('welcome.headline')}
        </h1>
        <p className="hint" style={{ margin: 0, textAlign: 'center' }}>
          {t('welcome.tagline')}
        </p>
      </div>

      {/* Who it is for */}
      <Card title={t('welcome.whoTitle')}>
        <p style={{ margin: 0 }}>{t('welcome.whoBody')}</p>
      </Card>

      {/* How it helps — 2×2 icon cards */}
      <Card title={t('welcome.whyTitle')}>
        <div className="welcome-cards">
          {HELP_CARDS.map((c) => (
            <div
              key={c.icon}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 8,
                padding: '12px 8px',
                textAlign: 'center',
              }}
            >
              <span className="tile-icon">
                <Icon name={c.icon} />
              </span>
              <span style={{ fontSize: '0.9rem' }}>{c.text}</span>
            </div>
          ))}
        </div>
      </Card>

      {/* Optional AI */}
      <Card title={t('welcome.aiTitle')}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <span className="tile-icon" style={{ background: 'var(--primary-soft)', color: 'var(--primary)', flex: 'none' }}>
            <Icon name="info" />
          </span>
          <p style={{ margin: 0 }}>{t('welcome.aiBody')}</p>
        </div>
      </Card>

      {/* Privacy line */}
      <div className="callout">
        <Icon name="shield" size={18} />
        {t('welcome.privacyLine')}
      </div>

      {demoError && <p className="error-text">{t('msg.couldNotLoad')}</p>}

      {/* Actions */}
      <Button variant="primary" onClick={() => navigate('/signup')}>
        {t('btn.welcomeSignup')}
      </Button>
      <Button variant="outline" onClick={() => navigate('/login')}>
        {t('btn.welcomeLogin')}
      </Button>
      <Button variant="linklike" onClick={() => void tryDemo()} busy={demoBusy}>
        {t('btn.tryDemo')}
      </Button>

      <LangSwitch />
    </div>
  );
}
