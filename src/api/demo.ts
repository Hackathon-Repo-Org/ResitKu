// MOD-008 · FUNC-023, 024 (§11) + FEAT-015, REQ-031, §8.6.
// startDemo: anonymous sign-in then seed. resetDemo: remove own storage folder,
// then rpc reset. Both isolated per anonymous user by the SQL functions.

import { supabase } from '../lib/supabase';
import type { Result } from '../lib/result';
import { guard } from './errors';

const bucket = 'receipt-photos';

export async function isDemoUser(): Promise<boolean> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user?.is_anonymous ?? false;
}

// FUNC-023
export async function startDemo(): Promise<Result<null>> {
  return guard(async () => {
    const { error: signInErr } = await supabase.auth.signInAnonymously();
    if (signInErr) throw new Error(signInErr.message);
    const { error: rpcErr } = await supabase.rpc('seed_demo_data');
    if (rpcErr) throw new Error(rpcErr.message);
    return null;
  });
}

// FUNC-024
export async function resetDemo(): Promise<Result<null>> {
  return guard(async () => {
    const uid = (await supabase.auth.getUser()).data.user?.id;
    if (!uid) throw new Error('AUTH_EXPIRED');

    // Remove this demo user's photos first (missing objects are fine, but removal
    // errors stop the reset — ISS-034, same honesty rule as deleteReceipt).
    const { data: list } = await supabase.storage.from(bucket).list(uid);
    if (list && list.length > 0) {
      const paths = list.map((f) => `${uid}/${f.name}`).filter((p) => !p.endsWith('/'));
      const { error: removeErr } = await supabase.storage.from(bucket).remove(paths);
      if (removeErr) throw new Error(removeErr.message);
    }

    const { error: rpcErr } = await supabase.rpc('reset_demo_data');
    if (rpcErr) throw new Error(rpcErr.message);
    return null;
  });
}
