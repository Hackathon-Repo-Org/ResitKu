// FQ-072(e) rework 2 · S10-level test: adding dessert A then dessert B sends
// TWO saveDessert calls, BOTH with a clientId, and the ids DIFFER. This
// reproduces the PM-reported bug: startAdd() opens the "new" form with a
// sentinel editing row ({ id: '' }) — truthy `editing` — so the save must key
// the create path off editing.id being EMPTY, not off editing being null.
// Mocked saveDessert records its arguments; listDesserts feeds two rows back.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const saveDessertMock = vi.fn();

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(async () => ({ data: { session: { user: { id: 'u1' } } } })),
    },
    from: vi.fn(),
  },
  sessionUserId: vi.fn(async () => 'u1'),
}));

vi.mock('../api/desserts', async (importOriginal) => {
  const orig = await importOriginal<typeof import('../api/desserts')>();
  return {
    ...orig,
    listDesserts: vi.fn(async () => ({ ok: true, data: [] })),
    saveDessert: ((...args: Parameters<typeof orig.saveDessert>) => saveDessertMock(...args)) as typeof orig.saveDessert,
    deleteDessert: vi.fn(async () => ({ ok: true, data: null })),
  };
});

const { S10Desserts } = await import('../screens/S10Desserts');
const { t } = await import('../i18n');

function renderS10() {
  return render(
    <MemoryRouter initialEntries={['/desserts']}>
      <S10Desserts />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  cleanup();
  saveDessertMock.mockReset();
  saveDessertMock.mockResolvedValue({ ok: true, data: { id: 'x', user_id: 'u1', name: 'n', price_sen: 1, created_at: 'x' } });
  localStorage.clear();
});

describe('FQ-072(e) rework 2: every NEW dessert save sends a clientId, ids differ', () => {
  it('add A then B → two saveDessert calls, both with a clientId, different ids', async () => {
    renderS10();

    // open the new-dessert form and save dessert A
    fireEvent.click(await screen.findByText(t('btn.add')));
    const nameBox = screen.getByPlaceholderText(t('placeholder.dessertName'));
    fireEvent.change(nameBox, { target: { value: 'Kek A' } });
    const priceBox = screen.getByPlaceholderText(t('placeholder.money'));
    fireEvent.change(priceBox, { target: { value: '8.00' } });
    fireEvent.click(screen.getByRole('button', { name: t('btn.save') }));

    await waitFor(() => expect(saveDessertMock).toHaveBeenCalledTimes(1));
    const callA = saveDessertMock.mock.calls[0][0];
    expect(callA.clientId).toBeTruthy(); // never undefined (the bug)
    expect(callA.id).toBeUndefined(); // create path, not update

    // dessert B: the form is closed after the successful save; open it again
    fireEvent.click(screen.getByText(t('btn.add')));
    const nameBox2 = screen.getByPlaceholderText(t('placeholder.dessertName'));
    fireEvent.change(nameBox2, { target: { value: 'Kek B' } });
    const priceBox2 = screen.getByPlaceholderText(t('placeholder.money'));
    fireEvent.change(priceBox2, { target: { value: '5.00' } });
    fireEvent.click(screen.getByRole('button', { name: t('btn.save') }));

    await waitFor(() => expect(saveDessertMock).toHaveBeenCalledTimes(2));
    const callB = saveDessertMock.mock.calls[1][0];
    expect(callB.clientId).toBeTruthy();
    expect(callB.clientId).not.toBe(callA.clientId); // fresh id for the new form
    if (callA.clientId && callB.clientId) {
      expect(callB.clientId).not.toBe(callA.clientId);
    }
  });
});
