// TASK-011 acceptance: both files have identical key sets; no "untung"/"profit" anywhere.
// FUNC-025: t() interpolates {vars}; missing key returns the key and warns.

import { describe, expect, it, beforeEach, vi } from 'vitest';
import { en } from '../i18n/en';
import { ms } from '../i18n/ms';
import { setLang, t } from '../i18n/index';

describe('i18n dictionaries (TASK-011)', () => {
  it('ms and en have identical key sets', () => {
    expect(Object.keys(ms).sort()).toEqual(Object.keys(en).sort());
  });

  it('no empty values in either dictionary', () => {
    for (const [k, v] of Object.entries(ms)) expect(v.length, `ms.${k}`).toBeGreaterThan(0);
    for (const [k, v] of Object.entries(en)) expect(v.length, `en.${k}`).toBeGreaterThan(0);
  });

  it('never uses "untung" or "profit" (REQ-024)', () => {
    const all = Object.values(ms).join(' ') + ' ' + Object.values(en).join(' ');
    expect(all.toLowerCase()).not.toContain('untung');
    expect(all.toLowerCase()).not.toContain('profit');
  });
});

describe('t() (FUNC-025)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('interpolates {n} in msg.noTotalCount', () => {
    setLang('ms');
    expect(t('msg.noTotalCount', { n: 3 })).toBe('3 resit tiada jumlah, tidak dikira');
    setLang('en');
    expect(t('msg.noTotalCount', { n: 3 })).toBe('3 receipts have no total, not counted');
  });

  it('label.todayCount interpolates both vars', () => {
    setLang('ms');
    expect(t('label.todayCount', { r: 2, s: 5 })).toBe('2 resit · 5 jualan');
  });

  it('returns the key itself and warns when the key is missing', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(t('msg.doesNotExist')).toBe('msg.doesNotExist');
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('defaults to BM (ISS-003 provisional)', () => {
    expect(t('btn.save')).toBe('Simpan');
  });
});
