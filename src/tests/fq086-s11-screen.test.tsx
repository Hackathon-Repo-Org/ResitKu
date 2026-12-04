// FQ-086 screen test · S11 shows the best-sellers section with name, soldQty
// and total; hidden with no item sales; the daily-total hint shows when the
// period has one.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: { getSession: vi.fn(async () => ({ data: { session: { user: { id: 'u1' } } } })) },
    from: vi.fn(),
  },
  sessionUserId: vi.fn(async () => 'u1'),
}));

const getRecordsSummaryMock = vi.fn();
vi.mock('../api/records', async (importOriginal) => {
  const orig = await importOriginal<typeof import('../api/records')>();
  return {
    ...orig,
    getRecordsSummary: ((...a: unknown[]) => getRecordsSummaryMock(...(a as []))) as typeof orig.getRecordsSummary,
  };
});

import { S11Records } from '../screens/S11Records';
import { t } from '../i18n';
import type { RecordsSummary } from '../api/records';

function summaryWith(kinds: Array<'item' | 'daily_total'>): RecordsSummary {
  const hasItems = kinds.length > 0;
  return {
    salesSen: 0, expenseSen: 0, receiptCount: 0, noTotalCount: 0, netSen: 0,
    topSellers: hasItems
      ? [
          { name: 'Kek Lapis', qty: 4, totalSen: 4800 },
          { name: 'Puding', qty: 2, totalSen: 600 },
        ]
      : [],
    byCategory: [],
    items: kinds.map((kind, i) => ({
      type: 'sale' as const,
      row: {
        id: `s${i}`, user_id: 'u1', sale_date: '2026-12-04', kind,
        dessert_id: null, item_name: 'Kek Lapis', unit_price_sen: 100,
        quantity: 1, discount_sen: null, total_sen: 100, version: 1,
        created_at: 'x',
      },
    })),
  };
}

beforeEach(() => {
  cleanup();
  getRecordsSummaryMock.mockReset();
});

describe('FQ-086: the best-sellers section on S11', () => {
  it('item sales → the section shows name, label.soldQty and the total', async () => {
    getRecordsSummaryMock.mockResolvedValue({
      ok: true,
      data: summaryWith(['item']),
    });
    render(
      <MemoryRouter>
        <S11Records />
      </MemoryRouter>,
    );
    expect(await screen.findByText(t('label.topSellers'))).toBeTruthy();
    // the name appears in both the best-sellers row and the items list below
    expect(screen.getAllByText('Kek Lapis').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(t('label.soldQty', { n: 4 }))).toBeTruthy();
    expect(screen.getByText('RM48.00')).toBeTruthy();
    expect(screen.getAllByText('Puding').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(t('label.soldQty', { n: 2 }))).toBeTruthy();
  });

  it('no item sales → no label.topSellers section', async () => {
    getRecordsSummaryMock.mockResolvedValue({ ok: true, data: summaryWith([]) });
    render(
      <MemoryRouter>
        <S11Records />
      </MemoryRouter>,
    );
    await waitFor(() => expect(getRecordsSummaryMock).toHaveBeenCalled());
    expect(screen.queryByText(t('label.topSellers'))).toBeNull();
  });

  it('a daily-total sale in the period → hint.dailyTotalNotInTopSellers shows', async () => {
    getRecordsSummaryMock.mockResolvedValue({
      ok: true,
      data: summaryWith(['daily_total']),
    });
    render(
      <MemoryRouter>
        <S11Records />
      </MemoryRouter>,
    );
    expect(await screen.findByText(t('label.topSellers'))).toBeTruthy();
    expect(screen.getByText(t('hint.dailyTotalNotInTopSellers'))).toBeTruthy();
  });
});
