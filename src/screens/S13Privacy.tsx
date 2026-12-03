// TASK-027 · S13 Privacy page (FEAT-014, REQ-040) + logout (FEAT-001).
// TASK-025 · demo reset button on S13 in demo mode only (FEAT-015, §8.6).
// TASK-041 · business name input (FEAT-017): shown on the resit (S12).
// Consent date shown; delete-all text per ISS-022 ("contact the team").

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getLatestConsentDate } from '../api/consent';
import { signOut } from '../api/auth';
import { resetDemo } from '../api/demo';
import { getBusinessName, saveBusinessName } from '../api/resit';
import { getAiConsent, recordAiConsent, aiEnabled } from '../api/ai';
import { hasOpenDataRequest, requestDataDeletion } from '../api/dataRequests';
import { t } from '../i18n';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useApp } from '../AppContext';
import { useToast } from '../components/useToast';
import { Card } from '../components/Card';
import { Icon } from '../components/Icon';
import { NoticeMarkdown } from '../components/NoticeMarkdown';
import { LangSwitch } from '../components/LangSwitch';

export function S13Privacy() {
  const [consentDate, setConsentDate] = useState<string | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [busy, setBusy] = useState(false);
  const [businessName, setBusinessName] = useState('');
  const [nameBusy, setNameBusy] = useState(false);
  // FQ-072(f): Save stays disabled until the stored name has loaded — a failed
  // load followed by Save would wipe the name with an empty input.
  const [nameLoaded, setNameLoaded] = useState(false);
  const [aiAgreed, setAiAgreed] = useState<boolean | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);
  // FQ-058: the date the open request was filed (shown on S13, FEAT-022)
  const [requestDate, setRequestDate] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [requestBusy, setRequestBusy] = useState(false);
  const { demo } = useApp();
  const navigate = useNavigate();
  const { ToastEl, showToast } = useToast();

  useEffect(() => {
    void getLatestConsentDate().then((r) => {
      if (r.ok && r.data) setConsentDate(new Date(r.data).toLocaleDateString('en-GB'));
    });
    void getBusinessName().then((r) => {
      if (r.ok) {
        setBusinessName(r.data ?? '');
        setNameLoaded(true);
      }
      // a failed load keeps Save disabled (retry comes from leaving/returning)
    });
    void getAiConsent().then((r) => {
      if (r.ok) setAiAgreed(r.data === 'agreed');
    });
    void hasOpenDataRequest().then((r) => {
      if (r.ok && r.data) {
        setRequestOpen(true);
        setRequestDate(new Date(r.data).toLocaleDateString('en-GB'));
      }
    });
  }, []);

  async function saveName() {
    setNameBusy(true);
    const r = await saveBusinessName(businessName);
    setNameBusy(false);
    showToast(t(r.ok ? 'msg.resitSaved' : 'msg.notSaved'));
  }

  async function doReset() {
    // FQ-072(a): a failed reset must be surfaced (msg.notSaved), never silent.
    setConfirmingReset(false);
    setBusy(true);
    const r = await resetDemo();
    setBusy(false);
    if (r.ok) {
      showToast(t('msg.deleted'));
      setTimeout(() => navigate('/'), 500);
    } else {
      showToast(t('msg.notSaved'));
    }
  }

  return (
    <div className="stack">
      {ToastEl}
      <Card>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <span className="tile-icon" style={{ width: 40, height: 40, background: 'var(--primary-soft)', color: 'var(--primary)' }}>
            <Icon name="shield" size={22} />
          </span>
          <h1 className="screen-title" style={{ margin: 0 }}>{t('title.privacy')}</h1>
        </div>
        <NoticeMarkdown text={t('notice.bodyV2')} />
      </Card>
      {consentDate && <p className="hint">{t('notice.consentDate', { date: consentDate })}</p>}
      {!demo && (
        <div>
          {requestOpen ? (
            <p className="hint">
              {requestDate
                ? t('msg.requestOpenDate', { date: requestDate })
                : t('msg.requestSent')}
            </p>
          ) : (
            <Button variant="danger" onClick={() => setConfirmingDelete(true)} busy={requestBusy}>
              {t('btn.requestDeleteAll')}
            </Button>
          )}
        </div>
      )}

      <div>
        <label htmlFor="business-name">{t('field.businessName')}</label>
        <input
          id="business-name"
          value={businessName}
          maxLength={80}
          onChange={(e) => setBusinessName(e.target.value)}
          placeholder={t('field.businessName')}
        />
        <p className="hint">{t('label.noBusinessName')}</p>
        <Button variant="primary" onClick={() => void saveName()} busy={nameBusy} disabled={!nameLoaded}>
          {t('btn.save')}
        </Button>
      </div>

      {aiEnabled() && (
        <Card>
          {/* FQ-033: title "Kebenaran AI"; the STATE shows as text, the BUTTON
              shows the ACTION — no more guessing which one switches it. */}
          <strong>{t('label.aiPermission')}</strong>
          <p style={{ margin: '4px 0 8px' }}>
            {aiAgreed === null ? '…' : t(aiAgreed ? 'label.aiStateOn' : 'label.aiStateOff')}
          </p>
          <p className="hint" style={{ margin: '0 0 10px' }}>{t('msg.aiConsentPrompt')}</p>
          <Button
            variant={aiAgreed ? 'outline' : 'primary'}
            disabled={aiAgreed === null || aiBusy}
            onClick={async () => {
              // FQ-054(a): the state flips only after the SERVER confirms — a
              // failed withdrawal must not leave the screen saying AI is off
              // while the server still has 'agree' (the next photo would be sent).
              if (aiAgreed === null) return;
              setAiBusy(true);
              const r = await recordAiConsent(aiAgreed ? 'decline' : 'agree');
              setAiBusy(false);
              if (r.ok) {
                setAiAgreed(!aiAgreed);
              } else {
                showToast(t('msg.notSaved'));
              }
            }}
          >
            {aiAgreed ? t('btn.aiWithdraw') : t('btn.aiAllow')}
          </Button>
        </Card>
      )}

      <LangSwitch />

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

      {confirmingDelete && (
        <ConfirmDialog
          message={t('msg.confirmRequestDelete')}
          onConfirm={() => {
            setConfirmingDelete(false);
            setRequestBusy(true);
            void requestDataDeletion().then((r) => {
              setRequestBusy(false);
              if (r.ok) {
                setRequestOpen(true);
                showToast(t('msg.requestSent'));
              } else {
                showToast(t('msg.notSaved'), true);
              }
            });
          }}
          onCancel={() => setConfirmingDelete(false)}
        />
      )}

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
