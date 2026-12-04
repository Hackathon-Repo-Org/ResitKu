// MOD-003/004 · FUNC-007–013 (§11) + FEAT-005–008, REQ-004–015, 027–029.
// Truthful save: success only after the confirming select (§19 note 2).
// Idempotent: client-generated ids + upsert-on-id make retries safe (REQ-029).

import { supabase, sessionUserId } from '../lib/supabase';
import type { Result } from '../lib/result';
import { err, ok } from '../lib/result';
import { guard, mapError } from './errors';
import { normalizeSupplier } from '../lib/supplier';
import { withSaveGuard } from '../lib/saveGuard';

export type ReceiptRow = {
  id: string;
  user_id: string;
  receipt_date: string;
  supplier_name: string | null;
  category: string | null;
  total_sen: number | null;
  tax_sen: number | null;
  photo_path: string | null;
  thumb_path: string | null;
  version: number;
  created_at: string;
};

export type ReceiptDraft = {
  id: string;
  receiptDate: string;
  supplier: string | null;
  category: string | null;
  totalSen: number | null;
  taxSen: number | null;
  photo?: { full: Blob; thumb: Blob } | null;
};

const bucket = 'receipt-photos';

// FUNC-007: saveReceipt ---------------------------------------------------------
// 1) upload full + thumb with upsert:true  2) insert row with client id, upsert,
// ignoreDuplicates  3) select the row by id; success only if found.
export async function saveReceipt(draft: ReceiptDraft): Promise<Result<ReceiptRow>> {
  try {
    const uid = await sessionUserId(); // local session, no network (FQ-042)
    if (!uid) return err('AUTH_EXPIRED');

    // FQ-051: ONE budget for the whole action (photo uploads + upsert + confirm
    // select) — withSaveGuard hard-times-out at 20 s; no separate per-step guards.
    const row = await withSaveGuard(async () => {
      if (draft.photo) {
        const { error: e1 } = await supabase.storage.from(bucket).upload(
          `${uid}/${draft.id}.jpg`,
          draft.photo.full,
          { upsert: true, contentType: 'image/jpeg' },
        );
        if (e1 && !ignoredUploadError(e1)) throw new Error(e1.message);
        const { error: e2 } = await supabase.storage.from(bucket).upload(
          `${uid}/${draft.id}_thumb.jpg`,
          draft.photo.thumb,
          { upsert: true, contentType: 'image/jpeg' },
        );
        if (e2 && !ignoredUploadError(e2)) throw new Error(e2.message);
      }

      const { error } = await supabase.from('receipts').upsert(
        {
          id: draft.id,
          user_id: uid,
          receipt_date: draft.receiptDate,
          supplier_name: draft.supplier ? draft.supplier.trim().slice(0, 80) : null,
          category: draft.category || null,
          total_sen: draft.totalSen,
          tax_sen: draft.taxSen,
          photo_path: draft.photo ? `${uid}/${draft.id}.jpg` : null,
          thumb_path: draft.photo ? `${uid}/${draft.id}_thumb.jpg` : null,
        },
        { onConflict: 'id', ignoreDuplicates: true },
      );
      if (error) throw new Error(error.message);

      // Step 3: the confirming select — "Resit disimpan" only if this finds the row.
      const { data, error: selErr } = await supabase
        .from('receipts')
        .select('*')
        .eq('id', draft.id)
        .single();
      if (selErr) throw new Error(selErr.message);
      const row = data as ReceiptRow;
      // FQ-074: the upsert above can be IGNORED when a lost first attempt
      // already committed this id — the row would hold her OLD values while
      // "Resit disimpan" is shown. Compare and, if different, run a
      // version-checked update (or CONFLICT when edited elsewhere).
      if (
        (row.supplier_name ?? null) !== (draft.supplier ? draft.supplier.trim().slice(0, 80) : null) ||
        (row.total_sen ?? null) !== (draft.totalSen ?? null) ||
        (row.tax_sen ?? null) !== (draft.taxSen ?? null) ||
        (row.category ?? null) !== (draft.category || null) ||
        row.receipt_date !== draft.receiptDate
      ) {
        // FQ-074 rework: a CREATE retry must find the untouched version 1;
        // anything else means another device edited the late-landed row →
        // CONFLICT at once, never a silent overwrite.
        if (row.version !== 1) throw new Error('CONFLICT: stale retry over newer row');
        const { data: updated, error: updErr } = await supabase
          .from('receipts')
          .update({
            receipt_date: draft.receiptDate,
            supplier_name: draft.supplier ? draft.supplier.trim().slice(0, 80) : null,
            category: draft.category || null,
            total_sen: draft.totalSen,
            tax_sen: draft.taxSen,
          })
          .eq('id', draft.id)
          .eq('version', 1)
          .select();
        if (updErr) throw new Error(updErr.message);
        if (updated && updated.length > 0) return updated[0] as ReceiptRow;
        // select/update race → do NOT report her values as saved
        throw new Error('CONFLICT: stale retry over newer row');
      }
      return row;
    });
    return ok(row);
  } catch (e) {
    if (mapError(e) === 'TIMEOUT') return err('TIMEOUT');
    return guard(async () => {
      throw e;
    }) as never;
  }
}

