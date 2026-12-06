// TASK-014 · S01 Login (FEAT-001, REQ-001, 002) · FUNC-001.
// Wrong details → msg.loginWrong, no data. Try demo → FEAT-015 (FUNC-023).

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signIn } from '../api/auth';
import { loadDraftFields } from '../lib/draft';
import { startDemo } from '../api/demo';
import { t } from '../i18n';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { LangSwitch } from '../components/LangSwitch';
import { Icon } from '../components/Icon';

export function S01Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
  // FQ-079 / FQ-080: the flag is DERIVED during render (localStorage reads are
  // local and synchronous) — no setState inside an effect.
  const sessionExpired = ['receipt-new', 'sale-new'].some(
    (key) => loadDraftFields(key)?.reason === 'expiry',
  );

  async function submit() {
    setError(null);
    if (!email.trim() || !password) {
      setError(t('err.required'));
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
      setError(t('err.email'));
      return;
    }
    setBusy(true);
    const r = await signIn(email.trim(), password);
    setBusy(false);
    if (!r.ok) setError(t(r.error === 'VALIDATION' ? 'msg.loginWrong' : 'msg.couldNotLoad'));
    // Success: the auth listener in AppShell reroutes automatically.
  }

  // FQ-091 / FEAT-029: forgot-password entry point
  const forgotLink = (
    <Button variant="linklike" onClick={() => navigate('/forgot')}>
      {t('btn.forgotPassword')}
    </Button>
  );

  async function tryDemo() {
    setDemoBusy(true);
    setError(null);
    const r = await startDemo();
    setDemoBusy(false);
    if (!r.ok) setError(t('msg.couldNotLoad'));
  }

  return (
    <div className="stack">
      {sessionExpired && <p className="hint" role="status">{t('msg.sessionExpired')}</p>}
      {/* Centred logo block (§8.7) */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '24px 0' }}>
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
        <h1 className="screen-title" style={{ margin: 0 }}>
          {t('title.login')}
        </h1>
        <p className="hint" style={{ margin: 0 }}>
          Resit & catatan perniagaan kecil anda
        </p>
      </div>

      <Card>
      {/* FQ-093: one .stack wrapper so the Login button gets the standard
          var(--space-3) gap below the password box (.card has no child gap). */}
      <div className="stack">
      <div>
        <label htmlFor="email">{t('field.email')}</label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div>
        <label htmlFor="password">{t('field.password')}</label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>
      {error && <p className="error-text">{error}</p>}
      <Button variant="primary" onClick={submit} busy={busy}>
        {t('btn.login')}
      </Button>
      {/* FQ-091 / FEAT-029: forgot-password entry point */}
      {forgotLink}
      </div>
      </Card>

      {/* Cuba demo as an outline button below the card (§8.7) */}
      <Button variant="outline" onClick={tryDemo} busy={demoBusy}>
        {t('btn.tryDemo')}
      </Button>

      {/* FQ-092 / FEAT-030: sign-up entry point */}
      <Button variant="linklike" onClick={() => navigate('/signup')}>
        {t('btn.goSignUp')}
      </Button>

      <Button variant="linklike" onClick={() => navigate('/welcome')}>
        {t('btn.welcomeBack')}
      </Button>

      {/* BM/EN toggle: she may prefer EN before logging in */}
      <LangSwitch />
    </div>
  );
}
