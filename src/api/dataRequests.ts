// FQ-031 / FEAT-022: in-app "delete all my data" request.
// One open request per user (DB partial unique index); the team resolves it
// within 7 days (§13.4). Hidden in demo mode.

import { supabase } from '../lib/supabase';
import type { Result } from '../lib/result';
import { guard } from './errors';

async function uid(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user?.id ?? null;
}

/** Insert a delete_all request. Duplicate open requests fail as VALIDATION. */
export async function requestDataDeletion(): Promise<Result<null>> {
  return guard(async () => {
    const id = await uid();
    if (!id) throw new Error('AUTH_EXPIRED');
    const { error } = await supabase
      .from('data_requests')
      .insert({ user_id: id, kind: 'delete_all' });
    if (error) {
      if (error.message.includes('data_requests_one_open_per_user')) {
        throw new Error('VALIDATION: request already open');
      }
      throw new Error(error.message);
    }
    return null;
  });
}

/** Does this user already have an open request? (to show msg.requestSent) */
export async function hasOpenDataRequest(): Promise<Result<boolean>> {
  return guard(async () => {
    const id = await uid();
    if (!id) return false;
    const { data, error } = await supabase
      .from('data_requests')
      .select('id')
      .eq('user_id', id)
      .eq('status', 'open')
      .limit(1);
    if (error) throw new Error(error.message);
    return (data?.length ?? 0) > 0;
  });
}
