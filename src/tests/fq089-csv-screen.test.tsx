// FQ-089 screen test · the CSV export button appears on the MONTH tab only,
// only after the summary loaded, and not on error.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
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

function okSummary(): RecordsSummary {
  return {
    salesSen: 0, expenseSen: 0, receiptCount: 1, noTotalCount: 0, netSen: 0,
    topSellers: [], byCategory: [],
    items: [{
      type: 'receipt' as const,
      row: {
        id: 'r1', user_id: 'u1', receipt_date: '2026-12-04', supplier_name: 'Kedai',
        category: null, total_sen: 500, tax_sen: null, photo_path: null,
        thumb_path: null, version: 1, created_at: 'x',
      },
    }],
  };
}

beforeEach(() => {
  cleanup();
  getRecordsSummaryMock.mockReset();
});

describe('FQ-089: the CSV export button on S11', () => {
  it('shows on the month tab after the summary loads', async () => {
    getRecordsSummaryMock.mockResolvedValue({ ok: true, data: okSummary() });
    render(
      <MemoryRouter>
        <S11Records />
      </MemoryRouter>,
    );
    // switch to the month tab
    fireEvent.click(screen.getByRole('button', { name: t('tab.thisMonth') }));
    expect(await screen.findByRole('button', { name: t('btn.exportCsv') })).toBeTruthy();
  });

  it('does NOT show on the today or week tabs', async () => {
    getRecordsSummaryMock.mockResolvedValue({ ok: true, data: okSummary() });
    render(
      <MemoryRouter>
        <S11Records />
      </MemoryRouter>,
    );
    await waitFor(() => expect(getRecordsSummaryMock).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: t('btn.exportCsv') })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: t('tab.thisWeek') }));
    await waitFor(() => expect(getRecordsSummaryMock.mock.calls.length).toBeGreaterThanOrEqual(2)); // FEAT-033 chart adds calls
    expect(screen.queryByRole('button', { name: t('btn.exportCsv') })).toBeNull();
  });

  it('does NOT show on error', async () => {
    getRecordsSummaryMock.mockResolvedValue({ ok: false, error: 'NETWORK' as const });
    render(
      <MemoryRouter>
        <S11Records />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole('button', { name: t('tab.thisMonth') }));
    expect(await screen.findByRole('button', { name: t('btn.retry') })).toBeTruthy();
    expect(screen.queryByRole('button', { name: t('btn.exportCsv') })).toBeNull();
  });

  it('is disabled when the period has no records', async () => {
    getRecordsSummaryMock.mockResolvedValue({ ok: true, data: { ...okSummary(), items: [] } });
    render(
      <MemoryRouter>
        <S11Records />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole('button', { name: t('tab.thisMonth') }));
    const btn = (await screen.findByRole('button', { name: t('btn.exportCsv') })) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
  });
});
