// MOD-006 · FUNC-014, 015, 016 (§11) + FEAT-011, REQ-016, 018.
// Sales keep copies of name/price; deleting a dessert never touches old sales.

import { supabase, sessionUserId } from '../lib/supabase';
import type { Result } from '../lib/result';
import { guard } from './errors';

export type DessertRow = {
  id: string;
  user_id: string;
  name: string;
  price_sen: number;
  created_at: string;
};

// FUNC-014
export async function listDesserts(): Promise<Result<DessertRow[]>> {
  return guard(async () => {
    const { data, error } = await supabase
      .from('desserts')
      .select('*')
      .order('name', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as DessertRow[];
  });
}

// FUNC-015 — insert or update; duplicate name → VALIDATION.
// FQ-072(e): inserts use a CLIENT-generated id + idempotent upsert, so a late
// retry after a lost reply updates the same row instead of tripping the
// unique-name index as a second insert (err.dessertExists).
export async function saveDessert(d: {
  /** existing row id → the UPDATE path (edit mode). */
  id?: string;
  /** FQ-072(e) rework: CLIENT id created once per new-dessert form — the
   * CREATE path upserts with it, so a lost-reply retry upserts the same row. */
  clientId?: string;
  name: string;
  priceSen: number;
}): Promise<Result<DessertRow>> {
  return guard(async () => {
    const uid = await sessionUserId(); // local session, no network (FQ-042)
    if (!uid) throw new Error('AUTH_EXPIRED');

    const name = d.name.trim();
    if (name.length < 1 || name.length > 60) throw new Error('VALIDATION: name length');

    // duplicate name check (err.dessertExists)
    const { data: existing } = await supabase
      .from('desserts')
      .select('id')
      .eq('user_id', uid)
      .ilike('name', name)
      .neq('id', d.id ?? d.clientId ?? '00000000-0000-0000-0000-000000000000')
      .limit(1);
    if (existing && existing.length > 0) throw new Error('VALIDATION: dessertExists');

    if (d.id) {
      const { data, error } = await supabase
        .from('desserts')
        .update({ name, price_sen: d.priceSen })
        .eq('id', d.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as DessertRow;
    }
    // FQ-072(e) rework: the id comes from the CALLER (S10 creates it once per
    // form, like S09's saleId) so a retry after a lost reply upserts the SAME
    // row instead of generating a fresh id and tripping the name index.
    const clientId = d.clientId;
    if (!clientId) throw new Error('VALIDATION: missing dessert client id');
    const { data, error } = await supabase
      .from('desserts')
      .upsert(
        { id: clientId, user_id: uid, name, price_sen: d.priceSen },
        { onConflict: 'id', ignoreDuplicates: true },
      )
      .select()
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) {
      // ignoreDuplicates swallowed the insert → the row exists; confirm it
      const { data: row, error: selErr } = await supabase
        .from('desserts')
        .select('*')
        .eq('id', clientId)
        .maybeSingle();
      if (selErr) throw new Error(selErr.message);
      if (row) return row as DessertRow;
      throw new Error('VALIDATION: dessertExists');
    }
    return data as DessertRow;
  });
}

// FUNC-016
export async function deleteDessert(id: string): Promise<Result<null>> {
  return guard(async () => {
    const { error } = await supabase.from('desserts').delete().eq('id', id);
    if (error) throw new Error(error.message);
    // FQ-050: the confirm select's error must fail the delete — a failed select
    // (e.g. no signal) is NOT proof the row is gone (REQ-027).
    const { data: after, error: afterErr } = await supabase
      .from('desserts')
      .select('id')
      .eq('id', id)
      .maybeSingle();
    if (afterErr) throw new Error(afterErr.message);
    if (after) throw new Error('NOT_DELETED');
    return null;
  });
}
