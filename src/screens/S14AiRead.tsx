// TASK-048 · S14 AI reading screen (FEAT-018, §8.8.4 state machine).
// First time: msg.aiConsentBody with Ya/Tidak. Reading: photo thumbnail, spinner,
// msg.aiReading, btn.cancel (Batal → manual, photo kept). Result → S05 with
// suggestions; failure → S05 manual + msg.aiFailed toast. AI never saves.

import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAiConsent, readReceiptAI, recordAiConsent, aiEnabled } from '../api/ai';
import { getPendingPhoto } from '../lib/photoStore';
import { reencodeForAi } from '../lib/image';
import { t } from '../i18n';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Icon } from '../components/Icon';

type Phase = 'check' | 'ask' | 'reading';

export function S14AiRead() {
  const [phase, setPhase] = useState<Phase>('check');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const abortRef = useRef<AbortController | null>(null);

  // Check the flag and the consent on mount (external state → async).
  useEffect(() => {
    let cancelled = false;
    if (!aiEnabled()) {
      // AI disabled → straight to manual (photo kept).
      navigate('/receipt/new/details', { state: { photo: true, aiFailed: true } });
      return;
    }
    getAiConsent().then((r) => {
      if (cancelled) return;
      if (!r.ok) {
        navigate('/receipt/new/details', { state: { photo: true, aiFailed: true } });
        return;
      }
      if (r.data === 'agreed') startReading();
      else if (r.data === 'declined') {
        navigate('/receipt/new/details', { state: { photo: true } });
      } else setPhase('ask');
    });
    return () => {
      cancelled = true;
      abortRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function agree() {
    const r = await recordAiConsent('agree');
    if (r.ok) startReading();
    else navigate('/receipt/new/details', { state: { photo: true, aiFailed: true } });
  }

  function decline() {
    void recordAiConsent('decline').finally(() => {
      navigate('/receipt/new/details', { state: { photo: true } });
    });
  }

  async function startReading() {
    setPhase('reading');
    setBusy(true);
    const photo = getPendingPhoto();
    if (!photo) {
      navigate('/receipt/new/details', { state: { photo: false, aiFailed: true } });
      return;
    }
    // FQ-063 / §8.8.2: over 600 KB → re-encode at 0.7 then 0.6; still over →
    // skip AI and go to manual with msg.aiFailed (photo kept).
    const prepared = await reencodeForAi({ full: photo.full, thumb: photo.thumb });
    if (!prepared) {
      navigate('/receipt/new/details', { state: { photo: true, aiFailed: true, suggestion: null } });
      return;
    }
    const controller = new AbortController();
    abortRef.current = controller;
    const r = await readReceiptAI(prepared.full, controller.signal);
    // FQ-062: after Batal or unmount the late result must be ignored — no
    // navigation (with or without suggestions) from wherever she is now.
    if (controller.signal.aborted) return;
    setBusy(false);
    if (!r.ok) {
      // error / timeout / LIMIT → manual with toast (ManualWithToast).
      navigate('/receipt/new/details', { state: { photo: true, aiFailed: true, suggestion: null } });
      return;
    }
    // Suggested → S05 with suggestions (REQ-033: photo always kept).
    navigate('/receipt/new/details', {
      state: { photo: true, suggestion: r.data },
    });
  }

  function cancel() {
    abortRef.current?.abort();
    navigate('/receipt/new/details', { state: { photo: true } });
  }

  const photo = getPendingPhoto();

  return (
    <div className="stack">
      {phase === 'ask' && (
        <Card>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
            <span className="tile-icon" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
              <Icon name="info" size={22} />
            </span>
            <strong>{t('btn.aiExtract')}</strong>
          </div>
          <p style={{ margin: 0 }}>{t('msg.aiConsentPrompt')}</p>
          <div className="row" style={{ marginTop: 12 }}>
            <Button variant="primary" onClick={() => void agree()} busy={busy}>
              {t('btn.aiYes')}
            </Button>
            <Button variant="outline" onClick={decline}>
              {t('btn.aiNo')}
            </Button>
          </div>
        </Card>
      )}

      {phase === 'reading' && (
        <>
          {photo && (
            <>
              <div className="photo-frame">
                <img src={photo.objectUrl} alt={t('title.receipt')} />
              </div>
              <p className="hint" style={{ textAlign: 'center', margin: 0 }}>
                {t('hint.aiSensitive')}
              </p>
            </>
          )}
          <Card>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span
                style={{
                  width: 28,
                  height: 28,
                  border: '3px solid var(--border)',
                  borderTopColor: 'var(--primary)',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite',
                }}
              />
              {t('msg.aiReading')}
            </div>
          </Card>
          <Button variant="outline" onClick={cancel}>
            {t('btn.cancel')}
          </Button>
          <style>{'@keyframes spin { to { transform: rotate(360deg); } }'}</style>
        </>
      )}
    </div>
  );
}
