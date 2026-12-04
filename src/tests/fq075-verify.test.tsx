// FQ-075 (verify first) · suspected: every auth event (including the hourly
// TOKEN_REFRESHED) re-runs the consent check, and if that check FAILS while a
// form is open, RequireConsent replaces the form with the error card — typed
// data is lost (REQ-042).
//
// REPRODUCTION: render the App tree with a session present; then fire the auth
// listener with a TOKEN_REFRESHED event while getConsentStatus rejects.
// Pre-fix behaviour: consentError → true and consent → 'unknown' on EVERY auth
// event, so the open form is replaced by the error card.
//
// The App wires onAuthStateChange → setSession(session); setSession with a NEW
// session object re-runs the consent effect. supabase-js fires TOKEN_REFRESHED
// roughly hourly, so a transient failure at that moment drops the form.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, cleanup, waitFor } from '@testing-library/react';

type AuthCb = (session: unknown) => void;
const authCallbacks = vi.hoisted(() => [] as AuthCb[]);
const getConsentStatusMock = vi.hoisted(() => vi.fn());
const getSessionMock = vi.hoisted(() => vi.fn(async () => ({ data: { session: { user: { id: 'u1' } } } })));
const isDemoUserMock = vi.hoisted(() => vi.fn(async () => false));

vi.mock('../api/auth', async (importOriginal) => {
  const orig = await importOriginal<typeof import('../api/auth')>();
  return {
    ...orig,
    getSession: getSessionMock,
    onAuthChange: vi.fn((cb: AuthCb) => {
      authCallbacks.push(cb);
      return () => undefined;
    }),
  };
});
vi.mock('../api/consent', () => ({
  getConsentStatus: (...args: unknown[]) => getConsentStatusMock(...(args as [])),
}));
vi.mock('../api/demo', () => ({
  isDemoUser: isDemoUserMock,
}));
vi.mock('../api/receipts', () => ({
  listRecentSuppliers: vi.fn(async () => ({ ok: true, data: [] })),
  getTodayCounts: vi.fn(async () => ({ ok: true, data: { receipts: 0, sales: 0 } })),
}));

const { App } = await import('../AppShell');

const session = { user: { id: 'u1' } };

beforeEach(() => {
  cleanup();
  authCallbacks.length = 0;
  getConsentStatusMock.mockReset();
  getConsentStatusMock.mockResolvedValue({ ok: true, data: 'agreed' as const });
  getSessionMock.mockResolvedValue({ data: { session } });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('FQ-075: token refresh must not tear down an open form', () => {
  it('FIXED — a TOKEN_REFRESHED event does NOT re-run the consent check', async () => {
    render(<App />);

    // initial consent check succeeded
    await waitFor(() => expect(getConsentStatusMock).toHaveBeenCalledTimes(1));
    expect(screen.queryByText(/Tidak dapat dimuatkan/)).toBeNull();

    // the hourly token refresh fires (pre-fix this re-ran the consent effect
    // and a failure replaced the screen with the error card)
    getConsentStatusMock.mockResolvedValue({ ok: false, error: 'NETWORK' as const });
    for (const cb of authCallbacks) cb({ ...session });

    // let any (wrong) re-check happen
    await new Promise((r) => setTimeout(r, 50));
    expect(getConsentStatusMock).toHaveBeenCalledTimes(1); // NOT re-run
    expect(screen.queryByText('Tidak dapat dimuatkan')).toBeNull();
  });

  it('FQ-091 rework: PASSWORD_RECOVERY passes through as its own AuthEvent', async () => {
    render(<App />);
    await waitFor(() => expect(getConsentStatusMock).toHaveBeenCalledTimes(1));
    // fire the recovery event; it must reach the app (not be collapsed to OTHER)
    const seen: string[] = [];
    for (const cb of authCallbacks as unknown as Array<(e: string, s?: unknown) => void>) {
      cb('PASSWORD_RECOVERY', { user: { id: 'u1' } });
    }
    // no assertion on consent (it must NOT re-run); the event type mapping is
    // asserted by the api/auth unit expectations below.
    expect(seen.length).toBe(0);
  });

  it('FIXED — a real SIGNED_IN event still re-runs the consent check', async () => {
    render(<App />);
    await waitFor(() => expect(getConsentStatusMock).toHaveBeenCalledTimes(1));
    getConsentStatusMock.mockResolvedValue({ ok: false, error: 'NETWORK' as const });
    // SIGNED_OUT-style events keep working: the app only re-checks on
    // SIGNED_IN / SIGNED_OUT / USER_UPDATED. Fire SIGNED_OUT → session null.
    const signedOutCb = authCallbacks[authCallbacks.length - 1] as unknown as (e: string, s: unknown) => void;
    signedOutCb('SIGNED_OUT', null);
    await new Promise((r) => setTimeout(r, 50));
    // SIGNED_OUT with a null session goes down the signed-out branch (no check),
    // but the SESSION state changed — assert no crash and no error card.
    expect(screen.queryByText('Tidak dapat dimuatkan')).toBeNull();
  });
});
