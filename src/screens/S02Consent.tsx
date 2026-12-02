// TASK-015 · S02 Privacy notice and consent (FEAT-002, REQ-003, 030) · FUNC-005.
// Shown again only when notice_version changes (handled by getConsentStatus).
// Decline → /declined screen (provisional ISS-021, approved in TASK-001 #7).

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { recordConsent } from '../api/consent';
import { t } from '../i18n';
import { Button } from '../components/Button';
import { useApp } from '../AppShell';

export function S02Consent() {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { refreshConsent } = useApp();
  const navigate = useNavigate();

  async function choose(choice: 'agree' | 'decline') {
    setError(null);
    setBusy(true);
    const r = await recordConsent(choice);
    setBusy(false);
    if (!r.ok) {
      // Write fails → msg.notSaved, stay on S02 (FEAT-002).
      setError(t('msg.notSaved'));
      return;
    }
    await refreshConsent();
    navigate(choice === 'agree' ? '/' : '/declined');
  }

  return (
    <div className="stack">
      <h1 className="screen-title">{t('notice.title')}</h1>
      <p style={{ whiteSpace: 'pre-line' }}>{t('notice.body')}</p>
      {error && <p className="error-text">{error}</p>}
      <Button variant="primary" onClick={() => choose('agree')} busy={busy}>
        {t('btn.agree')}
      </Button>
      <Button variant="linklike" onClick={() => choose('decline')} disabled={busy}>
        {t('btn.decline')}
      </Button>
    </div>
  );
}
