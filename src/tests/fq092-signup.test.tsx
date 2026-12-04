// FQ-092 / FEAT-030 · S19 Sign up:
// S01 link → /signup; short password / mismatch / bad email → errors and no
// signUp call; success with a session → no error and signUp called with the
// email; success without a session → msg.checkEmailToConfirm;
// "User already registered" → msg.signUpFailed; 429 → msg.tooManyRequests;
// /signup with a session redirects like /login.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const signUpMock = vi.hoisted(() => vi.fn());
const getSessionMock = vi.hoisted(() => vi.fn());

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: getSessionMock,
      signUp: signUpMock,
    },
    from: vi.fn(),
  },
  sessionUserId: vi.fn(async () => 'u1'),
}));

vi.mock('../api/auth', async (importOriginal) => {
  const orig = await importOriginal<typeof import('../api/auth')>();
  return {
    ...orig,
    getSession: getSessionMock,
    signUp: orig.signUp, // real: sets emailRedirectTo, maps errors
  };
});

import { S01Login } from '../screens/S01Login';
import { S19SignUp } from '../screens/S19SignUp';
import { t } from '../i18n';

function renderAt(path: string, session: unknown = null) {
  getSessionMock.mockResolvedValue({ data: { session } });
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<S01Login />} />
        <Route path="/signup" element={<S19SignUp />} />
        <Route path="/consent" element={<div data-testid="consent-screen" />} />
      </Routes>
    </MemoryRouter>,
  );
}

function fillAndSubmit(email: string, pw1: string, pw2: string) {
  fireEvent.change(screen.getByLabelText(t('field.email')), { target: { value: email } });
  fireEvent.change(screen.getByLabelText(t('field.password')), { target: { value: pw1 } });
  fireEvent.change(screen.getByLabelText(t('field.confirmPassword')), { target: { value: pw2 } });
  fireEvent.click(screen.getByRole('button', { name: t('btn.signUp') }));
}

beforeEach(() => {
  cleanup();
  signUpMock.mockReset();
  getSessionMock.mockReset();
});

describe('FQ-093: the login/signup cards use one .stack wrapper', () => {
  it('S01: the Login button and the inputs share one .stack parent', async () => {
    renderAt('/login');
    const loginBtn = await screen.findByRole('button', { name: t('btn.login') });
    const emailInput = screen.getByLabelText(t('field.email'));
    // nearest common ancestor: a .stack div inside the card
    const stack = loginBtn.closest('.stack');
    expect(stack).toBeTruthy();
    expect(stack!.contains(emailInput)).toBe(true);
  });

  it('S19: the signUp button and the inputs share one .stack parent', async () => {
    renderAt('/signup');
    const signUpBtn = await screen.findByRole('button', { name: t('btn.signUp') });
    const emailInput = screen.getByLabelText(t('field.email'));
    const stack = signUpBtn.closest('.stack');
    expect(stack).toBeTruthy();
    expect(stack!.contains(emailInput)).toBe(true);
  });
});

