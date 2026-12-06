// FEAT-023 / FQ-084 · S16 Account (§8.7): signed-in-as card, business name
// (BusinessNameField), BM/EN switch, Log out — moved from S13 (CL-022).
// FQ-100: the inline LangSwitch is mobile-only; on desktop the sidebar footer
// already carries the single toggle (one-toggle rule).

import { useNavigate } from 'react-router-dom';
import { signOut } from '../api/auth';
import { t } from '../i18n';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Icon } from '../components/Icon';
import { BusinessNameField } from '../components/BusinessNameField';
import { LangSwitch } from '../components/LangSwitch';
import { useIsDesktop } from '../components/useIsDesktop';
import { useApp } from '../AppContext';

export function S16Account() {
  const { session, demo } = useApp();
  const navigate = useNavigate();
  const isDesktop = useIsDesktop();

  const email = session?.user?.email ?? null;

  async function doLogout() {
    await signOut();
    // FEAT-031: after logout she lands on the welcome screen.
    navigate('/welcome', { replace: true });
  }

  return (
    <div className="stack">
      <Card>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <span className="tile-icon" style={{ width: 40, height: 40, background: 'var(--primary-soft)', color: 'var(--primary)' }}>
            <Icon name="user" size={22} />
          </span>
          <h1 className="screen-title" style={{ margin: 0 }}>{t('title.account')}</h1>
        </div>
        {demo ? (
          <p className="hint">{t('label.demoAccount')}</p>
        ) : (
          <p className="hint">{t('label.signedInAs', { email: email ?? '—' })}</p>
        )}
      </Card>

      <Card>
        <BusinessNameField />
      </Card>

      {!isDesktop && <LangSwitch />}

      <Button variant="danger" onClick={() => void doLogout()}>
        {t('btn.logout')}
      </Button>

      <Button variant="linklike" onClick={() => navigate('/')}>
        {t('btn.back')}
      </Button>
    </div>
  );
}
