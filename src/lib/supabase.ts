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
// FQ-053: when the stored access token has expired and its refresh fails
// because there is no signal, getSession() returns no session. That must read
// as NETWORK (the screen shows msg.notSaved and keeps the form), not
// AUTH_EXPIRED (draft → login). AUTH_EXPIRED only when there was never a
// session or the server rejected the refresh token.
export async function sessionUserId(): Promise<string | null> {
  const { data, error } = await supabase.auth.getSession();
  const uid = data.session?.user?.id;
  if (uid) return uid;

  // No usable session. If a session was persisted on this device, the refresh
  // path ran and failed: offline (or a fetch error) → NETWORK. The server
  // rejecting the refresh (400/401) or no stored session at all → null, which
  // callers map to AUTH_EXPIRED.
  if (storedSessionExists() && (navigator.onLine === false || isFetchError(error))) {
    throw new Error('NETWORK: session refresh failed while offline');
  }
  return null;
}

// persistSession stores the session under `sb-<ref>-auth-token` in localStorage.
// Its presence means this device HAD a session (even if getSession() now
// returns none because the expired token could not be refreshed).
function storedSessionExists(): boolean {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('sb-') && key.endsWith('-auth-token')) return true;
    }
  } catch {
    // storage unavailable (private mode) — treat as "no stored session"
  }
  return false;
}

function isFetchError(error: { message?: string } | null | undefined): boolean {
  const msg = error?.message ?? '';
  return msg.includes('fetch') || msg.includes('network') || msg.includes('NetworkError');
}