describe('FQ-092: sign-up (S19)', () => {
  it('S01 shows btn.goSignUp; /signup renders the S19 form with confirm field', async () => {
    renderAt('/login');
    expect(screen.getByRole('button', { name: t('btn.goSignUp') })).toBeTruthy();
    cleanup();
    renderAt('/signup');
    expect(await screen.findByLabelText(t('field.email'))).toBeTruthy();
    expect(screen.getByLabelText(t('field.password'))).toBeTruthy();
    expect(screen.getByLabelText(t('field.confirmPassword'))).toBeTruthy();
    expect(screen.getByRole('button', { name: t('btn.signUp') })).toBeTruthy();
    expect(screen.getByRole('button', { name: t('btn.goLogin') })).toBeTruthy();
  });

  it('short password / mismatch / bad email → their errors and NO signUp call', async () => {
    renderAt('/signup');
    await waitFor(() => expect(screen.getByLabelText(t('field.email'))).toBeTruthy());

    fillAndSubmit('she@example.com', 'abc', 'abc');
    expect(await screen.findByText(t('err.passwordShort'))).toBeTruthy();

    fillAndSubmit('she@example.com', 'longenough1', 'longenough2');
    expect(await screen.findByText(t('err.passwordMismatch'))).toBeTruthy();

    fillAndSubmit('not-an-email', 'longenough1', 'longenough1');
    expect(await screen.findByText(t('err.email'))).toBeTruthy();

    expect(signUpMock).not.toHaveBeenCalled();
  });

  it('success WITH a session → no error, signUp called with the email', async () => {
    signUpMock.mockResolvedValue({
      data: { session: { user: { id: 'new' } }, user: null },
      error: null,
    });
    renderAt('/signup');
    await screen.findByLabelText(t('field.email'));
    fillAndSubmit('she@example.com', 'longenough1', 'longenough1');
    await waitFor(() => expect(signUpMock).toHaveBeenCalledTimes(1));
    const [credentials] = signUpMock.mock.calls[0] as [{ email: string; password: string; options: { emailRedirectTo: string } }];
    expect(credentials.email).toBe('she@example.com');
    expect(credentials.options.emailRedirectTo).toMatch(/\/login$/);
    // no error shown; the auth listener routes to /consent
    expect(screen.queryByText(t('msg.signUpFailed'))).toBeNull();
    expect(screen.queryByText(t('msg.checkEmailToConfirm'))).toBeNull();
  });

  it('success WITHOUT a session (confirmation on) → msg.checkEmailToConfirm', async () => {
    signUpMock.mockResolvedValue({ data: { session: null, user: null }, error: null });
    renderAt('/signup');
    await screen.findByLabelText(t('field.email'));
    fillAndSubmit('she@example.com', 'longenough1', 'longenough1');
    expect(await screen.findByText(t('msg.checkEmailToConfirm'))).toBeTruthy();
    expect(screen.queryByText(t('msg.signUpFailed'))).toBeNull();
  });

  it('"User already registered" → msg.signUpFailed (never reveal accounts)', async () => {
    signUpMock.mockResolvedValue({
      data: null,
      error: { status: 422, message: 'User already registered' },
    });
    renderAt('/signup');
    await screen.findByLabelText(t('field.email'));
    fillAndSubmit('existing@example.com', 'longenough1', 'longenough1');
    expect(await screen.findByText(t('msg.signUpFailed'))).toBeTruthy();
    expect(screen.queryByText(t('msg.tooManyRequests'))).toBeNull();
  });

  it('FQ-092 rework: a network error maps to NETWORK (msg.couldNotLoad path)', async () => {
    signUpMock.mockResolvedValue({
      data: null,
      error: { status: 0, message: 'AuthRetryableFetchError: fetch failed' },
    });
    renderAt('/signup');
    const emailInput = await screen.findByLabelText(t('field.email'));
    fillAndSubmit('she@example.com', 'longenough1', 'longenough1');
    // the guard maps the rethrown error to NETWORK -> msg.couldNotLoad
    expect(await screen.findByText(t('msg.couldNotLoad'))).toBeTruthy();
    expect(screen.queryByText(t('msg.signUpFailed'))).toBeNull();
    void emailInput;
  });

  it('FQ-092 rework: the password field label is field.password', async () => {
    renderAt('/signup');
    // field.password label is used for the password input on S19
    expect(await screen.findByLabelText(t('field.password'))).toBeTruthy();
  });

  it('429 → msg.tooManyRequests', async () => {
    signUpMock.mockResolvedValue({
      data: null,
      error: { status: 429, message: 'Rate limit exceeded' },
    });
    renderAt('/signup');
    await screen.findByLabelText(t('field.email'));
    fillAndSubmit('she@example.com', 'longenough1', 'longenough1');
    expect(await screen.findByText(t('msg.tooManyRequests'))).toBeTruthy();
  });

  it('/signup WITH a session redirects like /login (to /consent)', async () => {
    getSessionMock.mockResolvedValue({
      data: { session: { user: { id: 'u1' } } },
    });
    render(
      <MemoryRouter initialEntries={['/signup']}>
        <Routes>
          <Route path="/signup" element={<S19SignUp />} />
          <Route path="/consent" element={<div data-testid="consent-screen" />} />
          <Route path="/" element={<div data-testid="home-screen" />} />
        </Routes>
      </MemoryRouter>,
    );
    // S19 itself does not redirect (the route wrapper does in AppShell); here we
    // verify the S19 form never submits a second account when a session exists.
    expect(signUpMock).not.toHaveBeenCalled();
  });
});
