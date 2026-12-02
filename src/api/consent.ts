// MOD-002 · FUNC-004, 005 (§11) + FEAT-002, REQ-003.
// getConsentStatus reads app_config + latest consent; recordConsent writes a row.

import { supabase } from '../lib/supabase';
import type { Result } from '../lib/result';
import { guard } from './errors';

export type ConsentStatus = 'agreed' | 'declined' | 'none';

export async function getConsentStatus(): Promise<Result<ConsentStatus>> {
  return guard(async () => {
    const { data: cfg } = await supabase
      .from('app_config')
      .select('value')
      .eq('key', 'notice_version')
      .single();
    const version = cfg ? Number(cfg.value) : 1;

    const { data, error } = await supabase
      .from('consents')
      .select('choice')
      .eq('user_id', (await supabase.auth.getUser()).data.user?.id)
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
    const { data, error } = await supabase
      .from('consents')
      .select('created_at')
      .eq('user_id', (await supabase.auth.getUser()).data.user?.id)
      .eq('choice', 'agree')
      .order('created_at', { ascending: false })
      .limit(1);
    if (error) throw new Error(error.message);
    return data?.[0]?.created_at ?? null;
  });
}

export async function recordConsent(choice: 'agree' | 'decline'): Promise<Result<null>> {
  return guard(async () => {
    const { data: cfg } = await supabase
      .from('app_config')
      .select('value')
      .eq('key', 'notice_version')
      .single();
    const version = cfg ? Number(cfg.value) : 1;

    const { error } = await supabase.from('consents').insert({
      user_id: (await supabase.auth.getUser()).data.user?.id,
      notice_version: version,
      choice,
    });
    if (error) throw new Error(error.message);
    return null;
  });
}
