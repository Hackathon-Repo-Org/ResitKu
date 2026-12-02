// TASK-010 acceptance: week range for a Sunday and a Monday; MYT date at 23:30 UTC.

import { describe, expect, it } from 'vitest';
import { formatDate, todayMYT, weekRangeMYT, mytDayWindow, monthRangeMYT } from '../lib/dates';

describe('todayMYT (FUNC-027)', () => {
  it('23:30 UTC is the next day in MYT (UTC+8)', () => {
    // 2 Dec 2026 23:30 UTC = 3 Dec 2026 07:30 MYT
    expect(todayMYT(new Date('2026-12-02T23:30:00Z'))).toBe('2026-12-03');
  });

  it('15:00 UTC is the same day in MYT', () => {
    expect(todayMYT(new Date('2026-12-02T15:00:00Z'))).toBe('2026-12-02');
  });

  it('16:00 UTC on 31 Dec rolls into the new year in MYT', () => {
    expect(todayMYT(new Date('2026-12-31T16:30:00Z'))).toBe('2027-01-01');
  });
});

describe('weekRangeMYT — Monday to Sunday (ISS-014)', () => {
  it('a Sunday belongs to the week that started 6 days earlier', () => {
    // 6 Dec 2026 is a Sunday. Its week: Mon 30 Nov – Sun 6 Dec.
    expect(weekRangeMYT(new Date('2026-12-06T03:00:00Z'))).toEqual({
      start: '2026-11-30',
      end: '2026-12-06',
    });
  });

  it('a Monday starts a new week', () => {
    // 7 Dec 2026 is a Monday.
    expect(weekRangeMYT(new Date('2026-12-07T03:00:00Z'))).toEqual({
      start: '2026-12-07',
      end: '2026-12-13',
    });
  });

  it('a mid-week Wednesday maps to that Monday and Sunday', () => {
    // 2 Dec 2026 is a Wednesday.
    expect(weekRangeMYT(new Date('2026-12-02T03:00:00Z'))).toEqual({
      start: '2026-11-30',
      end: '2026-12-06',
    });
  });
});

describe('monthRangeMYT', () => {
  it('December 2026', () => {
    expect(monthRangeMYT(new Date('2026-12-15T10:00:00Z'))).toEqual({
      start: '2026-12-01',
      end: '2026-12-31',
    });
  });
});

describe('formatDate', () => {
  it('shows DD/MM/YYYY', () => expect(formatDate('2026-12-02')).toBe('02/12/2026'));
});

describe('mytDayWindow', () => {
  it('covers the MYT calendar day in UTC timestamps', () => {
    const w = mytDayWindow('2026-12-02');
    expect(w.startUTC).toBe('2026-12-01T16:00:00.000Z'); // midnight MYT
    expect(w.endUTC).toBe('2026-12-02T15:59:59.999Z'); // last instant of the day MYT
  });
});
