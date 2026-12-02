// TASK-040 · FEAT-016 · REQ-039: BM/EN toggle, saved in localStorage, default BM.
// Rerenders every mounted screen via useLang's subscription.

import { useLang } from '../i18n';

export function LangSwitch() {
  const [lang, setLang] = useLang();
  return (
    <div className="row">
      <button
        className={`chip ${lang === 'ms' ? 'active' : ''}`}
        onClick={() => setLang('ms')}
        aria-pressed={lang === 'ms'}
      >
        BM
      </button>
      <button
        className={`chip ${lang === 'en' ? 'active' : ''}`}
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
      >
        EN
      </button>
    </div>
  );
}
