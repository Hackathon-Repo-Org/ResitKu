// TASK-047 step 1 · unit tests for the pure _shared layers (§8.8.13 fixture list).
// No network, no Deno APIs — these files are plain TypeScript.

import { describe, expect, it } from 'vitest';
import { parseModelOutput } from '../../supabase/functions/_shared/parse.ts';
import { normaliseSuggestion } from '../../supabase/functions/_shared/normalise.ts';
import { PROMPT_V1, PROMPT_VERSION } from '../../supabase/functions/_shared/prompt.ts';
import { FIXTURES, fixtureForHash, fallbackHash, fixtureForImageHash, KNOWN_IMAGE_FIXTURES } from '../../supabase/functions/_shared/mock.ts';

const TODAY = '2026-12-02';

describe('L7 prompt (§8.8.8)', () => {
  it('system prompt: JSON only, copy exactly, null when unclear', () => {
    expect(PROMPT_V1.system).toContain('JSON only');
    expect(PROMPT_V1.system).toContain('do not translate');
    expect(PROMPT_VERSION).toBe('v1');
  });
  it('user prompt contains the schema keys and no forbidden fields', () => {
    for (const k of ['supplier', 'date', 'total', 'tax', 'category', 'items_sum']) {
      expect(PROMPT_V1.user).toContain(k);
    }
    for (const banned of ['IC', 'bank', 'buyer', 'TIN']) {
      expect(PROMPT_V1.user).not.toContain(banned);
    }
  });
});

describe('L8 parseModelOutput (FUNC-035, §8.8.9)', () => {
  it('parses clean JSON', () => {
    const r = parseModelOutput(FIXTURES[0].reply);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data.supplier).toBe('Kedai Bahan Contoh');
  });
  it('parses JSON in code fences', () => {
    const r = parseModelOutput(FIXTURES[1].reply);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data.total).toBe('150.00');
  });
  it('parses JSON with text before it', () => {
    const r = parseModelOutput(FIXTURES[2].reply);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data.category).toBe('pembungkusan');
  });
  it('rejects invalid JSON with PARSE_FAILED', () => {
    expect(parseModelOutput(FIXTURES[3].reply)).toEqual({ ok: false, error: 'PARSE_FAILED' });
    expect(parseModelOutput('')).toEqual({ ok: false, error: 'PARSE_FAILED' });
    expect(parseModelOutput('no braces here')).toEqual({ ok: false, error: 'PARSE_FAILED' });
    expect(parseModelOutput('{ "supplier": "x"')).toEqual({ ok: false, error: 'PARSE_FAILED' });
  });
  it('ignores extra keys and converts numbers to strings', () => {
    const r = parseModelOutput('{"supplier":"X","extra":"drop me","total":12.5,"junk":[1,2]}');
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data.supplier).toBe('X');
      expect(r.data.total).toBe('12.5');
      expect((r.data as Record<string, unknown>).extra).toBeUndefined();
    }
  });
});

