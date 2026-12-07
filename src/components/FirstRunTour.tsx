// FEAT-032 / TASK-059 · First-run tour on Home: a dismissible 3–4 step card
// shown once per user (localStorage flag per user id — see lib/tourSeen.ts).
// Demo users see it on every new demo start (anonymous uid changes each demo).
// Langkau/Seterusnya/Selesai + a link to the full guide. No database change.

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { t } from '../i18n';
import { Button } from './Button';
import { Icon } from './Icon';
import { tourWasSeen, dismissTour } from '../lib/tourSeen';

// Keys, not text: translated at render so the tour follows the BM/EN switch.
const STEPS = ['tour.step1', 'tour.step2', 'tour.step3', 'tour.step4'];

export function FirstRunTour({ userId }: { userId: string }) {
  // Lazy initialiser: the localStorage read is local and synchronous, so the
  // flag is derived during render (no setState-in-effect).
  const [visible, setVisible] = useState(() => !tourWasSeen(userId));
  const [step, setStep] = useState(0);

  if (!visible) return null;

  const last = step === STEPS.length - 1;

  function close() {
    dismissTour(userId);
    setVisible(false);
  }

  return (
    <div className="card" data-testid="first-run-tour" role="dialog" aria-label={t('tour.title')}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
        <span
          className="tile-icon"
          style={{ background: 'var(--primary-soft)', color: 'var(--primary)', width: 36, height: 36 }}
        >
          <Icon name="info" size={18} />
        </span>
        <strong style={{ flex: 1 }}>{t('tour.title')}</strong>
        <span className="tag">
          {step + 1}/{STEPS.length}
        </span>
      </div>
      <p style={{ margin: '0 0 12px' }}>{t(STEPS[step])}</p>
      <div className="row">
        {last ? (
          <Button variant="primary" onClick={close}>
            {t('btn.tourDone')}
          </Button>
        ) : (
          <Button variant="primary" onClick={() => setStep((s) => s + 1)}>
            {t('btn.tourNext')}
          </Button>
        )}
        <Button variant="outline" onClick={close}>
          {t('btn.tourSkip')}
        </Button>
      </div>
      {last && (
        <p className="hint" style={{ margin: '10px 0 0', textAlign: 'center' }}>
          <Link to="/guide">{t('btn.openGuide')}</Link>
        </p>
      )}
    </div>
  );
}
