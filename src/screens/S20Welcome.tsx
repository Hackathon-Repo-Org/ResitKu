// FEAT-031 / TASK-058 · S20 Welcome (/welcome): the first screen a logged-out
// visitor sees. FEAT-037: redesigned as a full-width landing page: hero with a
// laptop + phone mock-up of the real app, who it is for, features, the three
// daily steps, privacy and a closing call to action.
// Rendered without the app shell (full width). Plain claims only, no
// "untung"/"profit". Each action button label appears once (tests find them by name).

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { startDemo } from '../api/demo';
import { t, useLang } from '../i18n';
import { Button } from '../components/Button';
import { Icon, type IconName } from '../components/Icon';
import { LangSwitch } from '../components/LangSwitch';

export function S20Welcome() {
  useLang(); // re-render the whole page when BM/EN changes
  const navigate = useNavigate();
  const [demoBusy, setDemoBusy] = useState(false);
  const [demoError, setDemoError] = useState(false);

  async function tryDemo() {
    setDemoBusy(true);
    setDemoError(false);
    const r = await startDemo();
    setDemoBusy(false);
    if (!r.ok) setDemoError(true);
    // success: the auth listener reroutes to Home automatically.
  }

  const features: Array<{ icon: IconName; title: string; body: string }> = [
    { icon: 'camera', title: t('welcome.fReceiptT'), body: t('welcome.cardReceipt') },
    { icon: 'info', title: t('welcome.aiTitle'), body: t('welcome.aiBody') },
    { icon: 'cart', title: t('welcome.fSaleT'), body: t('welcome.cardSale') },
    { icon: 'chart', title: t('welcome.fRecordsT'), body: t('welcome.cardRecords') },
    { icon: 'receipt', title: t('welcome.fExportT'), body: t('welcome.cardExport') },
    { icon: 'image', title: t('welcome.fShareT'), body: t('welcome.fShareB') },
  ];
  const steps = [1, 2, 3].map((n) => ({ title: t(`welcome.step${n}T`), body: t(`welcome.step${n}B`) }));
  const sellers = t('welcome.whoChips').split(',');

  return (
    <div className="landing">
      <header className="landing-nav">
        <div className="landing-wrap landing-nav-inner">
          <span className="landing-brand">
            <Icon name="receipt" size={22} />
            ResitKu
          </span>
          <div className="landing-nav-actions">
            <div className="header-lang">
              <LangSwitch />
            </div>
            <button className="landing-login" onClick={() => navigate('/login')}>
              {t('btn.welcomeLogin')}
            </button>
          </div>
        </div>
      </header>

      <section className="landing-hero">
        <div className="landing-wrap landing-hero-inner">
          <div className="landing-hero-copy">
            <h1>{t('welcome.headline')}</h1>
            <p className="landing-lead">{t('welcome.tagline')}</p>
            <div className="landing-cta-row">
              <Button variant="primary" className="landing-btn-light" onClick={() => navigate('/signup')}>
                {t('btn.welcomeSignup')}
              </Button>
              <Button variant="outline" className="landing-btn-ghost" onClick={() => void tryDemo()} busy={demoBusy}>
                {t('btn.tryDemo')}
              </Button>
            </div>
            {demoError && <p className="landing-error">{t('msg.couldNotLoad')}</p>}
            <ul className="landing-trust">
              {[t('welcome.trust1'), t('welcome.trust2'), t('welcome.trust3')].map((x) => (
                <li key={x}>
                  <Icon name="check" size={16} />
                  {x}
                </li>
              ))}
            </ul>
          </div>
          <DeviceDuo />
        </div>
      </section>

      <section className="landing-section">
        <div className="landing-wrap landing-who">
          <h2>{t('welcome.whoTitle')}</h2>
          <p className="landing-body">{t('welcome.whoBody')}</p>
          <ul className="landing-chips">
            {sellers.map((s) => (
              <li key={s}>{s.trim()}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="landing-section landing-section--tint">
        <div className="landing-wrap">
          <h2>{t('welcome.whyTitle')}</h2>
          <div className="landing-features">
            {features.map((f) => (
              <article key={f.title} className="landing-feature">
                <span className="landing-feature-icon">
                  <Icon name={f.icon} size={22} />
                </span>
                <h3>{f.title}</h3>
                <p>{f.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="landing-section">
        <div className="landing-wrap">
          <h2>{t('welcome.stepsTitle')}</h2>
          <ol className="landing-steps">
            {steps.map((s, i) => (
              <li key={s.title}>
                <span className="landing-step-no" aria-hidden="true">
                  {i + 1}
                </span>
                <div>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="landing-section">
        <div className="landing-wrap">
          <div className="landing-privacy">
            <Icon name="shield" size={28} />
            <div>
              <h2>{t('welcome.privacyTitle')}</h2>
              <p>{t('welcome.privacyLine')}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-final">
        <div className="landing-wrap landing-final-inner">
          <h2>{t('welcome.ctaTitle')}</h2>
          <p>{t('welcome.ctaBody')}</p>
          <Button variant="primary" className="landing-btn-light" onClick={() => navigate('/signup')}>
            {t('btn.startNow')}
          </Button>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="landing-wrap">{t('welcome.footer')}</div>
      </footer>
    </div>
  );
}

/** Laptop (weekly records) + phone (AI-read receipt) mock-up of the real app. */
function DeviceDuo() {
  const bars = [38, 52, 44, 70, 58, 86, 64];
  return (
    <div className="device-duo" aria-hidden="true">
      <div className="device-laptop">
        <div className="laptop-screen">
          <div className="mock-app">
            <div className="mock-side">
              <span className="mock-logo">
                <Icon name="receipt" size={14} />
              </span>
              {['camera', 'cart', 'chart', 'shield'].map((n) => (
                <span key={n} className={`mock-nav ${n === 'chart' ? 'active' : ''}`}>
                  <Icon name={n as IconName} size={12} />
                </span>
              ))}
            </div>
            <div className="mock-main">
              <p className="mock-title">{t('welcome.mockWeek')}</p>
              <div className="mock-stats">
                <div>
                  <span>{t('welcome.mockSales')}</span>
                  <strong>RM 1,248.00</strong>
                </div>
                <div>
                  <span>{t('welcome.mockSpend')}</span>
                  <strong>RM 412.60</strong>
                </div>
              </div>
              <div className="mock-chart">
                {bars.map((h, i) => (
                  <span key={i} style={{ height: `${h}%` }} className={i === 5 ? 'peak' : undefined} />
                ))}
              </div>
              <p className="mock-sub">{t('welcome.mockBest')}</p>
              <div className="mock-row">
                <span>Kuih lapis</span>
                <span>48</span>
              </div>
              <div className="mock-row">
                <span>Seri muka</span>
                <span>36</span>
              </div>
            </div>
          </div>
        </div>
        <div className="laptop-base" />
      </div>

      <div className="device-phone">
        <div className="phone-notch" />
        <div className="phone-screen">
          <div className="mock-phone-bar">ResitKu</div>
          <img className="mock-receipt" src="/demo/sample-receipt.jpg" alt="" />
          <div className="mock-field">
            <span className="mock-tag">{t('tag.aiCheck')}</span>
            <strong>KEDAI BAHAN CONTOH</strong>
          </div>
          <div className="mock-field">
            <span className="mock-tag">{t('tag.aiCheck')}</span>
            <strong>RM 82.80</strong>
          </div>
          <div className="mock-save">{t('msg.receiptSaved')}</div>
        </div>
      </div>
    </div>
  );
}
