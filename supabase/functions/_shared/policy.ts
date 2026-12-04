// L5 · policy — FUNC-037 (§8.8.6). Runtime-neutral: the supabase-js import is
// a bare specifier resolved by the AWS build (esbuild alias) and by Deno's
// import map at runtime.
// Kill switch (env AI_ENABLED), AI consent (RPC has_ai_consent with the user's
// JWT), and race-safe usage reservation via ai_reserve_call (migration 0008):
// anonymous (demo) ≤ 5 calls total; real users ≤ 50 per MYT day.
// All outcomes get a reservation row; failed calls count too, so retry loops
// cannot run up cost. FQ-048: any database error fails CLOSED (DISABLED).

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export type PolicyResult =
  // FQ-049 rework: when the gateway already reserved, there is NO new id to
  // hand back (reservationId absent) — the gateway keeps its own row id.
  | { ok: true; reservationId?: string }
  | { ok: false; error: 'DISABLED' | 'NO_AI_CONSENT' | 'LIMIT' };

export async function checkAiPolicy(opts: {
  url: string;
  anonKey: string;
  userJwt: string;
  userId: string;
  isAnonymous: boolean;
  aiEnabled: boolean;
  serviceRoleKey?: string;
  /** FQ-049 rework: the gateway already reserved before the image checks. */
  alreadyReserved?: boolean;
}): Promise<PolicyResult> {
  // 1) kill switch — env AI_ENABLED must be 'true'
  if (!opts.aiEnabled) return { ok: false, error: 'DISABLED' };

  // 2) consent — RPC has_ai_consent() with the user's JWT. An error refuses
  //    just like a missing consent row: fail closed either way.
  const authed = createClient(opts.url, opts.anonKey, {
    global: { headers: { Authorization: `Bearer ${opts.userJwt}` } },
  });
  const { data: consentOk, error: consentErr } = await authed.rpc('has_ai_consent');
  if (consentErr) return { ok: false, error: 'NO_AI_CONSENT' };
  if (consentOk !== true) return { ok: false, error: 'NO_AI_CONSENT' };

  // 3) limits — race-safe reservation with the service role. Without the key
  //    the usage table cannot be written, so limits cannot be enforced: refuse
  //    rather than allow unlimited calls (FQ-026/FQ-048, fail closed).
  if (!opts.serviceRoleKey) {
    return { ok: false, error: 'DISABLED' };
  }
  const admin = createClient(opts.url, opts.serviceRoleKey);

  // FQ-049: one atomic RPC takes an advisory xact lock, counts the window
  // (anon: all rows; real: today MYT) and inserts a PENDING row only when
  // under the limit. null → LIMIT. All outcomes land in ai_usage.
  // FQ-049 rework: the gateway reserves before the image checks, so this stage
  // re-uses that row (the reservation IS the limit check).
  if (opts.alreadyReserved) {
    // the gateway's reservation row (a real uuid) stays the one to finalise;
    // returning it here would just echo what the caller already has.
    return { ok: true };
  }
  const { data: reservationId, error: reserveErr } = await admin.rpc('ai_reserve_call', {
    p_user: opts.userId,
    p_is_anon: opts.isAnonymous,
  });
  if (reserveErr) return { ok: false, error: 'DISABLED' }; // FQ-048: fail closed
  if (!reservationId) return { ok: false, error: 'LIMIT' };

  return { ok: true, reservationId };
}

/** FQ-049: finalise the reservation row after the ILMU call (ok, error, ms, version, model). */
export async function finaliseUsage(
  admin: SupabaseClient,
  reservationId: string,
  row: {
    ok: boolean;
    error: string | null;
    ms: number;
    promptVersion: string;
    model: string;
  },
): Promise<void> {
  const { error } = await admin
    .from('ai_usage')
    .update({
      ok: row.ok,
      error: row.error,
      ms: row.ms,
      prompt_version: row.promptVersion,
      model: row.model,
    })
    .eq('id', reservationId);
  if (error) throw new Error(error.message);
}
