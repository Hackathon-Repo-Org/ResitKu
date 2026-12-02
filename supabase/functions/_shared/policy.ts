// L5 · policy — FUNC-037 (§8.8.6). Runtime-neutral: the supabase-js import is
// a bare specifier resolved by the AWS build (esbuild alias) and by Deno's
// import map at runtime.
// Kill switch (env AI_ENABLED), AI consent (RPC has_ai_consent with the user's
// JWT), and limits counted in ai_usage with the service role:
// anonymous (demo) ≤ 5 calls total; real users ≤ 50 per MYT day.
// Failed calls count too, so retry loops cannot run up cost.

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export type PolicyResult =
  | { ok: true }
  | { ok: false; error: 'DISABLED' | 'NO_AI_CONSENT' | 'LIMIT' };

export async function checkAiPolicy(opts: {
  url: string;
  anonKey: string;
  userJwt: string;
  userId: string;
  isAnonymous: boolean;
  aiEnabled: boolean;
  serviceRoleKey?: string;
}): Promise<PolicyResult> {
  // 1) kill switch — env AI_ENABLED must be 'true'
  if (!opts.aiEnabled) return { ok: false, error: 'DISABLED' };

  // 2) consent — RPC has_ai_consent() with the user's JWT
  const authed = createClient(opts.url, opts.anonKey, {
    global: { headers: { Authorization: `Bearer ${opts.userJwt}` } },
  });
  const { data: consentOk, error: consentErr } = await authed.rpc('has_ai_consent');
  if (consentErr) return { ok: false, error: 'NO_AI_CONSENT' };
  if (consentOk !== true) return { ok: false, error: 'NO_AI_CONSENT' };

  // 3) limits — counted in ai_usage with the service role. Without the key the
  // usage table cannot be written, so limits cannot be enforced: refuse rather
  // than allow unlimited calls (FQ-026).
  if (!opts.serviceRoleKey) {
    return { ok: false, error: 'DISABLED' };
  }
  const admin = createClient(opts.url, opts.serviceRoleKey);

  let query = admin
    .from('ai_usage')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', opts.userId);

  if (opts.isAnonymous) {
    const { count } = await query;
    if ((count ?? 0) >= 5) return { ok: false, error: 'LIMIT' };
  } else {
    // MYT day window: today MYT 00:00 (+8, no DST)
    const now = new Date();
    const myt = new Date(now.getTime() + 8 * 3600_000);
    const dayStart = myt.toISOString().slice(0, 10);
    const startUTC = new Date(`${dayStart}T00:00:00+08:00`).toISOString();
    const { count } = await query.gte('created_at', startUTC);
    if ((count ?? 0) >= 50) return { ok: false, error: 'LIMIT' };
  }

  return { ok: true };
}

/** Insert one usage row (service role). Content-free: ok, error code, ms, version, model. */
export async function logUsage(
  admin: SupabaseClient,
  row: {
    userId: string;
    ok: boolean;
    error: string | null;
    ms: number;
    promptVersion: string;
    model: string;
  },
): Promise<void> {
  await admin.from('ai_usage').insert({
    user_id: row.userId,
    ok: row.ok,
    error: row.error,
    ms: row.ms,
    prompt_version: row.promptVersion,
    model: row.model,
  });
}
