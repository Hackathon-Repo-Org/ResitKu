// FEAT-032 / TASK-059 · S21 Guide (/guide) — short step-by-step sections for
// every feature that exists today. Guarded (needs a session), normal shell.
// Describes only implemented behaviour; all text through t().

import { useNavigate } from 'react-router-dom';
import { t } from '../i18n';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Icon, type IconName } from '../components/Icon';

const SECTIONS: Array<{ icon: IconName; title: string; body: string }> = [
  { icon: 'camera', title: t('guide.step1Title'), body: t('guide.step1Body') },
  { icon: 'cart', title: t('guide.step2Title'), body: t('guide.step2Body') },
  { icon: 'store', title: t('guide.step3Title'), body: t('guide.step3Body') },
  { icon: 'chart', title: t('guide.step4Title'), body: t('guide.step4Body') },
  { icon: 'search', title: t('guide.step5Title'), body: t('guide.step5Body') },
  { icon: 'receipt', title: t('guide.step6Title'), body: t('guide.step6Body') },
  { icon: 'shield', title: t('guide.step7Title'), body: t('guide.step7Body') },
  { icon: 'check', title: t('guide.step8Title'), body: t('guide.step8Body') },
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
                {i + 1}. {s.title}
              </h2>
              <p style={{ margin: 0 }}>{s.body}</p>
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
