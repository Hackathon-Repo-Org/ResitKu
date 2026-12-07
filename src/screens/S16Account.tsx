// FEAT-023 / FQ-084 · S16 Account (§8.7): signed-in-as card, business name
// (BusinessNameField), BM/EN switch, Log out — moved from S13 (CL-022).
// FQ-100: the inline LangSwitch is mobile-only; on desktop the sidebar footer
// already carries the single toggle (one-toggle rule).

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getBusinessName } from '../api/resit';
import { signOut } from '../api/auth';
import { t } from '../i18n';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ProfileCard } from '../components/ProfileCard';
import { BusinessNameField } from '../components/BusinessNameField';
import { LangSwitch } from '../components/LangSwitch';
import { useIsDesktop } from '../components/useIsDesktop';
import { useApp } from '../AppContext';

export function S16Account() {
  const { session, demo } = useApp();
  const navigate = useNavigate();
  const isDesktop = useIsDesktop();

  const email = session?.user?.email ?? null;
  // Profile card: shows the saved business name; updated when it is saved below.
  const [businessName, setBusinessName] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    getBusinessName().then((r) => {
      if (!cancelled && r.ok) setBusinessName(r.data);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  function editProfile() {
    const input = document.getElementById('business-name');
    input?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    input?.focus();
  }

  async function doLogout() {
    await signOut();
    // FEAT-031: after logout she lands on the welcome screen.
    navigate('/welcome', { replace: true });
  }

  return (
    <div className="stack">
      <h1 className="screen-title">{t('title.account')}</h1>
      <ProfileCard businessName={businessName} email={email} demo={demo} onEdit={editProfile} />
      {/* the plain signed-in line stays for real accounts (demo: the card says it) */}
      {!demo && (
        <p className="hint" style={{ textAlign: 'center', margin: 0 }}>
          {t('label.signedInAs', { email: email ?? '—' })}
        </p>
      )}

      <Card>
        <BusinessNameField onSaved={setBusinessName} />
      </Card>

      {/* Install page link (phones have no sidebar) */}
      <Button onClick={() => navigate('/install')}>{t('title.install')}</Button>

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
