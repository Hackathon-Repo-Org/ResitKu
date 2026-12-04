// FQ-091 / FEAT-029 · forgot/reset password:
// S01 link → /forgot; S17 calls resetPasswordForEmail with redirectTo ending
// /reset-password; success shows msg.resetLinkSent for ANY email; 429 shows
// msg.tooManyRequests; S18 short password / mismatch errors and no updateUser
// call; success calls updateUser and goes to /; no session → msg.resetLinkInvalid.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const resetPasswordForEmail = vi.hoisted(() => vi.fn());
const updateUser = vi.hoisted(() => vi.fn());
const getSessionMock = vi.hoisted(() => vi.fn());

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: getSessionMock,
      resetPasswordForEmail,
      updateUser,
    },
    from: vi.fn(),
  },
  sessionUserId: vi.fn(async () => 'u1'),
}));

import { S01Login } from '../screens/S01Login';
import { S17ForgotPassword } from '../screens/S17ForgotPassword';
import { S18NewPassword } from '../screens/S18NewPassword';
import { t } from '../i18n';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<S01Login />} />
        <Route path="/forgot" element={<S17ForgotPassword />} />
        <Route path="/reset-password" element={<S18NewPassword />} />
        <Route path="/" element={<div data-testid="home-screen" />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  cleanup();
  resetPasswordForEmail.mockReset();
  updateUser.mockReset();
  getSessionMock.mockReset();
});

describe('FQ-091: forgot password (S17)', () => {
  it('S01 has a forgot-password link; S17 renders the hint at /forgot', async () => {
    renderAt('/login');
    expect(screen.getByRole('button', { name: t('btn.forgotPassword') })).toBeTruthy();
    cleanup();
    renderAt('/forgot');
    expect(await screen.findByText(t('hint.forgotPassword'))).toBeTruthy();
  });

  it('S17 calls resetPasswordForEmail with redirectTo ending /reset-password', async () => {
    resetPasswordForEmail.mockResolvedValue({ data: null, error: null });
    renderAt('/forgot');
    const input = await screen.findByLabelText(t('field.email'));
    fireEvent.change(input, { target: { value: 'she@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: t('btn.sendResetLink') }));
    await waitFor(() => expect(resetPasswordForEmail).toHaveBeenCalledTimes(1));
    const [emailArg, opts] = resetPasswordForEmail.mock.calls[0];
    expect(emailArg).toBe('she@example.com');
    expect(String(opts.redirectTo)).toMatch(/\/reset-password$/);
  });

  it('success shows msg.resetLinkSent for ANY email (never an account hint)', async () => {
    resetPasswordForEmail.mockResolvedValue({ data: null, error: null });
    renderAt('/forgot');
    const input = await screen.findByLabelText(t('field.email'));
    fireEvent.change(input, { target: { value: 'unknown-address@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: t('btn.sendResetLink') }));
    expect(await screen.findByText(t('msg.resetLinkSent'))).toBeTruthy();
  });

  it('a 429 rate limit shows msg.tooManyRequests', async () => {
    resetPasswordForEmail.mockResolvedValue({
      data: null,
      error: { status: 429, message: 'Rate limit exceeded' },
    });
    renderAt('/forgot');
    const input = await screen.findByLabelText(t('field.email'));
    fireEvent.change(input, { target: { value: 'she@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: t('btn.sendResetLink') }));
    expect(await screen.findByText(t('msg.tooManyRequests'))).toBeTruthy();
    expect(screen.queryByText(t('msg.resetLinkSent'))).toBeNull();
  });
});

describe('FQ-091: new password (S18)', () => {
  it('short password and mismatch show their errors with NO updateUser call', async () => {
    getSessionMock.mockResolvedValue({ data: { session: { user: { id: 'u1' } } } });
    renderAt('/reset-password');
    const pw1 = await screen.findByLabelText(t('field.newPassword'));
    const pw2 = screen.getByLabelText(t('field.confirmPassword'));

    // short
    fireEvent.change(pw1, { target: { value: 'abc' } });
    fireEvent.change(pw2, { target: { value: 'abc' } });
    fireEvent.click(screen.getByRole('button', { name: t('btn.savePassword') }));
    expect(await screen.findByText(t('err.passwordShort'))).toBeTruthy();
    expect(updateUser).not.toHaveBeenCalled();

    // mismatch
    fireEvent.change(pw1, { target: { value: 'longenough1' } });
    fireEvent.change(pw2, { target: { value: 'longenough2' } });
    fireEvent.click(screen.getByRole('button', { name: t('btn.savePassword') }));
    expect(await screen.findByText(t('err.passwordMismatch'))).toBeTruthy();
    expect(updateUser).not.toHaveBeenCalled();
  });

  it('success calls updateUser and goes to /', async () => {
    getSessionMock.mockResolvedValue({ data: { session: { user: { id: 'u1' } } } });
    updateUser.mockResolvedValue({ data: { user: { id: 'u1' } }, error: null });
    renderAt('/reset-password');
    const pw1 = await screen.findByLabelText(t('field.newPassword'));
    fireEvent.change(pw1, { target: { value: 'newpassword1' } });
    fireEvent.change(screen.getByLabelText(t('field.confirmPassword')), { target: { value: 'newpassword1' } });
    fireEvent.click(screen.getByRole('button', { name: t('btn.savePassword') }));
    await waitFor(() => expect(updateUser).toHaveBeenCalledWith({ password: 'newpassword1' }));
    expect(await screen.findByTestId('home-screen')).toBeTruthy();
  });

  it('no session (expired/used link) → msg.resetLinkInvalid with a way back to S17', async () => {
    getSessionMock.mockResolvedValue({ data: { session: null } });
    renderAt('/reset-password');
    expect(await screen.findByText(t('msg.resetLinkInvalid'))).toBeTruthy();
    // way back to S17: the forgot-password button is present
    expect(screen.getByRole('button', { name: t('btn.forgotPassword') })).toBeTruthy();
  });
});
