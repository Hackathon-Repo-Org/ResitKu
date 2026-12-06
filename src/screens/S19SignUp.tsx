// FEAT-030 / FQ-092 · S19 Sign up: email + password + confirm (min 8, must
// match) → signUp. A session → the auth listener routes to /consent as usual;
// no session (email confirmation on) → msg.checkEmailToConfirm. Any refusal →
// the ONE generic msg.signUpFailed; rate limit → msg.tooManyRequests.
// No name, phone or other fields (REQ-022). Anonymous demo users are not
// converted — sign-up always makes a new account.

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signUp } from '../api/auth';
import { t } from '../i18n';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { LangSwitch } from '../components/LangSwitch';

export function S19SignUp() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [pw1, setPw1] = useState('');
  const [pw2, setPw2] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmSent, setConfirmSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError(null);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
      setError(t('err.email'));
      return;
    }
    if (pw1.length < 8) {
      setError(t('err.passwordShort'));
      return;
    }
    if (pw1 !== pw2) {
      setError(t('err.passwordMismatch'));
      return;
    }
    setBusy(true);
    const r = await signUp(email.trim(), pw1);
    setBusy(false);
    if (!r.ok) {
      // FQ-092: rate limit keeps its own message; every other refusal is the
      // ONE generic message (never reveal whether the email has an account).
      // FQ-092 rework: NETWORK -> msg.couldNotLoad (the network signature is
      // rethrown from signUp and mapped by the guard); the rest as before
      setError(
        t(
          r.error === 'TOO_MANY_REQUESTS'
            ? 'msg.tooManyRequests'
            : r.error === 'NETWORK'
              ? 'msg.couldNotLoad'
              : 'msg.signUpFailed',
        ),
      );
      return;
    }
    if (r.data === 'session') {
      // a session → the auth listener routes to /consent (REQ-003); nothing more
      return;
    }
    // no session (email confirmation on) → msg.checkEmailToConfirm
    setConfirmSent(true);
  }

  if (confirmSent) {
    return (
      <div className="stack">
        <Card>
          <p className="hint" role="status">{t('msg.checkEmailToConfirm')}</p>
          <Button variant="primary" onClick={() => navigate('/login')}>
            {t('btn.goLogin')}
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="stack">
      <Card>
        <div className="stack">
          <label htmlFor="signup-email">{t('field.email')}</label>
          <input
            id="signup-email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t('placeholder.email')}
          />
          <label htmlFor="signup-password">{t('field.password')}</label>
          <input
            id="signup-password"
            type="password"
            autoComplete="new-password"
            value={pw1}
            onChange={(e) => setPw1(e.target.value)}
            placeholder={t('placeholder.password')}
          />
          <label htmlFor="signup-confirm">{t('field.confirmPassword')}</label>
          <input
            id="signup-confirm"
            type="password"
            autoComplete="new-password"
            value={pw2}
            onChange={(e) => setPw2(e.target.value)}
            placeholder={t('field.confirmPassword')}
          />
          {error && <p className="error-text">{error}</p>}
          <Button variant="primary" onClick={() => void submit()} busy={busy}>
            {t('btn.signUp')}
          </Button>
        </div>
      </Card>
      <Button variant="linklike" onClick={() => navigate('/login')}>
        {t('btn.goLogin')}
      </Button>

      <Button variant="linklike" onClick={() => navigate('/welcome')}>
        {t('btn.welcomeBack')}
      </Button>

      {/* BM/EN toggle available before login */}
      <LangSwitch />
    </div>
  );
}
