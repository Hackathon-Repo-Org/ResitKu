// MOD-008 · FUNC-023, 024 (§11) + FEAT-015, REQ-031, §8.6.
// startDemo: anonymous sign-in then seed. resetDemo: remove own storage folder,
// then rpc reset. Both isolated per anonymous user by the SQL functions.

import { supabase, sessionUserId } from '../lib/supabase';
import type { Result } from '../lib/result';
import { guard } from './errors';

const bucket = 'receipt-photos';

export async function isDemoUser(): Promise<boolean> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user?.is_anonymous ?? false;
}

// FUNC-023
export async function startDemo(): Promise<Result<null>> {
  return guard(async () => {
    const { error: signInErr } = await supabase.auth.signInAnonymously();
    if (signInErr) throw new Error(signInErr.message);
    const { error: rpcErr } = await supabase.rpc('seed_demo_data');
    if (rpcErr) throw new Error(rpcErr.message);

    // FQ-010: the seeded no-total receipt has photo_path set but no object.
    // Upload the public sample receipt there so the demo receipt view shows a
    // real photo. Best-effort: a failure here must not block the demo itself.
    // FQ-057: a failed photo upload must be VISIBLE in the logs (it used to be
    // swallowed); the demo still starts without the photo.
    await uploadDemoPhoto().catch((e: unknown) =>
      console.error('demo photo upload failed:', e instanceof Error ? e.message : e),
    );
    return null;
  });
}

// Find the demo receipt that has a photo path but no total and upload the
// bundled sample-receipt.jpg to its paths (same object for full and thumb).
async function uploadDemoPhoto(): Promise<void> {
  const uid = await sessionUserId(); // local session, no network (FQ-042)
  if (!uid) return;

  const { data: rows, error } = await supabase
    .from('receipts')
    .select('id, photo_path, thumb_path')
    .eq('user_id', uid)
    .is('total_sen', null)
    .not('photo_path', 'is', null)
    .limit(1);
  if (error || !rows || rows.length === 0) return;

  const receipt = rows[0];
  const res = await fetch('/demo/sample-receipt.jpg');
  if (!res.ok) return;
  const blob = await res.blob();

  const uploads: Promise<unknown>[] = [];
  if (receipt.photo_path) {
    uploads.push(
      supabase.storage
        .from(bucket)
        .upload(receipt.photo_path, blob, { upsert: true, contentType: 'image/jpeg' }),
    );
  }
  if (receipt.thumb_path && receipt.thumb_path !== receipt.photo_path) {
    uploads.push(
      supabase.storage
        .from(bucket)
        .upload(receipt.thumb_path, blob, { upsert: true, contentType: 'image/jpeg' }),
    );
  }
  await Promise.all(uploads);
}

// FUNC-024
export async function resetDemo(): Promise<Result<null>> {
  return guard(async () => {
    const uid = await sessionUserId(); // local session, no network (FQ-042)
    if (!uid) throw new Error('AUTH_EXPIRED');

    // Remove this demo user's photos first (missing objects are fine, but removal
    // errors stop the reset — ISS-034, same honesty rule as deleteReceipt).
    // FQ-072(a): list() errors are fatal (not ignored) and the listing pages
    // past the 100-item default page size.
    for (let from = 0; ; from += 100) {
      const { data: list, error: listErr } = await supabase.storage
        .from(bucket)
        .list(uid, { limit: 100, offset: from });
      if (listErr) throw new Error(listErr.message);
      if (!list || list.length === 0) break;
      const paths = list.map((f) => `${uid}/${f.name}`).filter((p) => !p.endsWith('/'));
      if (paths.length > 0) {
        const { error: removeErr } = await supabase.storage.from(bucket).remove(paths);
        if (removeErr) throw new Error(removeErr.message);
      }
      if (list.length < 100) break;
    }

    const { error: rpcErr } = await supabase.rpc('reset_demo_data');
    if (rpcErr) throw new Error(rpcErr.message);

    // FQ-010/FQ-057: the re-seeded no-total receipt needs its photo object too;
    // a failure is logged (the demo still starts).
    await uploadDemoPhoto().catch((e: unknown) =>
      console.error('demo photo upload failed:', e instanceof Error ? e.message : e),
    );
    return null;
  });
}
