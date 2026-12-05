// FEAT-029 · S18 New password: reached from the reset link (recovery session).
// New password twice (min 8, must match) → updateUser → msg.passwordUpdated →
// Home. No session (expired/used link) → msg.resetLinkInvalid with a way back
// to S17.

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { newPassword, getSession } from '../api/auth';
import { t } from '../i18n';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { LangSwitch } from '../components/LangSwitch';
import { Icon } from '../components/Icon';
import { useToast } from '../components/useToast';

export function S18NewPassword() {
  const navigate = useNavigate();
  const { showToast, ToastEl } = useToast();
  // FQ-091: a missing/used/expired recovery link leaves no session.
  const [hasSession, setHasSession] = useState<boolean | null>(null);
  const [pw1, setPw1] = useState('');
  const [pw2, setPw2] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // check the recovery session once (external async → callback setState)
  useEffect(() => {
    let cancelled = false;
    void getSession().then((s) => {
      if (!cancelled) setHasSession(Boolean(s));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function submit() {
    setError(null);
    if (pw1.length < 8) {
      setError(t('err.passwordShort'));
      return;
    }
    if (pw1 !== pw2) {
      setError(t('err.passwordMismatch'));
      return;
    }
    setBusy(true);
    const r = await newPassword(pw1);
    setBusy(false);
    if (!r.ok) {
      // FQ-091 rework: a failed updateUser is a save failure -> msg.notSaved
      // (msg.resetLinkInvalid is only for the no-session state).
      setError(t('msg.notSaved'));
      return;
    }
    // FQ-091 rework: show msg.passwordUpdated (the key was unused) before Home —
    // a short delay keeps the toast visible before the navigation unmounts this
    // screen (same pattern as S13's demo reset).
    showToast(t('msg.passwordUpdated'));
    setTimeout(() => navigate('/', { replace: true }), 500);
  }

  if (hasSession === false) {
    return (
      <div className="stack">
        {ToastEl}
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <span className="tile-icon" style={{ width: 40, height: 40, background: 'var(--danger-soft)', color: 'var(--danger)' }}>
              <Icon name="alert" size={22} />
            </span>
            <h1 className="screen-title" style={{ margin: 0 }}>{t('title.newPassword')}</h1>
          </div>
          <p className="hint" role="alert">{t('msg.resetLinkInvalid')}</p>
          <Button variant="primary" onClick={() => navigate('/forgot')}>
            {t('btn.forgotPassword')}
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="stack">
      {ToastEl}
      <Card>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <span className="tile-icon" style={{ width: 40, height: 40, background: 'var(--primary-soft)', color: 'var(--primary)' }}>
            <Icon name="shield" size={22} />
          </span>
          <h1 className="screen-title" style={{ margin: 0 }}>{t('title.newPassword')}</h1>
        </div>
        <div className="stack">
        <label htmlFor="new-password">{t('field.newPassword')}</label>
        <input
          id="new-password"
          type="password"
          autoComplete="new-password"
          value={pw1}
          onChange={(e) => setPw1(e.target.value)}
          placeholder={t('placeholder.password')}
        />
        <label htmlFor="confirm-password">{t('field.confirmPassword')}</label>
        <input
          id="confirm-password"
          type="password"
          autoComplete="new-password"
          value={pw2}
          onChange={(e) => setPw2(e.target.value)}
          placeholder={t('field.confirmPassword')}
        />
        {error && <p className="error-text">{error}</p>}
        <Button variant="primary" onClick={() => void submit()} busy={busy}>
          {t('btn.savePassword')}
        </Button>
        </div>
      </Card>

      {/* BM/EN toggle available during password reset */}
      <LangSwitch />
    </div>
  );
}
