// TASK-014 · S01 Login (FEAT-001, REQ-001, 002) · FUNC-001.
// Wrong details → msg.loginWrong, no data. Try demo → FEAT-015 (FUNC-023).

import { useState } from 'react';
import { signIn } from '../api/auth';
import { startDemo } from '../api/demo';
import { t } from '../i18n';
import { Button } from '../components/Button';

export function S01Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);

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

  async function tryDemo() {
    setDemoBusy(true);
    setError(null);
    const r = await startDemo();
    setDemoBusy(false);
    if (!r.ok) setError(t('msg.couldNotLoad'));
  }

  return (
    <div className="stack">
      <h1 className="screen-title">{t('title.login')}</h1>
      <p className="hint">Resit & catatan perniagaan kecil anda</p>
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
      <Button variant="linklike" onClick={tryDemo} busy={demoBusy}>
        {t('btn.tryDemo')}
      </Button>
    </div>
  );
}
