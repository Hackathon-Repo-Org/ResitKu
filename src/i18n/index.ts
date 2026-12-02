// FUNC-025: t(key, vars?) from the current language dictionary.
// Default 'ms' (provisional, ISS-003). Missing key → show the key itself and log a warning.
// TASK-040: setLang notifies subscribers so mounted screens re-render with the
// new language immediately (used by the S03/S13 switch, saved in localStorage).

import { useEffect, useState } from 'react';
import { en } from './en';
import { ms } from './ms';

export type Lang = 'ms' | 'en';

const dictionaries: Record<Lang, Record<string, string>> = { ms, en };

const LANG_KEY = 'resitku:lang';
const listeners = new Set<() => void>();

export function getLang(): Lang {
  const saved = localStorage.getItem(LANG_KEY);
  return saved === 'en' ? 'en' : 'ms';
}

export function setLang(lang: Lang): void {
  localStorage.setItem(LANG_KEY, lang);
  listeners.forEach((fn) => fn());
}

export function t(key: string, vars?: Record<string, string | number>): string {
  const dict = dictionaries[getLang()];
  const value = dict[key];
  if (value === undefined) {
    console.warn(`i18n: missing key "${key}" in ${getLang()}`);
    return key;
  }
  if (!vars) return value;
  return Object.entries(vars).reduce(
    (text, [name, v]) => text.replaceAll(`{${name}}`, String(v)),
    value,
  );
}

// Re-render hook: components using t() subscribe so a language switch
// updates them without a page reload (FEAT-016, TEST-040).
export function useLang(): [Lang, (l: Lang) => void] {
  const [lang, setLangState] = useState<Lang>(getLang);
  useEffect(() => {
    const fn = () => setLangState(getLang());
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return [
    lang,
    (l: Lang) => {
      setLang(l);
      setLangState(l);
    },
  ];
}
