// TASK-040 · FEAT-016 · REQ-039: BM/EN toggle, saved in localStorage, default BM.
// Rerenders every mounted screen via useLang's subscription.
// Styled as a single segmented pill: the green selection sits on whichever
// language is active (user request, 2026-12-05).

import { useLang } from '../i18n';

export function LangSwitch() {
  const [lang, setLang] = useLang();
  return (
    <div className="lang-switch" role="group" aria-label="BM / EN">
      {/* Sliding highlight: translateX moves it under the active side */}
      <span
        className={`lang-switch-thumb ${lang === 'en' ? 'lang-switch-thumb--en' : ''}`}
        aria-hidden="true"
      />
      <button
        className={`lang-switch-btn ${lang === 'ms' ? 'active' : ''}`}
        onClick={() => setLang('ms')}
        aria-pressed={lang === 'ms'}
      >
        BM
      </button>
      <button
        className={`lang-switch-btn ${lang === 'en' ? 'active' : ''}`}
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
      >
        EN
      </button>
    </div>
  );
}
