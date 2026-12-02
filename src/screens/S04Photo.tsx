// TASK-017 · S04 Photo and readable check (FEAT-004, REQ-033, 034, 050) · FUNC-006.
// capture="environment" on phones, plain picker on laptop (same input).
// Ambil semula drops the first photo. Masuk manual always visible. S14 AI is out of v1.

import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { processImage } from '../lib/image';
import { clearPendingPhoto, setPendingPhoto } from '../lib/photoStore';
import { t } from '../i18n';
import { Button } from '../components/Button';

export function S04Photo() {
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  function pick() {
    setError(null);
    fileRef.current?.click();
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow re-picking the same file
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const { full, thumb } = await processImage(file);
      const p = setPendingPhoto({ full, thumb });
      setPreview(p.objectUrl);
    } catch {
      clearPendingPhoto();
      setPreview(null);
      setError(t('msg.fileNotAccepted')); // nothing kept (TEST-014)
    } finally {
      setBusy(false);
    }
  }

  function retake() {
    // TEST-010: drops the first photo, reopens the picker.
    clearPendingPhoto();
    setPreview(null);
    setError(null);
    pick();
  }

  function manual() {
    clearPendingPhoto();
    setPreview(null);
    navigate('/receipt/new/details', { state: { photo: false } });
  }

  function proceed() {
    navigate('/receipt/new/details', { state: { photo: true } });
  }

  return (
    <div className="stack">
      <h1 className="screen-title">{t('btn.snapReceipt')}</h1>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        style={{ display: 'none' }}
        onChange={onFile}
      />

      {busy && <p className="hint">…</p>}
      {error && <p className="error-text">{error}</p>}

      {preview ? (
        <>
          <img
            src={preview}
            alt={t('title.receipt')}
            style={{ width: '100%', borderRadius: 10, border: '1px solid #d0d7de' }}
          />
          <p style={{ textAlign: 'center', fontWeight: 600 }}>{t('msg.canYouRead')}</p>
          <div className="row">
            <Button onClick={retake}>{t('btn.retake')}</Button>
            <Button variant="primary" onClick={proceed}>
              {t('btn.continue')}
            </Button>
          </div>
        </>
      ) : (
        <Button variant="hero" className="hero" onClick={pick}>
          📷 {t('btn.snapReceipt')}
        </Button>
      )}

      <Button variant="linklike" onClick={manual}>
        {t('btn.manual')}
      </Button>
    </div>
  );
}
