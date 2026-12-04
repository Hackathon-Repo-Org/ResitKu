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
  | 'OTHER'; // TOKEN_REFRESHED, INITIAL_SESSION, …

export function onAuthChange(cb: (event: AuthEvent, session: Session | null) => void): () => void {
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    const mapped: AuthEvent =
      event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED' ? event : 'OTHER';
    cb(mapped, session);
  });
  return () => data.subscription.unsubscribe();
}
