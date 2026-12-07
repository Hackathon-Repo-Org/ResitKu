// FEAT-032 / TASK-059 · S21 Guide (/guide) — short step-by-step sections for
// every feature that exists today. Guarded (needs a session), normal shell.
// Describes only implemented behaviour; all text through t().

import { useNavigate } from 'react-router-dom';
import { t } from '../i18n';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Icon, type IconName } from '../components/Icon';

// Step numbers only; the text is translated at render (follows BM/EN).
const SECTIONS: Array<{ icon: IconName; n: number }> = [
  { icon: 'camera', n: 1 },
  { icon: 'cart', n: 2 },
  { icon: 'store', n: 3 },
  { icon: 'chart', n: 4 },
  { icon: 'search', n: 5 },
  { icon: 'receipt', n: 6 },
  { icon: 'shield', n: 7 },
  { icon: 'check', n: 8 },
];

export function S21Guide() {
  const navigate = useNavigate();
  return (
    <div className="stack">
      <h1 className="screen-title">{t('title.guide')}</h1>
      {SECTIONS.map((s, i) => (
        <Card key={s.icon + i}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <span
              className="tile-icon"
              style={{ background: 'var(--primary-soft)', color: 'var(--primary)', flex: 'none' }}
            >
              <Icon name={s.icon} />
            </span>
            <div>
              <h2 className="card-title" style={{ margin: '0 0 4px' }}>
                {i + 1}. {t(`guide.step${s.n}Title`)}
              </h2>
              <p style={{ margin: 0 }}>{t(`guide.step${s.n}Body`)}</p>
            </div>
          </div>
        </Card>
      ))}
      <Button variant="linklike" onClick={() => navigate('/')}>
        {t('btn.back')}
      </Button>
    </div>
  );
}
