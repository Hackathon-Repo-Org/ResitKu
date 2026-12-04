// TASK-045.4 · integration tests against the LOCAL Supabase stack (Docker).
// They probe http://127.0.0.1:54321 first and skip cleanly when the stack is not
// running, so `npm test` stays green without Docker (TASK-045 acceptance).
// Covers: FUNC-007 (double save = one row), FUNC-012/019 (stale version →
// CONFLICT), FUNC-013 (delete leaves no row), FUNC-017/018 (MIXED_SALES_METHOD),
// FUNC-021 (totals incl. a no-total receipt; RM0.10 + RM0.20 = RM0.30).
// A dedicated test user is created per run; no real data is touched.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { mintServiceRoleJwt } from '../mint-service-jwt';
import { todayMYT, monthRangeMYT } from '../../lib/dates';
import { parseMoney, sumSen } from '../../lib/money';

const URL = 'http://127.0.0.1:54321';
const ANON = 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH'; // local dev default key
// FQ-076: the service_role JWT (local dev secret) lets afterAll delete the
// test user it created — no leftover accounts per run.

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

let client: SupabaseClient;
let uid: string;
// FQ-076: the exact email this run created, deleted in afterAll.
let testEmail: string | null = null;

beforeAll(async () => {
  if (!running) return;
  client = createClient(URL, ANON);
  const email = `vitest-${Date.now()}@test.local`;
  testEmail = email;
  const { data, error } = await client.auth.signUp({ email, password: 'testpass123!' });
  if (error || !data.session) throw new Error('test user signup failed: ' + error?.message);
  uid = data.session.user.id;

  // consent so writes are allowed (TEST-049 premise inverted for setup).
  // FQ-024: use the CURRENT notice_version from app_config, not a hard-coded 1.
  const { data: cfg } = await client.from('app_config').select('value').eq('key', 'notice_version').single();
  const noticeVersion = cfg ? Number(cfg.value) : 1;
  const c = await client
    .from('consents')
    .insert({ user_id: uid, notice_version: noticeVersion, kind: 'notice', choice: 'agree' });
  if (c.error) throw new Error('consent setup failed: ' + c.error.message);
});

// FQ-076: delete the ONE user this run created (rows go by cascade), so test
// runs leave no accounts in the local Supabase. Only this run's email is
// removed — never other accounts (e.g. the owner's).
afterAll(async () => {
  if (!running || !testEmail) return;
  const admin = createClient(URL, mintServiceRoleJwt());
  const { data: listed, error: listErr } = await admin.auth.admin.listUsers({ perPage: 200 });
  if (listErr) return; // best effort: never fail the suite on cleanup
  for (const u of listed.users) {
    if (u.email === testEmail) {
      await admin.auth.admin.deleteUser(u.id);
    }
  }
});

maybeDescribe('integration: FUNC-007 idempotent receipt save', () => {
  it('saving twice with the same client id creates exactly one row', async () => {
    const id = crypto.randomUUID();
    const row = {
      id,
      user_id: uid,
      receipt_date: todayMYT(),
      total_sen: 1234,
      supplier_name: 'Kedai Vitest',
    };
    for (let i = 0; i < 2; i++) {
      const { error } = await client
        .from('receipts')
        .upsert(row, { onConflict: 'id', ignoreDuplicates: true });
      expect(error, 'upsert should not error').toBeNull();
    }
    const { count } = await client
      .from('receipts')
      .select('*', { count: 'exact', head: true })
      .eq('id', id);
    expect(count).toBe(1);
  });
});

maybeDescribe('integration: FUNC-012 version conflict (ISS-035)', () => {
  it('updating with a stale version returns an empty result → CONFLICT in the app', async () => {
    const id = crypto.randomUUID();
    await client.from('receipts').insert({
      id,
      user_id: uid,
      receipt_date: todayMYT(),
      total_sen: 5000,
    });

    // first update with the current version succeeds
    const u1 = await client
      .from('receipts')
      .update({ total_sen: 6000 })
      .eq('id', id)
      .eq('version', 1)
      .select();
    expect(u1.error).toBeNull();
    expect(u1.data?.length).toBe(1);

    // second update with the SAME (now stale) version must return nothing
    const u2 = await client
      .from('receipts')
      .update({ total_sen: 7000 })
      .eq('id', id)
      .eq('version', 1)
      .select();
    expect(u2.error).toBeNull();
    expect(u2.data?.length ?? 0).toBe(0); // empty → the API layer maps to CONFLICT

    // and the row kept the first update's value (no silent overwrite, REQ-013)
    const { data } = await client.from('receipts').select('total_sen, version').eq('id', id).single();
    expect(data?.total_sen).toBe(6000);
    expect(data?.version).toBe(2);
  });
});

maybeDescribe('integration: FUNC-013 delete removes the row', () => {
  it('after delete, the row is gone (DB-side half; storage half covered by local-storage-check)', async () => {
    const id = crypto.randomUUID();
    await client.from('receipts').insert({
      id,
      user_id: uid,
      receipt_date: todayMYT(),
      total_sen: 900,
    });
    const { error } = await client.from('receipts').delete().eq('id', id);
    expect(error).toBeNull();
    const { data } = await client.from('receipts').select('id').eq('id', id).maybeSingle();
    expect(data).toBeNull();
  });
});

