// FQ-088 · S11 period navigation screen test:
// ◀ loads the previous range (assert the getRecordsSummary argument),
// ▶ is disabled at offset 0, a tab change resets to the current period.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const getRecordsSummaryMock = vi.fn();

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: { getSession: vi.fn(async () => ({ data: { session: { user: { id: 'u1' } } } })) },
    from: vi.fn(),
  },
  sessionUserId: vi.fn(async () => 'u1'),
}));

vi.mock('../api/records', async (importOriginal) => {
  const orig = await importOriginal<typeof import('../api/records')>();
  return {
    ...orig,
    getRecordsSummary: ((...a: unknown[]) => getRecordsSummaryMock(...(a as []))) as typeof orig.getRecordsSummary,
  };
});

import { S11Records } from '../screens/S11Records';
import { t } from '../i18n';

function emptySummary() {
  return {
    salesSen: 0, expenseSen: 0, receiptCount: 0, noTotalCount: 0, netSen: 0,
    topSellers: [], byCategory: [], items: [],
  } as Parameters<typeof getRecordsSummaryMock.mock.results[0]['value']>[0] as never;
}

beforeEach(() => {
  cleanup();
  getRecordsSummaryMock.mockReset();
  getRecordsSummaryMock.mockResolvedValue({ ok: true, data: emptySummary() });
});

describe('FQ-088: S11 period navigation', () => {
  it('◀ loads the previous range (getRecordsSummary gets the shifted range)', async () => {
    render(
      <MemoryRouter>
        <S11Records />
      </MemoryRouter>,
    );
    await waitFor(() => expect(getRecordsSummaryMock.mock.calls.length).toBeGreaterThanOrEqual(1)); // chart adds calls on week/month
    const firstArg = getRecordsSummaryMock.mock.calls[0][0] as { start: string };
    const currentDate = firstArg.start; // today (mocked env date)

    fireEvent.click(screen.getByRole('button', { name: t('btn.prevPeriod') }));
    await waitFor(() => expect(getRecordsSummaryMock.mock.calls.length).toBeGreaterThanOrEqual(2));
    const prevArg = getRecordsSummaryMock.mock.calls[1][0] as { start: string; end: string };
    // one day earlier than the current period
    const expected = new Date(currentDate + 'T00:00:00Z');
    expected.setUTCDate(expected.getUTCDate() - 1);
    expect(prevArg.start).toBe(expected.toISOString().slice(0, 10));
    expect(prevArg.end).toBe(prevArg.start);
  });

  it('▶ is disabled at offset 0 (no future periods) and enables after ◀', async () => {
    render(
      <MemoryRouter>
        <S11Records />
      </MemoryRouter>,
    );
    const next = (await screen.findByRole('button', { name: t('btn.nextPeriod') })) as HTMLButtonElement;
    expect(next.disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: t('btn.prevPeriod') }));
    await waitFor(() => expect(getRecordsSummaryMock).toHaveBeenCalledTimes(2));
    expect((screen.getByRole('button', { name: t('btn.nextPeriod') }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('a tab change resets to the current period', async () => {
    render(
      <MemoryRouter>
        <S11Records />
      </MemoryRouter>,
    );
    await waitFor(() => expect(getRecordsSummaryMock).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: t('btn.prevPeriod') }));
    await waitFor(() => expect(getRecordsSummaryMock).toHaveBeenCalledTimes(2));

    fireEvent.click(screen.getByRole('button', { name: t('tab.thisWeek') }));
    await waitFor(() => expect(getRecordsSummaryMock.mock.calls.length).toBeGreaterThanOrEqual(3));
    // FEAT-033: the chart fires extra calls; take the LAST call (the visible period)
    const arg = getRecordsSummaryMock.mock.calls[getRecordsSummaryMock.mock.calls.length - 1][0] as { start: string; end: string };
    // the week range shown is the CURRENT week (offset reset): end is today or later
    const today = new Date().toISOString().slice(0, 10);
    expect(arg.end >= today).toBe(true);
    // and ▶ is disabled again
    expect((screen.getByRole('button', { name: t('btn.nextPeriod') }) as HTMLButtonElement).disabled).toBe(true);
  });
});
