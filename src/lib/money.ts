// FUNC-026: money as integer sen everywhere (REQ-049). No floats in storage or sums.

export type MoneyResult = { ok: true; sen: number } | { ok: false };

const MONEY_RE = /^\d{1,7}(\.\d{1,2})?$/;

/**
 * Parse user-entered money text into integer sen.
 * Strips spaces and commas first; "87.4" → 8740, "1,234.50" → 123450.
 * Negative, empty or malformed input → { ok: false }.
 * Money is never negative (REQ-020); RM0.00 is allowed (ISS-020).
 */
export function parseMoney(text: string): MoneyResult {
  // FQ-072(d): spaces are stripped; commas are ONLY valid as thousands groups
  // ("1,2,3.5" is refused, not silently read as RM123.50).
  const cleaned = text.replace(/\s/g, '').replace(/^(\d{1,3}(,\d{3})*(\.\d{1,2})?|\d+(\.\d{1,2})?)$/, (m) => m.replace(/,/g, ''));
  if (!cleaned || /,/.test(cleaned)) return { ok: false };
  if (!MONEY_RE.test(cleaned)) return { ok: false };
  const sen = Math.round(parseFloat(cleaned) * 100);
  if (!Number.isSafeInteger(sen) || sen < 0) return { ok: false };
  return { ok: true, sen };
}

/** 8740 → "RM87.40" (thousand separator, always 2 decimals — §13.2). */
export function formatMoney(sen: number): string {
  const sign = sen < 0 ? '-' : '';
  const abs = Math.abs(Math.trunc(sen));
  const rm = Math.floor(abs / 100);
  const s = abs % 100;
  return `${sign}RM${rm.toLocaleString('en-MY')}.${String(s).padStart(2, '0')}`;
}

/** Integer sum of sen values (TEST-053: 10 + 20 sen = 30 sen exactly). */
export function sumSen(values: number[]): number {
  return values.reduce((a, b) => a + Math.trunc(b), 0);
}