maybeDescribe('integration: FUNC-017/018 MIXED_SALES_METHOD (REQ-019)', () => {
  it('refuses a daily total on a day that already has item sales', async () => {
    const day = todayMYT();
    await client.from('sales').insert({
      id: crypto.randomUUID(),
      user_id: uid,
      sale_date: day,
      kind: 'item',
      item_name: 'Kek',
      unit_price_sen: 500,
      quantity: 1,
      total_sen: 500,
    });
    const { error } = await client.from('sales').insert({
      id: crypto.randomUUID(),
      user_id: uid,
      sale_date: day,
      kind: 'daily_total',
      total_sen: 9000,
    });
    expect(error?.message).toContain('MIXED_SALES_METHOD');
  });

  // TASK-038 / TEST-026: a daily total saves when the day has no sales.
  it('saves a daily total on a fresh day, and refuses a second one', async () => {
    const day = '2026-02-10';
    const id = crypto.randomUUID();
    const { error } = await client.from('sales').insert({
      id,
      user_id: uid,
      sale_date: day,
      kind: 'daily_total',
      total_sen: 5000,
    });
    expect(error, 'first daily total should save').toBeNull();

    const { data } = await client.from('sales').select('*').eq('id', id).single();
    expect(data.kind).toBe('daily_total');
    expect(data.total_sen).toBe(5000);
    expect(data.item_name).toBeNull(); // daily shape: no item fields (REQ-036)

    const second = await client.from('sales').insert({
      id: crypto.randomUUID(),
      user_id: uid,
      sale_date: day,
      kind: 'daily_total',
      total_sen: 6000,
    });
    expect(second.error?.message).toContain('duplicate key'); // partial unique index
  });

  // TASK-038 / TEST-027: item sale refused on a day that already has a daily total.
  it('refuses an item sale on a day that has a daily total', async () => {
    const day = '2026-03-11';
    await client.from('sales').insert({
      id: crypto.randomUUID(),
      user_id: uid,
      sale_date: day,
      kind: 'daily_total',
      total_sen: 7000,
    });
    const { error } = await client.from('sales').insert({
      id: crypto.randomUUID(),
      user_id: uid,
      sale_date: day,
      kind: 'item',
      item_name: 'Kek',
      unit_price_sen: 500,
      quantity: 1,
      total_sen: 500,
    });
    expect(error?.message).toContain('MIXED_SALES_METHOD');
  });
});

maybeDescribe('integration: TASK-039 monthly summary (FEAT-013, REQ-037)', () => {
  it('month range covers the whole calendar month in MYT', async () => {
    // Insert one sale on the first and one on the last day of the current month,
    // then query by exact ids: other tests in this run also have sales this month.
    const { start, end } = monthRangeMYT();
    const firstId = crypto.randomUUID();
    const lastId = crypto.randomUUID();
    await client.from('sales').insert([
      {
        id: firstId,
        user_id: uid,
        sale_date: start,
        kind: 'daily_total',
        total_sen: 1000,
      },
      {
        id: lastId,
        user_id: uid,
        sale_date: end,
        kind: 'item',
        item_name: 'Kek',
        unit_price_sen: 200,
        quantity: 1,
        total_sen: 200,
      },
    ]);
    // start and end differ unless the month has a single day, so REQ-019 holds.
    const { data, error } = await client
      .from('sales')
      .select('sale_date, total_sen')
      .in('id', [firstId, lastId]);
    expect(error).toBeNull();
    expect(data?.length).toBe(2);
    const first = data?.find((s) => s.sale_date === start);
    const last = data?.find((s) => s.sale_date === end);
    expect(first?.total_sen).toBe(1000); // first day included in the month range
    expect(last?.total_sen).toBe(200); // last day included in the month range
  });
});

maybeDescribe('integration: FUNC-021 records summary (REQ-007, TEST-053)', () => {
  it('totals only count receipts that have a total; sen arithmetic is exact', async () => {
    // Fresh date to avoid interference from other tests: use a fixed past date.
    const day = '2026-01-15';
    await client.from('receipts').insert([
      { id: crypto.randomUUID(), user_id: uid, receipt_date: day, total_sen: 10 }, // RM0.10
      { id: crypto.randomUUID(), user_id: uid, receipt_date: day, total_sen: 20 }, // RM0.20
      { id: crypto.randomUUID(), user_id: uid, receipt_date: day, total_sen: null, photo_path: 'x/y.jpg' }, // no total
    ]);
    const { data, error } = await client
      .from('receipts')
      .select('total_sen')
      .eq('user_id', uid)
      .eq('receipt_date', day);
    expect(error).toBeNull();
    expect(data?.length).toBe(3);

    const withTotal = (data ?? []).filter((r) => r.total_sen !== null);
    expect(withTotal.length).toBe(2); // the no-total receipt is excluded (REQ-007)
    const noTotalCount = data!.length - withTotal.length;
    expect(noTotalCount).toBe(1);

    // TEST-053: 0.10 + 0.20 = RM0.30 exactly (integer sen)
    const a = parseMoney('0.10');
    const b = parseMoney('0.20');
    expect(a.ok && b.ok).toBe(true);
    if (a.ok && b.ok) {
      expect(sumSen([a.sen, b.sen])).toBe(30);
    }
  });
});
