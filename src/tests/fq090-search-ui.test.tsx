// FQ-090 / FEAT-028 · S07 screen tests:
// - a category chip filters (the search call carries the category)
// - min > max shows err.amountRange and does NOT search
// - "no match" with a filter active shows msg.noMatch, not msg.noReceiptsYet

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const searchReceiptsMock = vi.fn();

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: { getSession: vi.fn(async () => ({ data: { session: { user: { id: 'u1' } } } })) },
    from: vi.fn(),
    storage: { from: vi.fn(() => ({ createSignedUrls: vi.fn(async () => ({ data: [], error: null })) })) },
  },
  sessionUserId: vi.fn(async () => 'u1'),
}));

vi.mock('../api/receipts', async (importOriginal) => {
  const orig = await importOriginal<typeof import('../api/receipts')>();
  return {
    ...orig,
    searchReceipts: ((...a: unknown[]) => searchReceiptsMock(...(a as []))) as typeof orig.searchReceipts,
  };
});

import { S07Find } from '../screens/S07Find';
import { t } from '../i18n';

beforeEach(() => {
  cleanup();
  localStorage.clear();
  searchReceiptsMock.mockReset();
  searchReceiptsMock.mockResolvedValue({ ok: true, data: [] });
});

function renderS07() {
  return render(
    <MemoryRouter initialEntries={['/receipts']}>
      <S07Find />
    </MemoryRouter>,
  );
}

describe('FQ-090: S07 filters and sort', () => {
  it('clicking a category chip re-searches with that category', async () => {
    renderS07();
    await waitFor(() => expect(searchReceiptsMock).toHaveBeenCalled());
    searchReceiptsMock.mockClear();

    fireEvent.click(screen.getByRole('button', { name: t('cat.bahan_mentah') }));
    await waitFor(() => expect(searchReceiptsMock).toHaveBeenCalled());
    const call = searchReceiptsMock.mock.calls[0][0] as { category?: string };
    expect(call.category).toBe('bahan_mentah');
    // the chip is pressed
    expect(screen.getByRole('button', { name: t('cat.bahan_mentah') }).getAttribute('aria-pressed')).toBe('true');
  });

  it('min > max shows err.amountRange and does not search', async () => {
    renderS07();
    await waitFor(() => expect(searchReceiptsMock).toHaveBeenCalled());
    searchReceiptsMock.mockClear();

    const minBox = screen.getByLabelText(t('field.minAmount'));
    const maxBox = screen.getByLabelText(t('field.maxAmount'));
    // fill both; the invalid range shows the error
    fireEvent.change(minBox, { target: { value: '50' } });
    fireEvent.change(maxBox, { target: { value: '10' } });
    expect(await screen.findByText(t('err.amountRange'))).toBeTruthy();

    // while the range is invalid there is NO search (clear after the error is
    // shown, then re-render — nothing new fires)
    searchReceiptsMock.mockClear();
    fireEvent.click(screen.getByRole('button', { name: t('chip.allCategories') })); // any state change
    expect(searchReceiptsMock).not.toHaveBeenCalled();
  });

  it('"no match" with an active filter shows msg.noMatch (not msg.noReceiptsYet)', async () => {
    searchReceiptsMock.mockResolvedValue({ ok: true, data: [] });
    renderS07();
    await waitFor(() => expect(searchReceiptsMock).toHaveBeenCalled());
    searchReceiptsMock.mockClear();

    // an active filter (chip) + empty result → msg.noMatch
    fireEvent.click(screen.getByRole('button', { name: t('cat.bahan_mentah') }));
    await waitFor(() => expect(searchReceiptsMock).toHaveBeenCalled());
    expect(await screen.findByText(t('msg.noMatch'))).toBeTruthy();
    expect(screen.queryByText(t('msg.noReceiptsYet'))).toBeNull();
  });
});
