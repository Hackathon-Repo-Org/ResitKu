// L9 · normalise and validate (FUNC-036, §8.8.10). Pure TypeScript.
// Never invent a value: every null stays null.

import type { AiField, Category, NormalisedSuggestion, RawSuggestion } from './types.ts';
import { PROMPT_VERSION } from './prompt.ts';

const CATEGORIES: Category[] = ['bahan_mentah', 'pembungkusan', 'lain_lain'];

export function normaliseSuggestion(raw: RawSuggestion, todayIso: string): NormalisedSuggestion {
  const supplier = normaliseSupplier(raw.supplier);
  const date = normaliseDate(raw.date, todayIso);
  const totalSen = normaliseMoney(raw.total);
  const taxSenRaw = normaliseMoney(raw.tax);
  // tax must be ≤ total, else null
  const taxSen =
    taxSenRaw !== null && totalSen !== null && taxSenRaw > totalSen ? null : taxSenRaw;
  const itemsSumSen = normaliseMoney(raw.items_sum);

  const category =
    raw.category !== null && (CATEGORIES as string[]).includes(raw.category)
      ? (raw.category as Category)
      : null;

  const mismatch =
    itemsSumSen !== null && totalSen !== null && Math.abs(itemsSumSen - totalSen) > 5; // RM0.05

  const missing: AiField[] = [];
  if (supplier === null) missing.push('supplier');
  if (date === null) missing.push('date');
  if (totalSen === null) missing.push('total');

  return {
    supplier,
    date,
    totalSen,
    taxSen,
    category,
    mismatch,
    missing,
    promptVersion: PROMPT_VERSION,
  };
}

function normaliseSupplier(v: string | null): string | null {
  if (v === null) return null;
  const trimmed = v.trim().replace(/\s+/g, ' ');
  if (trimmed === '') return null;
  return trimmed.slice(0, 80); // keep original casing and language (BR-06)
}

function normaliseDate(v: string | null, todayIso: string): string | null {
  if (v === null) return null;
  const s = v.trim();
  let y: number, m: number, d: number;

  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const dmy = s.match(/^(\d{1,2})[/ -](\d{1,2})[/ -](\d{4})$/);
  const dmy2 = s.match(/^(\d{1,2})[/ -](\d{1,2})[/ -](\d{2})$/);

  if (iso) {
    y = Number(iso[1]);
    m = Number(iso[2]);
    d = Number(iso[3]);
  } else if (dmy) {
    d = Number(dmy[1]);
    m = Number(dmy[2]);
    y = Number(dmy[3]);
  } else if (dmy2) {
    d = Number(dmy2[1]);
    m = Number(dmy2[2]);
    y = 2000 + Number(dmy2[3]); // YY → 20YY
  } else {
    return null;
  }

  const isoOut = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  // real calendar date?
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    return null;
  }
  if (isoOut < '2000-01-01' || isoOut > todayIso) return null;
  return isoOut;
}

function normaliseMoney(v: string | null): number | null {
  if (v === null) return null;
  let s = v.trim();
  if (s === '') return null;

  // strip RM, spaces
  s = s.replace(/RM/gi, '').replace(/\s/g, '');

  // FQ-072(d) §8.8.10 "never invent": a comma is a decimal ONLY when it is the
  // single separator with exactly 2 digits after ("87,40"). "87,4" (1 digit) or
  // misplaced groups ("1,2,3.5") are NOT inventable → null (the model misread).
  const commaMatches = s.match(/,/g);
  if (commaMatches) {
    if (commaMatches.length === 1 && /^\d{1,7},\d{2}$/.test(s)) {
      s = s.replace(',', '.');
    } else if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(s)) {
      // strict thousands groups only
      s = s.replace(/,/g, '');
    } else {
      return null;
    }
  }
  s = s.replace(/,/g, '');

  if (!/^\d{1,7}(\.\d{1,2})?$/.test(s)) return null;
  const sen = Math.round(parseFloat(s) * 100);
  if (!Number.isSafeInteger(sen)) return null;
  if (sen === 0) return null; // a zero total is almost always a misread
  return sen;
}
