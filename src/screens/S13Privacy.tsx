// TASK-027 · S13 Privacy page (FEAT-014, REQ-040) + logout (FEAT-001).
// TASK-025 · demo reset button on S13 in demo mode only (FEAT-015, §8.6).
// Consent date shown; delete-all text per ISS-022 ("contact the team").

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getLatestConsentDate } from '../api/consent';
import { signOut } from '../api/auth';
import { resetDemo } from '../api/demo';
import { t } from '../i18n';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useApp } from '../AppShell';
import { useToast } from '../components/Toast';

export function S13Privacy() {
  const [consentDate, setConsentDate] = useState<string | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [busy, setBusy] = useState(false);
  const { demo } = useApp();
  const navigate = useNavigate();
  const { ToastEl, showToast } = useToast();

  useEffect(() => {
    void getLatestConsentDate().then((r) => {
      if (r.ok && r.data) setConsentDate(new Date(r.data).toLocaleDateString('en-GB'));
    });
  }, []);

  async function doReset() {
    setConfirmingReset(false);
    setBusy(true);
    const r = await resetDemo();
    setBusy(false);
    if (r.ok) {
      showToast(t('msg.deleted'));
      setTimeout(() => navigate('/'), 500);
    }
  }

  return (
    <div className="stack">
      {ToastEl}
      <h1 className="screen-title">{t('title.privacy')}</h1>

      <p style={{ whiteSpace: 'pre-line' }}>{t('notice.body')}</p>
      {consentDate && <p className="hint">{t('notice.consentDate', { date: consentDate })}</p>}
      <p className="hint">{t('notice.deleteAll')}</p>

      {demo && (
        <Button variant="danger" onClick={() => setConfirmingReset(true)} busy={busy}>
          {t('btn.resetDemo')}
        </Button>
      )}

      <Button
        onClick={async () => {
          await signOut();
          navigate('/login', { replace: true });
        }}
      >
        {t('btn.logout')}
      </Button>

      <Button variant="linklike" onClick={() => navigate('/')}>
        {t('btn.back')}
      </Button>

      {confirmingReset && (
        <ConfirmDialog
          message={t('btn.resetDemo') + '?'}
          onConfirm={() => void doReset()}
          onCancel={() => setConfirmingReset(false)}
        />
      )}
    </div>
  );
}
