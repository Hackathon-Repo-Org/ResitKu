// MOD-001 · FUNC-001, 002, 003 (§11) + FEAT-001.
// signIn wrong details → VALIDATION. signOut clears drafts (FUNC-002).

import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { Result } from '../lib/result';
import { guard } from './errors';
import { clearAllDrafts } from '../lib/draft';

export async function signIn(email: string, password: string): Promise<Result<Session>> {
  return guard(async () => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      // FQ-019: wrong credentials are a validation error → msg.loginWrong.
      // Network failures stay NETWORK; anything else keeps its own mapping.
      const msg = error.message ?? '';
      const wrongCredentials =
        msg.includes('Invalid login credentials') || (error.status === 400 && !msg.includes('fetch'));
      if (wrongCredentials) throw new Error('VALIDATION: invalid login credentials');
      throw new Error(msg);
    }
    return data.session as Session;
  });
}

// FQ-079: set by signOut() so AppShell can tell a USER-initiated SIGNED_OUT
// (drafts wiped — FQ-064) from an external one (session expired server-side,
// phone idle over 1 hour) where the open draft must be saved with
// reason='expiry' before the redirect (REQ-043).
let userInitiatedSignOut = false;

/** Did THIS app call signOut()? Reset once read. */
export function consumeUserInitiatedSignOut(): boolean {
  const v = userInitiatedSignOut;
  userInitiatedSignOut = false;
  return v;
}

export async function signOut(): Promise<Result<null>> {
  return guard(async () => {
    userInitiatedSignOut = true;
    // FUNC-002 / FQ-064: signing out clears EVERY draft key and its photos —
    // the dessert form and per-sale (`sale-edit-*`) drafts stayed behind before,
    // a shared-phone risk (ISS-017).
    clearAllDrafts();
    await supabase.auth.signOut();
    return null;
  });
}

// FQ-092 / FEAT-030: sign-up (S19). emailRedirectTo points back to /login so a
// hosted confirmation link lands on the login screen. The result distinguishes
// a session (email confirmation off) from no session (confirmation on).
export async function signUp(email: string, password: string): Promise<Result<'session' | 'confirmEmail'>> {
  return guard(async () => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.origin + '/login' },
    });
    if (error) {
      // FQ-092 rework: a NETWORK error must reach the guard as NETWORK →
      // msg.couldNotLoad (not the generic signUpFailed). AuthRetryableFetchError
      // / status 0 / "fetch" in the message are the network signatures.
      const msg = error.message ?? '';
      const isNetwork =
        error.name === 'AuthRetryableFetchError' ||
        (error as { status?: number }).status === 0 ||
        /fetch/i.test(msg);
      if (isNetwork) {
        // rethrow as an Error carrying the message so the guard maps it to
        // NETWORK even when the auth client returns a plain object
        throw new Error(msg);
      }
      // rate limit keeps its own message
      if (error.status === 429 || /rate limit/i.test(error.message)) {
        throw new Error('TOO_MANY_REQUESTS: rate limit');
      }
      // every other auth refusal → the ONE generic message (never reveal
      // whether the email has an account)
      throw new Error('VALIDATION: signUpFailed');
    }
    return data.session ? 'session' : 'confirmEmail';
  });
}

// FQ-091 / FEAT-029: forgot password. The reset link redirects to
// <origin>/reset-password (S18). resetPasswordForEmail never reveals whether
// the email has an account — the UI always shows msg.resetLinkSent on success.
export async function requestPasswordReset(email: string): Promise<Result<null>> {
  return guard(async () => {
    const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + '/reset-password',
    });
    if (error) {
      // rate limit: status 429 or "rate limit" in the message
      if (error.status === 429 || /rate limit/i.test(error.message)) {
        throw new Error('TOO_MANY_REQUESTS: rate limit');
      }
      throw new Error(error.message);
    }
    void data;
    return null;
  });
}

// FQ-091 / FEAT-029: S18 — set the new password. Supabase delivers the user to
// /reset-password with a recovery session; updateUser sets the password.
export async function newPassword(password: string): Promise<Result<null>> {
  return guard(async () => {
    const { data, error } = await supabase.auth.updateUser({ password });
    if (error) throw new Error(error.message);
    void data;
    return null;
  });
}

export async function getSession(): Promise<Session | null> {
  const { data } = await supabase.auth.getSession();
  return data.session ?? null;
}

// FQ-075: the app only needs to REACT to real identity changes. Token refreshes
// (and other background events) must not re-run the consent check, or a
// transient failure at refresh time replaces an open form with the error card.
export type AuthEvent =
  | 'SIGNED_IN'
  | 'SIGNED_OUT'
  | 'USER_UPDATED'
  | 'PASSWORD_RECOVERY'
  | 'OTHER'; // TOKEN_REFRESHED, INITIAL_SESSION, …

export function onAuthChange(cb: (event: AuthEvent, session: Session | null) => void): () => void {
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    // FQ-091 rework (row c): PASSWORD_RECOVERY passes through as its own event
    // — S18 opens from the reset link via the recovery session.
    const mapped: AuthEvent =
      event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED' || event === 'PASSWORD_RECOVERY'
        ? event
        : 'OTHER';
    cb(mapped, session);
  });
  return () => data.subscription.unsubscribe();
}