// FUNC-008: findDuplicateReceipt ---------------------------------------------------
// Uses eq on the exact normalised name: ilike would treat % and _ in a supplier
// name as wildcards and match the wrong rows (ISS-037).
export async function findDuplicateReceipt(
  supplier: string,
  date: string,
  totalSen: number,
  excludeId?: string,
): Promise<Result<ReceiptRow | null>> {
  return guard(async () => {
    let query = supabase
      .from('receipts')
      .select('*')
      .eq('receipt_date', date)
      .eq('total_sen', totalSen)
      .eq('supplier_norm', normalizeSupplier(supplier))
      .limit(1);
    if (excludeId) query = query.neq('id', excludeId);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data?.[0] as ReceiptRow) ?? null;
  });
}

// FUNC-009: listRecentSuppliers ----------------------------------------------------
export async function listRecentSuppliers(limit = 6): Promise<Result<string[]>> {
  return guard(async () => {
    const { data, error } = await supabase
      .from('receipts')
      .select('supplier_name, created_at')
      .not('supplier_name', 'is', null)
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    const seen = new Set<string>();
    const names: string[] = [];
    for (const row of data ?? []) {
      const name = row.supplier_name as string;
      const key = normalizeSupplier(name);
      if (!seen.has(key)) {
        seen.add(key);
        names.push(name);
        if (names.length >= limit) break;
      }
    }
    return names;
  });
}

// FUNC-010: searchReceipts ---------------------------------------------------------
// Search text wildcards (% _) are escaped (ISS-037); thumbnails use one batched
// createSignedUrls call instead of one request per row.
export async function searchReceipts(params: {
  text?: string;
  date?: string;
  incompleteOnly?: boolean;
  limit?: number;
  // FQ-090 / FEAT-028: category filter (null = receipts with no category,
  // undefined = all), total range (an amount filter leaves out receipts with
  // no total) and sort (newest = the default order; totalHigh/totalLow sort by
  // total_sen with nulls last, then newest).
  category?: 'bahan_mentah' | 'pembungkusan' | 'lain_lain' | null;
  minSen?: number;
  maxSen?: number;
  sort?: 'newest' | 'totalHigh' | 'totalLow';
}): Promise<Result<(ReceiptRow & { thumbUrl: string | null })[]>> {
  return guard(async () => {
    // FQ-090 rework: the sort happens IN THE QUERY, before .limit — sorting the
    // newest 50 rows in the browser missed older big receipts. totalHigh /
    // totalLow order by total_sen with nulls LAST (nullsFirst: false), then the
    // newest first; 'newest' keeps the plain date/created_at order.
    let query = supabase.from('receipts').select('*');
    if (params.sort === 'totalHigh') {
      query = query
        .order('total_sen', { ascending: false, nullsFirst: false })
        .order('receipt_date', { ascending: false })
        .order('created_at', { ascending: false });
    } else if (params.sort === 'totalLow') {
      query = query
        .order('total_sen', { ascending: true, nullsFirst: false })
        .order('receipt_date', { ascending: false })
        .order('created_at', { ascending: false });
    } else {
      query = query
        .order('receipt_date', { ascending: false })
        .order('created_at', { ascending: false });
    }
    query = query.limit(params.limit ?? 50);
    if (params.text && params.text.trim()) {
      query = query.ilike('supplier_norm', `%${escapeLike(normalizeSupplier(params.text))}%`);
    }
    if (params.date) query = query.eq('receipt_date', params.date);
    if (params.incompleteOnly) {
      query = query.or('supplier_name.is.null,total_sen.is.null');
    }
    // FQ-090: category — a specific key eq, null = category IS NULL
    if (params.category === null) {
      query = query.is('category', null);
    } else if (params.category) {
      query = query.eq('category', params.category);
    }
    // FQ-090: total range — any amount filter leaves out no-total receipts
    if (params.minSen !== undefined) query = query.gte('total_sen', params.minSen);
    if (params.maxSen !== undefined) query = query.lte('total_sen', params.maxSen);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as ReceiptRow[];

    const thumbPaths = rows.map((r) => r.thumb_path).filter((p): p is string => Boolean(p));
    const urlByPath = new Map<string, string>();
    if (thumbPaths.length > 0) {
      const { data: signed, error: signErr } = await supabase.storage
        .from(bucket)
        .createSignedUrls(thumbPaths, 3600);
      if (signErr) throw new Error(signErr.message);
      for (const s of signed ?? []) {
        const p = s.path ?? s.error?.split('/').slice(0, 2).join('/');
        if (p && s.signedUrl) urlByPath.set(p, s.signedUrl);
      }
    }
    // FQ-090 rework: no client-side sort — the query orders before .limit.
    return rows.map((r) => ({ ...r, thumbUrl: r.thumb_path ? urlByPath.get(r.thumb_path) ?? null : null }));
  });
}

