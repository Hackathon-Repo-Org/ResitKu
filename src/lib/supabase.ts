// TASK-012 · Supabase client. persistSession: true (REQ-002).
// Only the public anon key is ever in the client (REQ-047).

import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase: SupabaseClient = createClient(
  url ?? 'http://localhost:54321',
  anonKey ?? 'missing-anon-key',
  { auth: { persistSession: true, autoRefreshToken: true } },
);

export const isSupabaseConfigured = Boolean(url && anonKey);

export type { Session };

// FQ-042: getUser() is a NETWORK call; when offline it fails and callers used
// to misreport AUTH_EXPIRED. This reads the locally persisted session instead.
export async function sessionUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user?.id ?? null;
}
