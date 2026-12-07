/*
 * FEAT-038: "Install ResitKu" card on Home.
 *
 * Look adapted from:
 * From Uiverse.io by zanina-yassine - https://uiverse.io/zanina-yassine/bad-cat-10
 * MIT License, Copyright (c) zanina-yassine (Yassine Zanina)
 *
 * The pricing modal became an install guide: Monthly/Annual tabs → Android /
 * iPhone (they now switch on click as well as hover), the benefit list →
 * the install steps for the chosen phone, the price → "RM0, free" (ResitKu
 * costs nothing), the upgrade button → Install (when the browser offers it)
 * or "Got it", which hides the card. Classes renamed to rk-install-*.
 * Home ('home' mode): shown once only, on the first Home visit (or until
 * hidden), and never when ResitKu already runs as an installed app.
 * Install page ('page' mode, /install): always shown, no "Got it".
 */
import { useEffect, useState, useSyncExternalStore } from 'react';
import { canInstall, promptInstall, subscribeInstall } from '../lib/installPrompt';
import { t } from '../i18n';

const HIDE_KEY = 'resitku:install-card-hidden';
const SEEN_KEY = 'resitku:install-card-seen';
type Phone = 'android' | 'iphone';

function isStandalone(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(display-mode: standalone)').matches
    : false;
}

function guessPhone(): Phone {
  return typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(navigator.userAgent) ? 'iphone' : 'android';
}

function Check() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 16 16" height="16" width="16" aria-hidden="true">
      <rect fill="black" rx="8" height="16" width="16" />
      <path strokeLinejoin="round" strokeLinecap="round" strokeWidth="1.5" stroke="white" d="M5 8.5L7.5 10.5L11 6" />
    </svg>
  );
}

export function InstallCard({ mode = 'home' }: { mode?: 'home' | 'page' }) {
  const available = useSyncExternalStore(subscribeInstall, canInstall, () => false);
  const onPage = mode === 'page';
  // Home: decided once per mount — hidden if dismissed, already shown once
  // before, or already installed. The page always shows it.
  const [hidden, setHidden] = useState(
    () =>
      !onPage &&
      (localStorage.getItem(HIDE_KEY) === '1' || localStorage.getItem(SEEN_KEY) === '1' || isStandalone()),
  );
  const [phone, setPhone] = useState<Phone>(guessPhone);
  // Home: remember that it has been shown, so the next Home visit skips it.
  useEffect(() => {
    if (!onPage && !hidden) localStorage.setItem(SEEN_KEY, '1');
  }, [onPage, hidden]);
  if (hidden) return null;

  function hide() {
    localStorage.setItem(HIDE_KEY, '1');
    if (!onPage) setHidden(true);
  }

  async function install() {
    const accepted = await promptInstall();
    if (accepted) hide();
  }

  const steps = phone === 'iphone'
    ? [t('install.iphone1'), t('install.iphone2')]
    : [t('install.android1'), t('install.android2')];

  return (
    <div className={`rk-install ${onPage ? 'rk-install--page' : ''}`} data-testid="install-card">
      <div className="rk-install__form">
        <div className="rk-install__banner" />
        <h2 className="rk-install__title">{t('install.title')}</h2>
        <p className="rk-install__description">{t('hint.installApp')}</p>
        <div className="rk-install__tabs" role="tablist" aria-label={t('install.which')}>
          <button
            type="button"
            role="tab"
            aria-selected={phone === 'android'}
            className="rk-install__tab rk-install__tab--1"
            onClick={() => setPhone('android')}
          >
            Android
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={phone === 'iphone'}
            className="rk-install__tab rk-install__tab--2"
            onClick={() => setPhone('iphone')}
          >
            iPhone
          </button>
          <div className={`rk-install__indicator ${phone === 'iphone' ? 'is-2' : ''}`} />
        </div>

        <div className="rk-install__benefits">
          <span>{t('install.how')}</span>
          <ul>
            {steps.map((s) => (
              <li key={s}>
                <Check />
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rk-install__footer">
          <span className="rk-install__price">
            <sup>RM</sup>0<sub>{t('install.free')}</sub>
          </span>
          {available && phone === 'android' ? (
            <button type="button" className="rk-install__btn" onClick={() => void install()}>
              {t('btn.installApp')}
            </button>
          ) : onPage ? null : (
            <button type="button" className="rk-install__btn" onClick={hide}>
              {t('install.gotIt')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
