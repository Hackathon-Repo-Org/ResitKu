// MOD-001 · FUNC-001, 002, 003 (§11) + FEAT-001.
// signIn wrong details → VALIDATION. signOut clears drafts (FUNC-002).

import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { Result } from '../lib/result';
import { guard } from './errors';
import { clearDraft } from '../lib/draft';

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

export async function signOut(): Promise<Result<null>> {
  return guard(async () => {
    // FUNC-002: signing out clears drafts (they belong to this device's session).
    clearDraft('receipt-new');
    clearDraft('sale-new');
    await supabase.auth.signOut();
    return null;
  });
}

export async function getSession(): Promise<Session | null> {
  const { data } = await supabase.auth.getSession();
  return data.session ?? null;
}

export function onAuthChange(cb: (session: Session | null) => void): () => void {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => cb(session));
  return () => data.subscription.unsubscribe();
}
