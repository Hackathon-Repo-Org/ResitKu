// FQ-084 · BusinessNameField: the business-name block moved out of S13 as-is
// (FEAT-023: it now lives on S16 Account and is reused on S12 resit by FQ-085).
// FQ-072(f) rule kept: Save disabled until the stored name has loaded.
// FQ-081: the hint shows only when the SAVED name (not the input text) is empty.

import { useEffect, useState } from 'react';
import { getBusinessName, saveBusinessName } from '../api/resit';
import { t } from '../i18n';
import { Button } from './Button';
import { useToast } from './useToast';

export function BusinessNameField({ onSaved }: { onSaved?: (name: string | null) => void }) {
  const { showToast, ToastEl } = useToast();
  const [businessName, setBusinessName] = useState('');
  // the last SAVED (loaded or successfully written) value — drives the hint
  const [savedName, setSavedName] = useState<string | null>(null);
  const [nameBusy, setNameBusy] = useState(false);
  // FQ-072(f): Save stays disabled until the stored name has loaded — a failed
  // load followed by Save would wipe the name with an empty input.
  const [nameLoaded, setNameLoaded] = useState(false);

  useEffect(() => {
    void getBusinessName().then((r) => {
      if (r.ok) {
        setBusinessName(r.data ?? '');
        setSavedName(r.data ?? null);
        setNameLoaded(true);
      }
    });
  }, []);

  async function saveName() {
    setNameBusy(true);
    const r = await saveBusinessName(businessName);
    setNameBusy(false);
    if (r.ok) {
      // FQ-082: business-name save has its own message (not msg.resitSaved).
      setSavedName(businessName.trim().length > 0 ? businessName.trim() : null);
      onSaved?.(businessName.trim().length > 0 ? businessName.trim() : null);
      showToast(t('msg.businessNameSaved'));
    } else {
      showToast(t('msg.notSaved'));
    }
    return r;
  }

  return (
    <div>
      {ToastEl}
      <label htmlFor="business-name">{t('field.businessName')}</label>
      <input
        id="business-name"
        value={businessName}
        maxLength={80}
        onChange={(e) => setBusinessName(e.target.value)}
        placeholder={t('field.businessName')}
      />
      {/* FQ-081: hint only when no name is SAVED */}
      {savedName === null && <p className="hint">{t('label.noBusinessName')}</p>}
      <Button variant="primary" onClick={() => void saveName()} busy={nameBusy} disabled={!nameLoaded}>
        {t('btn.save')}
      </Button>
    </div>
  );
}
