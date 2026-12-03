// MOD-005 · FUNC-017–020 (§11) + FEAT-009, 010, 019, REQ-017–021, 027–029.
// Idempotent inserts with client ids; MIXED_SALES_METHOD maps to its error code.

import { supabase, sessionUserId } from '../lib/supabase';
import type { Result } from '../lib/result';
import { guard } from './errors';
import { withSaveGuard } from '../lib/saveGuard';

export type SaleRow = {
  id: string;
  user_id: string;
  sale_date: string;
  kind: 'item' | 'daily_total';
  dessert_id: string | null;
  item_name: string | null;
  unit_price_sen: number | null;
  quantity: number | null;
  discount_sen: number | null;
  total_sen: number;
  version: number;
  created_at: string;
};

export type ItemSaleDraft = {
  id: string;
  saleDate: string;
  dessertId: string | null;
  itemName: string;
  unitPriceSen: number;
  quantity: number;
  discountSen?: number | null;
};

// FUNC-017: saveItemSale — client id; total computed; idempotent insert + confirm select.
export async function saveItemSale(draft: ItemSaleDraft): Promise<Result<SaleRow>> {
  try {
    const uid = await sessionUserId(); // local session, no network (FQ-042)
    if (!uid) throw new Error('AUTH_EXPIRED');

    const discount = draft.discountSen ?? null;
    const total = draft.quantity * draft.unitPriceSen - (discount ?? 0);

    // FQ-051: ONE budget for the whole action (upsert + confirm select) via
    // withSaveGuard — this function has its own try/catch, not guard().
    const row = await withSaveGuard(async () => {
      const { error } = await supabase.from('sales').upsert(
        {
          id: draft.id,
          user_id: uid,
          sale_date: draft.saleDate,
          kind: 'item',
          dessert_id: draft.dessertId,
          item_name: draft.itemName,
          unit_price_sen: draft.unitPriceSen,
          quantity: draft.quantity,
          discount_sen: discount,
          total_sen: total,
        },
        { onConflict: 'id', ignoreDuplicates: true },
      );
      if (error) throw new Error(error.message);

      // Confirming select — "Jualan disimpan" only if this finds the row (REQ-027).
      const { data, error: selErr } = await supabase
        .from('sales')
        .select('*')
        .eq('id', draft.id)
        .single();
      if (selErr) throw new Error(selErr.message);
      const row = data as SaleRow;
      // FQ-074: a late-landed first attempt (ignoreDuplicates swallowed this
      // upsert) means the row may hold her OLD values. If what the row shows
      // differs from what she sent, bring the row up to date with a
      // version-checked update (never silently show old values as "saved").
      if (
        row.quantity !== draft.quantity ||
        row.unit_price_sen !== draft.unitPriceSen ||
        (row.discount_sen ?? null) !== discount ||
        row.item_name !== draft.itemName
      ) {
        // FQ-074 rework: this is a CREATE retry, so the late-landed row must
        // still be the untouched version 1. Any other version means another
        // device edited it after the lost first save → CONFLICT at once (never
        // silently overwrite that edit with our retry).
        if (row.version !== 1) throw new Error('CONFLICT: stale retry over newer row');
        const { data: updated, error: updErr } = await supabase
          .from('sales')
          .update({
            quantity: draft.quantity,
            unit_price_sen: draft.unitPriceSen,
            discount_sen: discount,
            total_sen: draft.quantity * draft.unitPriceSen - (discount ?? 0),
          })
          .eq('id', draft.id)
          .eq('version', 1)
          .select();
        if (updErr) throw new Error(updErr.message);
        if (updated && updated.length > 0) return updated[0] as SaleRow;
        // select/update race → do NOT report her values as saved
        throw new Error('CONFLICT: stale retry over newer row');
      }
      return row;
    });
    return { ok: true, data: row };
  } catch (e) {
    return guard(async () => {
      throw e;
    }) as never;
  }
}

// FUNC-018: saveDailyTotal — maps MIXED_SALES_METHOD.
export async function saveDailyTotal(draft: {
  id: string;
  saleDate: string;
  totalSen: number;
}): Promise<Result<SaleRow>> {
  return guard(async () => {
    const uid = await sessionUserId(); // local session, no network (FQ-042)
    if (!uid) throw new Error('AUTH_EXPIRED');

    const { error } = await supabase.from('sales').upsert(
      {
        id: draft.id,
        user_id: uid,
        sale_date: draft.saleDate,
        kind: 'daily_total',
        total_sen: draft.totalSen,
      },
      { onConflict: 'id', ignoreDuplicates: true },
    );
    if (error) throw new Error(error.message);

    const { data, error: selErr } = await supabase
      .from('sales')
      .select('*')
      .eq('id', draft.id)
      .single();
    if (selErr) throw new Error(selErr.message);
    return data as SaleRow;
  });
}

export async function getSale(id: string): Promise<Result<SaleRow>> {
  return guard(async () => {
    const { data, error } = await supabase.from('sales').select('*').eq('id', id).single();
    if (error) {
      if (error.code === 'PGRST116') throw new Error('NOT_FOUND');
      throw new Error(error.message);
    }
    return data as SaleRow;
  });
}

// FUNC-019: updateSale — version check as FUNC-012. Empty result → CONFLICT
// (no .single(), so a 0-row update returns [] instead of an error — ISS-035).
export async function updateSale(
  id: string,
  version: number,
  fields: Partial<Omit<SaleRow, 'id' | 'user_id' | 'version' | 'created_at' | 'updated_at'>>,
): Promise<Result<SaleRow>> {
  return guard(async () => {
    const { data, error } = await supabase
      .from('sales')
      .update(fields)
      .eq('id', id)
      .eq('version', version)
      .select();
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) throw new Error('CONFLICT: version mismatch');
    return data[0] as SaleRow;
  });
}

// FUNC-020: deleteSale — confirm row gone.
export async function deleteSale(id: string): Promise<Result<null>> {
  return guard(async () => {
    const { error } = await supabase.from('sales').delete().eq('id', id);
    if (error) throw new Error(error.message);
    // FQ-050: the confirm select's error must fail the delete — a failed select
    // (e.g. no signal) is NOT proof the row is gone (REQ-027).
    const { data: after, error: afterErr } = await supabase
      .from('sales')
      .select('id')
      .eq('id', id)
      .maybeSingle();
    if (afterErr) throw new Error(afterErr.message);
    if (after) throw new Error('NOT_DELETED');
    return null;
  });
}
