// FQ-049 / TEST-062 (DB side) · 10 parallel demo calls → exactly 5 reach the
// adapter. ai_reserve_call takes an advisory xact lock and counts the window
// inside one atomic RPC, so parallel requests cannot all pass the count check.
// Runs against the LOCAL stack only (skips without Docker); uses the local dev
// service_role key (public default, not a secret).

import { describe, expect, it } from 'vitest';
import { createClient } from '@supabase/supabase-js';

const URL = 'http://127.0.0.1:54321';
const ANON = 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH'; // local dev default key
// Supabase's documented LOCAL dev JWT secret (not a secret in production; the
// local stack always boots with it). A service_role JWT is minted from it.
const LOCAL_JWT_SECRET = 'super-secret-jwt-token-with-at-least-32-characters-long';

function mintServiceRoleJwt(): string {
  const b64 = (d: string) => Buffer.from(d).toString('base64url');
  const header = b64(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = b64(
    JSON.stringify({
      role: 'service_role',
      iss: 'supabase-demo',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 3600,
    }),
  );
  const sig = Buffer.from(
    `${header}.${payload}`,
  ).toString();
  const crypto = require('node:crypto');
  const signed = crypto
    .createHmac('sha256', LOCAL_JWT_SECRET)
    .update(`${header}.${payload}`)
    .digest('base64url');
  void sig;
  return `${header}.${payload}.${signed}`;
}

async function stackIsRunning(): Promise<boolean> {
  try {
    const res = await fetch(`${URL}/auth/v1/health`, { headers: { apikey: ANON } });
    return res.ok;
  } catch {
    return false;
  }
}

const running = await stackIsRunning();
const maybeDescribe = running ? describe : describe.skip;

maybeDescribe('FQ-049 / TEST-062: race-safe AI reservations (local DB)', () => {
  it('10 parallel ai_reserve_call reservations for one anon user grant exactly 5', { timeout: 30000 }, async () => {
    const admin = createClient(URL, mintServiceRoleJwt());
    // A real auth user satisfies ai_usage.user_id FK; the flag is passed per call.
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email: `vitest-ai-${Date.now()}@test.local`,
      email_confirm: true,
    });
    if (createErr || !created?.user) throw new Error('auth user create failed: ' + createErr?.message);
    const uid = created.user.id;

    const results = await Promise.all(
      Array.from({ length: 10 }, () =>
        admin.rpc('ai_reserve_call', { p_user: uid, p_is_anon: true }),
      ),
    );
    const granted = results.filter((r) => r.data).length;
    const refused = results.filter((r) => r.data === null).length;
    expect(granted).toBe(5);
    expect(refused).toBe(5);
    expect(results.every((r) => !r.error)).toBe(true);

    // real-user limit: same user, is_anon=false → daily window, far under 50
    const { data: one, error: realErr } = await admin.rpc('ai_reserve_call', {
      p_user: uid,
      p_is_anon: false,
    });
    expect(realErr).toBeNull();
    expect(one).not.toBeNull();

    // cleanup: remove the reservation rows and the test user
    await admin.from('ai_usage').delete().eq('user_id', uid);
    await admin.auth.admin.deleteUser(uid);
  });
});
