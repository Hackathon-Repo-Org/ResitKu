// FQ-087 screen test · S11 shows one row per category with the cat.* label (or
// label.noCategory) and the right formatMoney amounts.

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

function summary(): RecordsSummary {
  return {
    salesSen: 0,
    expenseSen: 1934, // 12.34 + 7.00 = 19.34
    receiptCount: 3, noTotalCount: 0, netSen: -1934,
    topSellers: [],
    byCategory: [
      { category: 'bahan_mentah', totalSen: 1234, count: 1 },
      { category: 'lain_lain', totalSen: 700, count: 1 },
    ],
    items: [],
  };
}

beforeEach(() => {
  cleanup();
  getRecordsSummaryMock.mockReset();
  getRecordsSummaryMock.mockResolvedValue({ ok: true, data: summary() });
});

describe('FQ-087: the spending-by-category section on S11', () => {
  it('shows one row per category with the cat.* label and the right amount', async () => {
    render(
      <MemoryRouter>
        <S11Records />
      </MemoryRouter>,
    );
    expect(await screen.findByText(t('label.spendingByCategory'))).toBeTruthy();
    expect(screen.getByText(t('cat.bahan_mentah'))).toBeTruthy();
    expect(screen.getByText('RM12.34')).toBeTruthy();
    expect(screen.getByText(t('cat.lain_lain'))).toBeTruthy();
    expect(screen.getByText('RM7.00')).toBeTruthy();
  });

  it('an empty group (count 0) is skipped — no label.noCategory row here', async () => {
    render(
      <MemoryRouter>
        <S11Records />
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.getByText(t('label.spendingByCategory'))).toBeTruthy());
    expect(screen.queryByText(t('label.noCategory'))).toBeNull();
  });

  it('a null-category group shows label.noCategory', async () => {
    getRecordsSummaryMock.mockResolvedValue({
      ok: true,
      data: {
        ...summary(),
        byCategory: [{ category: null, totalSen: 500, count: 1 }],
      },
    });
    render(
      <MemoryRouter>
        <S11Records />
      </MemoryRouter>,
    );
    expect(await screen.findByText(t('label.noCategory'))).toBeTruthy();
    expect(screen.getByText('RM5.00')).toBeTruthy();
  });
});
