// MOD-002 · FUNC-004, 005 (§11) + FEAT-002, REQ-003.
// getConsentStatus reads app_config + latest consent; recordConsent writes a row.
// Uses the cached session's user id (getSession() is local, no network round-trip),
// so a token refresh mid-load cannot make the query silently return "none" and
// re-show the notice to a user who already agreed.

import { supabase } from '../lib/supabase';
import type { Result } from '../lib/result';
import { guard } from './errors';

export type ConsentStatus = 'agreed' | 'declined' | 'none';

async function currentUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user?.id ?? null;
}

async function currentNoticeVersion(): Promise<number> {
  const { data, error } = await supabase
    .from('app_config')
    .select('value')
    .eq('key', 'notice_version')
    .maybeSingle();
  if (error) throw new Error(error.message);
  const v = data ? Number(data.value) : NaN;
  return Number.isFinite(v) ? v : 1;
}

export async function getConsentStatus(): Promise<Result<ConsentStatus>> {
  return guard(async () => {
    const uid = await currentUserId();
    if (!uid) return 'none' as const;
    const version = await currentNoticeVersion();

    const { data, error } = await supabase
      .from('consents')
      .select('choice')
      .eq('user_id', uid)
      .eq('kind', 'notice') // FQ-054(c): an AI consent row must not decide the notice gate
      .eq('notice_version', version)
      .order('created_at', { ascending: false })
      .limit(1);
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) return 'none' as const;
    return data[0].choice === 'agree' ? ('agreed' as const) : ('declined' as const);
  });
}

export async function getLatestConsentDate(): Promise<Result<string | null>> {
  return guard(async () => {
    const uid = await currentUserId();
    if (!uid) return null;
    const { data, error } = await supabase
      .from('consents')
      .select('created_at')
      .eq('user_id', uid)
      .eq('kind', 'notice') // FQ-054(c): the AI consent date must never show here
      .eq('choice', 'agree')
      .order('created_at', { ascending: false })
      .limit(1);
    if (error) throw new Error(error.message);
    return data?.[0]?.created_at ?? null;
  });
}

export async function recordConsent(choice: 'agree' | 'decline'): Promise<Result<null>> {
  return guard(async () => {
    const uid = await currentUserId();
    if (!uid) throw new Error('AUTH_EXPIRED');
    const version = await currentNoticeVersion();

    const { error } = await supabase.from('consents').insert({
      user_id: uid,
      notice_version: version,
      choice,
    });
    if (error) throw new Error(error.message);
    return null;
  });
}
