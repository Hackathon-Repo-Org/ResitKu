// FQ-081 · the noBusinessName hint shows only when the SAVED name is empty:
// saved name present → no hint; saved name null → hint; saving a non-empty
// name hides the hint; saving an empty name brings it back.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const getBusinessName = vi.fn();
const saveBusinessName = vi.fn();

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: { getSession: vi.fn(async () => ({ data: { session: { user: { id: 'u1' } } } })) },
    from: vi.fn(),
  },
  sessionUserId: vi.fn(async () => 'u1'),
}));
vi.mock('../api/resit', () => ({
  getBusinessName: (...a: unknown[]) => getBusinessName(...(a as [])),
  saveBusinessName: (...a: unknown[]) => saveBusinessName(...(a as [])),
}));

import { BusinessNameField } from '../components/BusinessNameField';

// capture the toasts shown via useToast (shared component state)
let lastToast: string | null = null;
vi.mock('../components/useToast', async (importOriginal) => {
  const orig = await importOriginal<typeof import('../components/useToast')>();
  return {
    ...orig,
    useToast: () => {
      const real = orig.useToast();
      return {
        ...real,
        showToast: (msg: string) => {
          lastToast = msg;
          real.showToast(msg);
        },
      };
    },
  };
});
import { t } from '../i18n';

function renderField() {
  return render(
    <MemoryRouter>
      <BusinessNameField />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  cleanup();
  saveBusinessName.mockReset();
});

describe('FQ-082: the business-name save toast', () => {
  it('success → msg.businessNameSaved; failure → msg.notSaved', async () => {
    getBusinessName.mockResolvedValue({ ok: true, data: null });
    renderField();
    const input = await screen.findByLabelText(t('field.businessName'));
    fireEvent.change(input, { target: { value: 'Kedai Toast' } });

    saveBusinessName.mockResolvedValue({ ok: true, data: null });
    fireEvent.click(screen.getByRole('button', { name: t('btn.save') }));
    await waitFor(() => expect(lastToast).toBe(t('msg.businessNameSaved')));

    saveBusinessName.mockResolvedValue({ ok: false, error: 'NETWORK' as const });
    fireEvent.click(screen.getByRole('button', { name: t('btn.save') }));
    await waitFor(() => expect(lastToast).toBe(t('msg.notSaved')));
    expect(lastToast).not.toBe(t('msg.resitSaved'));
  });
});

describe('FQ-081: the business-name hint tracks the SAVED name', () => {
  it('a saved name → no hint', async () => {
    getBusinessName.mockResolvedValue({ ok: true, data: 'Kedai Ujian' });
    renderField();
    await waitFor(() => expect(screen.queryByLabelText(t('field.businessName'))).toBeTruthy());
    expect(screen.queryByText(t('label.noBusinessName'))).toBeNull();
  });

  it('no saved name → the hint shows (after the load completes)', async () => {
    getBusinessName.mockResolvedValue({ ok: true, data: null });
    renderField();
    await waitFor(() => expect(screen.queryByLabelText(t('field.businessName'))).toBeTruthy());
    expect(screen.getByText(t('label.noBusinessName'))).toBeTruthy();
  });

  it('FQ-081 rework: while loading (and after a failed load) the hint does NOT show', async () => {
    // loading: the promise never resolves
    getBusinessName.mockImplementation(() => new Promise(() => undefined));
    renderField();
    await waitFor(() => expect(screen.queryByLabelText(t('field.businessName'))).toBeTruthy());
    expect(screen.queryByText(t('label.noBusinessName'))).toBeNull();
    cleanup();

    // failed load: stays hidden (no name known, Save stays disabled)
    getBusinessName.mockResolvedValue({ ok: false, error: 'NETWORK' as const });
    renderField();
    await waitFor(() => expect(screen.queryByLabelText(t('field.businessName'))).toBeTruthy());
    expect(screen.queryByText(t('label.noBusinessName'))).toBeNull();
  });

  it('saving a non-empty name hides the hint; clearing it brings the hint back', async () => {
    getBusinessName.mockResolvedValue({ ok: true, data: null });
    saveBusinessName.mockResolvedValue({ ok: true, data: null });
    renderField();
    const input = await screen.findByLabelText(t('field.businessName'));
    expect(screen.getByText(t('label.noBusinessName'))).toBeTruthy();

    fireEvent.change(input, { target: { value: 'Kedai Baru' } });
    fireEvent.click(screen.getByRole('button', { name: t('btn.save') }));
    await waitFor(() => expect(saveBusinessName).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByText(t('label.noBusinessName'))).toBeNull());

    // clearing the input and saving again → saved name empty → hint returns
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: t('btn.save') }));
    await waitFor(() => expect(screen.getByText(t('label.noBusinessName'))).toBeTruthy());
  });
});
