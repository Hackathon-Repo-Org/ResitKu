// TASK-015 · S02 Privacy notice and consent (FEAT-002, REQ-003, 030) · FUNC-005.
// Shown again only when notice_version changes (handled by getConsentStatus).
// Decline → /declined screen (provisional ISS-021, approved in TASK-001 #7).

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { recordConsent } from '../api/consent';
import { t } from '../i18n';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { LangSwitch } from '../components/LangSwitch';
import { Icon } from '../components/Icon';
import { NoticeMarkdown } from '../components/NoticeMarkdown';
import { useApp } from '../AppContext';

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
      <Card>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <span className="tile-icon" style={{ width: 40, height: 40, background: 'var(--primary-soft)', color: 'var(--primary)' }}>
            <Icon name="shield" size={22} />
          </span>
          <h1 className="screen-title" style={{ margin: 0 }}>{t('notice.title')}</h1>
        </div>
        <NoticeMarkdown text={t('notice.bodyV2')} />
      </Card>
      {error && <p className="error-text">{error}</p>}
      <Button variant="primary" onClick={() => choose('agree')} busy={busy}>
        {t('btn.agree')}
      </Button>
      <Button variant="linklike" onClick={() => choose('decline')} disabled={busy}>
        {t('btn.decline')}
      </Button>

      {/* BM/EN toggle: the notice must be readable in her preferred language */}
      <LangSwitch />
    </div>
  );
}
