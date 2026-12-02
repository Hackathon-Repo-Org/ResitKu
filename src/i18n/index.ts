// FUNC-025: t(key, vars?) from the current language dictionary.
// Default 'ms' (provisional, ISS-003). Missing key → show the key itself and log a warning.

import { en } from './en';
import { ms } from './ms';

export type Lang = 'ms' | 'en';

const dictionaries: Record<Lang, Record<string, string>> = { ms, en };

const LANG_KEY = 'resitku:lang';

export function getLang(): Lang {
  const saved = localStorage.getItem(LANG_KEY);
  return saved === 'en' ? 'en' : 'ms';
}

export function setLang(lang: Lang): void {
  localStorage.setItem(LANG_KEY, lang);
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