describe('L9 normaliseSuggestion (FUNC-036, §8.8.10)', () => {
  it('keeps supplier trimmed, ≤80 chars, original casing', () => {
    const r = normaliseSuggestion(
      { supplier: '  Kedai   ALI  ', date: null, total: null, tax: null, category: null, items_sum: null },
      TODAY,
    );
    expect(r.supplier).toBe('Kedai ALI');
    expect(r.missing).not.toContain('supplier');
    const long = normaliseSuggestion(
      { supplier: 'A'.repeat(100), date: null, total: null, tax: null, category: null, items_sum: null },
      TODAY,
    );
    expect(long.supplier?.length).toBe(80);
  });
  it('accepts YYYY-MM-DD, DD/MM/YYYY and DD-MM-YY (→20YY)', () => {
    for (const date of ['2026-11-28', '28/11/2026', '28-11-26']) {
      const r = normaliseSuggestion(
        { supplier: null, date, total: null, tax: null, category: null, items_sum: null },
        TODAY,
      );
      expect(r.date, date).toBe('2026-11-28');
    }
  });
  it('nulls future dates, pre-2000 dates and impossible dates', () => {
    for (const date of ['2027-01-01', '1999-12-31', '31/02/2026', '32/13/2026']) {
      const r = normaliseSuggestion(
        { supplier: null, date, total: null, tax: null, category: null, items_sum: null },
        TODAY,
      );
      expect(r.date, date).toBeNull();
    }
  });
  it('money: RM prefix, thousand separators and comma decimal', () => {
    const mk = (total: string) =>
      normaliseSuggestion(
        { supplier: null, date: null, total, tax: null, category: null, items_sum: null },
        TODAY,
      ).totalSen;
    expect(mk('87.40')).toBe(8740);
    expect(mk('RM 1,234.50')).toBe(123450);
    expect(mk('87,40')).toBe(8740); // single comma, 2 digits → decimal
    expect(mk('87,4')).toBeNull(); // FQ-072(d): 1 digit after the comma is a misread, never RM874
    expect(mk('1,2,3.5')).toBeNull(); // misplaced groups are not inventable
    expect(mk('0.00')).toBeNull(); // zero → null
    expect(mk('-5.00')).toBeNull();
    expect(mk('abc')).toBeNull();
  });
  it('tax ≤ total, else null', () => {
    const r = normaliseSuggestion(
      { supplier: null, date: null, total: '5.00', tax: '7.50', category: null, items_sum: null },
      TODAY,
    );
    expect(r.taxSen).toBeNull();
    const ok = normaliseSuggestion(
      { supplier: null, date: null, total: '15.00', tax: '6.00', category: null, items_sum: null },
      TODAY,
    );
    expect(ok.taxSen).toBe(600);
  });
  it('category must be one of the three values', () => {
    const bad = normaliseSuggestion(
      { supplier: null, date: null, total: null, tax: null, category: 'makanan', items_sum: null },
      TODAY,
    );
    expect(bad.category).toBeNull();
    const good = normaliseSuggestion(
      { supplier: null, date: null, total: null, tax: null, category: 'lain_lain', items_sum: null },
      TODAY,
    );
    expect(good.category).toBe('lain_lain');
  });
  it('mismatch when items_sum and total differ by more than RM0.05', () => {
    const r = normaliseSuggestion(
      { supplier: null, date: null, total: '20.00', tax: null, category: null, items_sum: '19.20' },
      TODAY,
    );
    expect(r.mismatch).toBe(true);
    const ok = normaliseSuggestion(
      { supplier: null, date: null, total: '20.00', tax: null, category: null, items_sum: '20.04' },
      TODAY,
    );
    expect(ok.mismatch).toBe(false); // RM0.04 ≤ RM0.05
  });
  it('missing lists exactly the null fields among supplier/date/total', () => {
    const r = normaliseSuggestion(
      { supplier: null, date: '2026-11-01', total: null, tax: null, category: null, items_sum: null },
      TODAY,
    );
    expect(r.missing).toEqual(['supplier', 'total']);
  });
  it('all nulls stay null; nothing is invented', () => {
    const r = normaliseSuggestion(FIXTURES[11].reply ? JSON.parse(FIXTURES[11].reply) : null, TODAY);
    expect(r.supplier).toBeNull();
    expect(r.date).toBeNull();
    expect(r.totalSen).toBeNull();
    expect(r.missing).toEqual(['supplier', 'date', 'total']);
  });
  it('returns the prompt version', () => {
    const r = normaliseSuggestion(
      { supplier: null, date: null, total: null, tax: null, category: null, items_sum: null },
      TODAY,
    );
    expect(r.promptVersion).toBe('v1');
  });
});

describe('L12 mock mode (§8.8.13)', () => {
  it('FQ-070: a KNOWN image hash maps to its fixture; an UNKNOWN hash gets the default', () => {
    const knownHash = Object.keys(KNOWN_IMAGE_FIXTURES)[0];
    expect(fixtureForImageHash(knownHash)).toBe(FIXTURES[KNOWN_IMAGE_FIXTURES[knownHash]]);
    // any other image → the clean default fixture (no random PARSE_FAILED)
    expect(fixtureForImageHash('deadbeef'.repeat(8))).toBe(FIXTURES[0]);
    expect(fixtureForImageHash('')).toBe(FIXTURES[0]);
  });

  it('has the required fixture cases', () => {
    // clean, fenced, text-before, invalid, future date, DD/MM/YY, RM thousands,
    // comma decimal, tax>total, unknown category, mismatch, all nulls
    expect(FIXTURES.length).toBeGreaterThanOrEqual(12);
  });
  it('same hash → same fixture (stable)', () => {
    expect(fixtureForHash('deadbeef')).toEqual(fixtureForHash('deadbeef'));
  });
  it('fallbackHash is deterministic and hex-ish', () => {
    expect(fallbackHash('abc')).toBe(fallbackHash('abc'));
    expect(fallbackHash('abc')).toMatch(/^[0-9a-f]+$/);
  });
});
