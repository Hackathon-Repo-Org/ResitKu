// FEAT-029 · S17 Forgot password: email → requestPasswordReset with redirectTo
// ending /reset-password. The SAME msg.resetLinkSent for every email (success);
// msg.tooManyRequests on a rate limit; the email format check as in S01.

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { requestPasswordReset } from '../api/auth';
import { t } from '../i18n';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { LangSwitch } from '../components/LangSwitch';
import { Icon } from '../components/Icon';

export function S17ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function submit() {
    setError(null);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
      setError(t('err.email'));
      return;
    }
    setBusy(true);
    const r = await requestPasswordReset(email.trim());
    setBusy(false);
    if (!r.ok) {
      // FQ-091: a rate limit (429) gets its own message; anything else is
      // couldNotLoad. Success ALWAYS shows msg.resetLinkSent instead.
      setError(t(r.error === 'TOO_MANY_REQUESTS' ? 'msg.tooManyRequests' : 'msg.couldNotLoad'));
      return;
    }
    // FQ-091: ALWAYS the same message — never reveal which emails have accounts
    setSent(true);
  }

  return (
    <div className="stack">
      <Card>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <span className="tile-icon" style={{ width: 40, height: 40, background: 'var(--primary-soft)', color: 'var(--primary)' }}>
            <Icon name="shield" size={22} />
          </span>
          <h1 className="screen-title" style={{ margin: 0 }}>{t('title.forgotPassword')}</h1>
        </div>
        {sent ? (
          // FEAT-029: the same message for every email on success
          <p className="hint" role="status">{t('msg.resetLinkSent')}</p>
        ) : (
          <div className="stack">
            <p className="hint">{t('hint.forgotPassword')}</p>
            <label htmlFor="forgot-email">{t('field.email')}</label>
            <input
              id="forgot-email"
              inputMode="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('placeholder.email')}
            />
            {error && <p className="error-text">{error}</p>}
            <Button variant="primary" onClick={() => void submit()} busy={busy}>
              {t('btn.sendResetLink')}
            </Button>
          </div>
        )}
      </Card>
      <Button variant="linklike" onClick={() => navigate('/login')}>
        {t('btn.back')}
      </Button>

      {/* BM/EN toggle available before login */}
      <LangSwitch />
    </div>
  );
}
