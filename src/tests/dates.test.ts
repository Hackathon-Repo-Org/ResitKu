// TASK-010 acceptance: week range for a Sunday and a Monday; MYT date at 23:30 UTC.

import { describe, expect, it } from 'vitest';
import { formatDate, todayMYT, weekRangeMYT, mytDayWindow, monthRangeMYT } from '../lib/dates';
import { rangeFor } from '../api/records';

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

// FQ-088: rangeFor with an offset — earlier periods, pure date math, MYT.
describe('FQ-088: rangeFor(kind, offset)', () => {
  it('previous day across a month end', () => {
    // 1 Dec 2026 MYT, offset -1 → 30 Nov
    const now = new Date('2026-11-30T17:30:00Z'); // 1 Dec 01:30 MYT
    expect(rangeFor('today', -1, now)).toEqual({ start: '2026-11-30', end: '2026-11-30' });
  });

  it('previous week across a year end (Mon–Sun)', () => {
    // Thu 1 Jan 2026 MYT; its week is Mon 29 Dec – Sun 4 Jan; offset -1 → Mon 22 Dec – Sun 28 Dec 2025
    const now = new Date('2025-12-31T18:00:00Z'); // 1 Jan 02:00 MYT
    expect(rangeFor('week', -1, now)).toEqual({ start: '2025-12-22', end: '2025-12-28' });
  });

  it('previous month from 31 March → February (28 days, non-leap 2027)', () => {
    const now = new Date('2027-03-30T18:00:00Z'); // 31 Mar 02:00 MYT
    expect(rangeFor('month', -1, now)).toEqual({ start: '2027-02-01', end: '2027-02-28' });
  });

  it('previous month from 31 March 2028 → February (29 days, leap year)', () => {
    const now = new Date('2028-03-30T18:00:00Z'); // 31 Mar 02:00 MYT (2028 leap)
    expect(rangeFor('month', -1, now)).toEqual({ start: '2028-02-01', end: '2028-02-29' });
  });

  it('January offset -1 → December of the year before', () => {
    const now = new Date('2027-01-15T02:00:00Z'); // 15 Jan 10:00 MYT
    expect(rangeFor('month', -1, now)).toEqual({ start: '2026-12-01', end: '2026-12-31' });
  });

  it('FQ-088 rework: offset 0 on the 1st before 08:00 MYT stays in the new month', () => {
    // reproduction: 2027-01-31T18:00Z = 1 Feb 02:00 MYT — the old code showed
    // January because it read getUTCMonth() of the instant
    const now = new Date('2027-01-31T18:00:00Z');
    expect(rangeFor('month', 0, now)).toEqual({ start: '2027-02-01', end: '2027-02-28' });
    expect(rangeFor('month', -1, now)).toEqual({ start: '2027-01-01', end: '2027-01-31' });
  });

  it('offset 0 is the current period', () => {
    const now = new Date('2026-12-04T02:00:00Z');
    expect(rangeFor('month', 0, now)).toEqual({ start: '2026-12-01', end: '2026-12-31' });
    expect(rangeFor('today', 0, now)).toEqual({ start: '2026-12-04', end: '2026-12-04' });
  });
});