// Postgres LIKE escapes: backslash the wildcards so % and _ match literally.
function escapeLike(s: string): string {
  return s.replace(/([%_\\])/g, '\\$1');
}

// FUNC-011: getReceipt -------------------------------------------------------------
export async function getReceipt(id: string): Promise<Result<ReceiptRow & { photoUrl: string | null }>> {
  return guard(async () => {
    const { data, error } = await supabase.from('receipts').select('*').eq('id', id).single();
    if (error) {
      if (error.code === 'PGRST116') throw new Error('NOT_FOUND');
      throw new Error(error.message);
    }
    const row = data as ReceiptRow;
    return { ...row, photoUrl: await signedUrl(row.photo_path, 3600) };
  });
}

// FUNC-012: updateReceipt ------------------------------------------------------------
// Version-checked update: an empty result set (0 matching rows) → CONFLICT
// (no silent overwrite, REQ-013). Uses .select() without .single() so an empty
// update returns [] instead of a PostgREST error (ISS-035).
// Photo replacement (FQ-005 / ISS-038): the new photo goes to a UNIQUE path per
// attempt (…/id-<uuid>.jpg, FQ-052 — never the version, so a lost-reply retry
// cannot overwrite the object the saved row points at) and the row is updated
// ONCE with both fields and the new paths. On CONFLICT or any update error the
// just-uploaded objects are removed ONLY if the row does not already use them
// (a committed-but-lost-reply first attempt must keep its photo).
export async function updateReceipt(
  id: string,
  version: number,
  fields: Partial<Omit<ReceiptRow, 'id' | 'user_id' | 'version' | 'created_at' | 'updated_at'>>,
  photo?: { full: Blob; thumb: Blob },
): Promise<Result<ReceiptRow>> {
  return guard(async () => {
    const uid = await sessionUserId(); // local session, no network (FQ-042)
    if (!uid) throw new Error('AUTH_EXPIRED');

    // Read the current row first: needed for the old photo paths and the
    // photo-or-total invariant (REQ-004) when fields change them.
    const { data: current, error: getErr } = await supabase
      .from('receipts')
      .select('photo_path, thumb_path, total_sen')
      .eq('id', id)
      .maybeSingle();
    if (getErr) throw new Error(getErr.message);
    if (!current) throw new Error('NOT_FOUND');

    const willHavePhoto = photo ? true : current.photo_path !== null;
    const willHaveTotal =
      fields.total_sen !== undefined ? fields.total_sen !== null : current.total_sen !== null;
    if (!willHavePhoto && !willHaveTotal) {
      // REQ-004: the edit would strip both the photo and the total — refuse.
      throw new Error('VALIDATION: receipt needs a photo or a total');
    }

    if (photo) {
      // FQ-052: a fresh unique suffix per attempt. A retry after a lost reply
      // uploads to a NEW object instead of overwriting the one the (already
      // committed) row points at.
      const unique = crypto.randomUUID();
      const newPath = `${uid}/${id}-${unique}.jpg`;
      const thumbPath = `${uid}/${id}-${unique}_thumb.jpg`;
      const { error: e1 } = await supabase.storage
        .from(bucket)
        .upload(newPath, photo.full, { upsert: true, contentType: 'image/jpeg' });
      if (e1 && !ignoredUploadError(e1)) throw new Error(e1.message);
      const { error: e2 } = await supabase.storage
        .from(bucket)
        .upload(thumbPath, photo.thumb, { upsert: true, contentType: 'image/jpeg' });
      if (e2 && !ignoredUploadError(e2)) throw new Error(e2.message);

      // FQ-008 + FQ-052: if the row update fails below (e.g. CONFLICT), remove
      // the just-uploaded objects only when the saved row does not point at
      // them — the first attempt of a lost-reply retry already committed, and
      // its objects are the row's photo now. Removal is best-effort: a cleanup
      // failure is not surfaced over the original error.
      const rowPaths = new Set(
        [current.photo_path, current.thumb_path].filter((p): p is string => Boolean(p)),
      );
      const cleanupNew = () =>
        Promise.all(
          [newPath, thumbPath]
            .filter((p) => !rowPaths.has(p))
            .map((p) =>
              supabase.storage
                .from(bucket)
                .remove([p])
                .then(
                  () => undefined,
                  () => undefined,
                ),
            ),
        ).then(() => undefined);

      const patch: Record<string, unknown> = { ...fields };
      patch.photo_path = newPath;
      patch.thumb_path = thumbPath;

      // One version-checked update commits the whole edit.
      const { data, error } = await supabase
        .from('receipts')
        .update(patch)
        .eq('id', id)
        .eq('version', version)
        .select();
      if (error) {
        await cleanupNew();
        throw new Error(error.message);
      }
      if (!data || data.length === 0) {
        await cleanupNew();
        throw new Error('CONFLICT: version mismatch');
      }

      // Row committed: clean up the OLD photo objects, never the ones the row
      // now uses (FQ-052). Missing objects are fine; errors are non-fatal
      // because the row already points at the new photo.
      const stalePaths = [...rowPaths].filter((p) => p !== newPath && p !== thumbPath);
      if (stalePaths.length > 0) {
        await supabase.storage.from(bucket).remove(stalePaths);
      }
      return data[0] as ReceiptRow;
    }

    const { data, error } = await supabase
      .from('receipts')
      .update({ ...fields })
      .eq('id', id)
      .eq('version', version)
      .select();
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) throw new Error('CONFLICT: version mismatch');
    return data[0] as ReceiptRow;
  });
}

