// TASK-010 acceptance: "87.4"→8740, "1,234.50"→123450, "-1"/"abc"/"1.234" rejected,
// 8740→"RM87.40"; TEST-053: 0.10 + 0.20 = RM0.30 exactly.

import { describe, expect, it } from 'vitest';
import { formatMoney, parseMoney, sumSen } from '../lib/money';

// FQ-072(d): commas are ONLY thousands groups — misplaced commas are refused
describe('FQ-072(d): parseMoney comma rules', () => {
  it('refuses misplaced commas', () => {
    expect(parseMoney('1,2,3.5').ok).toBe(false);
    expect(parseMoney('1,2,3').ok).toBe(false);
    expect(parseMoney('12,34').ok).toBe(false);
  });
  it('accepts proper thousands groups', () => {
    expect(parseMoney('1,234.50')).toEqual({ ok: true, sen: 123450 });
    expect(parseMoney('1,234,567.89')).toEqual({ ok: true, sen: 123456789 });
  });
});

describe('parseMoney (FUNC-026)', () => {
  it.each([
    ['87.4', 8740],
    ['87.40', 8740],
    ['1,234.50', 123450],
    [' 12 ', 1200],
    ['0', 0],
    ['0.00', 0],
    ['1234567.89', 123456789],
    ['5', 500],
  ])('parses %s → %d sen', (text, sen) => {
    expect(parseMoney(text)).toEqual({ ok: true, sen });
  });

  // Note: "1,23,45" is accepted (commas stripped → "12345") — FUNC-026 strips commas
  // before validating, matching the spec's strip-then-match order.
  it.each(['-1', 'abc', '1.234', '', '12.3.4', '12345678', '¥10'])(
    'rejects %s',
    (text) => {
      expect(parseMoney(text).ok).toBe(false);
    },
  );
});

describe('formatMoney (FUNC-026)', () => {
  it('8740 → RM87.40', () => expect(formatMoney(8740)).toBe('RM87.40'));
  it('30 → RM0.30', () => expect(formatMoney(30)).toBe('RM0.30'));
  it('0 → RM0.00', () => expect(formatMoney(0)).toBe('RM0.00'));
  it('123450 → RM1,234.50', () => expect(formatMoney(123450)).toBe('RM1,234.50'));
});

describe('sumSen (TEST-053)', () => {
  it('0.10 + 0.20 = RM0.30 exactly (no float drift)', () => {
    const a = parseMoney('0.10');
    const b = parseMoney('0.20');
    if (!a.ok || !b.ok) throw new Error('parse failed');
    expect(formatMoney(sumSen([a.sen, b.sen]))).toBe('RM0.30');
  });
});
