// FQ-049 / TEST-062 (DB side) · 10 parallel demo calls → exactly 5 reach the
// adapter. ai_reserve_call takes an advisory xact lock and counts the window
// inside one atomic RPC, so parallel requests cannot all pass the count check.
// Runs against the LOCAL stack only (skips without Docker); uses the local dev
// service_role key (public default, not a secret).

import { describe, expect, it } from 'vitest';
import { createClient } from '@supabase/supabase-js';
import { mintServiceRoleJwt } from './mint-service-jwt';

const URL = 'http://127.0.0.1:54321';
const ANON = 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH'; // local dev default key
// FQ-076: the minting helper moved to a shared module (also used by
// local-stack.test.ts cleanup).

async function stackIsRunning(): Promise<boolean> {
  try {
    const res = await fetch(`${URL}/auth/v1/health`, { headers: { apikey: ANON } });
    return res.ok;
  } catch {
    return false;
  }
}

// FQ-096: skip with a clear reason when migration 0008 (ai_reserve_call) is
// not applied — e.g. an older local DB. Must pass after `npx supabase db reset`.
async function aiReserveAvailable(): Promise<boolean> {
  try {
    const admin = createClient(URL, mintServiceRoleJwt());
    const { error } = await admin.rpc('ai_reserve_call', {
      p_user: null,
      p_is_anon: null,
    });
    // present (even if revoked for this caller) vs "Could not find the function"
    return !error || !error.message.includes('Could not find the function');
  } catch {
    return false;
  }
}

const running = await stackIsRunning();
const reserveAvailable = running ? await aiReserveAvailable() : false;
const maybeDescribe = running && reserveAvailable ? describe : describe.skip;

if (running && !reserveAvailable) {
  // Visible in the run output so the skip reason is not a mystery.
  console.warn(
    '[ai-reserve.test] SKIPPED: ai_reserve_call is missing — run `npx supabase db reset` to apply migration 0008_gap_fixes.sql',
  );
}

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

    // FQ-076: cleanup in try/finally — a failed assertion must not leak the user.
    try {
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
    } finally {
      // cleanup: remove the reservation rows and the test user (best effort)
      await admin.from('ai_usage').delete().eq('user_id', uid).then(
        () => undefined,
        () => undefined,
      );
      await admin.auth.admin.deleteUser(uid).then(
        () => undefined,
        () => undefined,
      );
    }
  });
});