// FUNC-013: deleteReceipt -------------------------------------------------------------
// 1) remove both storage objects (missing = fine, but removal ERRORS are fatal —
//    "Dipadam" must never show while the photo still exists, ISS-034 / REQ-014)
// 2) delete row  3) confirm row gone.
export async function deleteReceipt(id: string): Promise<Result<null>> {
  return guard(async () => {
    const uid = await sessionUserId(); // local session, no network (FQ-042)
    if (!uid) throw new Error('AUTH_EXPIRED');

    const { data, error: findErr } = await supabase
      .from('receipts')
      .select('photo_path, thumb_path')
      .eq('id', id)
      .single();
    if (findErr && findErr.code !== 'PGRST116') throw new Error(findErr.message);

    if (data?.photo_path) {
      const paths = [data.photo_path];
      if (data.thumb_path) paths.push(data.thumb_path);
      const { error: removeErr } = await supabase.storage.from(bucket).remove(paths);
      if (removeErr) throw new Error(removeErr.message); // photo removal failed → stop before deleting the row
    }

    const { error: delErr } = await supabase.from('receipts').delete().eq('id', id);
    if (delErr) throw new Error(delErr.message);

    // Step 3: confirm the row is gone before showing "Dipadam" (REQ-027).
    // FQ-050: the confirm select's error must fail the delete — a failed select
    // (e.g. no signal) is NOT proof the row is gone.
    const { data: after, error: afterErr } = await supabase
      .from('receipts')
      .select('id')
      .eq('id', id)
      .maybeSingle();
    if (afterErr) throw new Error(afterErr.message);
    if (after) throw new Error('NOT_DELETED: row still present');
    return null;
  });
}

async function signedUrl(path: string | null, expiresIn: number): Promise<string | null> {
  if (!path) return null;
  const { data } = await supabase.storage.from(bucket).createSignedUrl(path, expiresIn);
  return data?.signedUrl ?? null;
}

// Storage upsert on an existing object sometimes surfaces as a duplicate error;
// upsert:true normally handles it, so treat residual "already exists" as success.
function ignoredUploadError(e: { message: string }): boolean {
  return e.message.includes('The resource already exists') || e.message.includes('duplicate');
}
