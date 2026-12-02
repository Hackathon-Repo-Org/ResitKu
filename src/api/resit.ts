// TASK-041 · Sales resit (FEAT-017, REQ-038, ISS-016: numbering R-0001 per user).
// The resit number is derived from the sale's created_at ordering among the
// user's sales — no separate table, no mutable counter that could race.
// Rendering: canvas → PNG blob for Web Share or download. No public link, no
// buyer details, footer "Resit ini bukan e-Invois" (REQ-030).

import { supabase } from '../lib/supabase';
import type { Result } from '../lib/result';
import { guard } from './errors';
import { formatMoney } from '../lib/money';
import { formatDate } from '../lib/dates';
import type { SaleRow } from './sales';

export type ResitData = {
  businessName: string | null;
  number: string; // R-0001
  date: string; // DD/MM/YYYY
  itemLine: string; // e.g. "Kek Lapis × 2" or "Jumlah harian"
  total: string; // RM12.00
};

// Business name lives on profiles (S13 edits it).
export async function getBusinessName(): Promise<Result<string | null>> {
  return guard(async () => {
    const uid = (await supabase.auth.getSession()).data.session?.user?.id;
    if (!uid) return null;
    const { data, error } = await supabase
      .from('profiles')
      .select('business_name')
      .eq('user_id', uid)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data?.business_name ?? null;
  });
}

export async function saveBusinessName(name: string): Promise<Result<null>> {
  return guard(async () => {
    const uid = (await supabase.auth.getSession()).data.session?.user?.id;
    if (!uid) throw new Error('AUTH_EXPIRED');
    const trimmed = name.trim();
    const { error } = await supabase
      .from('profiles')
      .upsert(
        { user_id: uid, business_name: trimmed.length > 0 ? trimmed.slice(0, 80) : null },
        { onConflict: 'user_id' },
      );
    if (error) throw new Error(error.message);
    return null;
  });
}

// Resit number: 1-based rank of this sale among the user's sales by created_at.
// Two sales created in the same instant share the ranking (stable, no gap).
export async function buildResitData(sale: SaleRow): Promise<Result<ResitData>> {
  return guard(async () => {
    const uid = (await supabase.auth.getSession()).data.session?.user?.id;
    if (!uid) throw new Error('AUTH_EXPIRED');

    const { data: earlier, error } = await supabase
      .from('sales')
      .select('id')
      .eq('user_id', uid)
      .lte('created_at', sale.created_at)
      .order('created_at', { ascending: true });
    if (error) throw new Error(error.message);

    const rank = (earlier ?? []).findIndex((s) => s.id === sale.id) + 1;
    const number = `R-${String(rank > 0 ? rank : 1).padStart(4, '0')}`;

    const biz = await getBusinessName();
    const itemLine =
      sale.kind === 'daily_total'
        ? 'Jumlah harian'
        : `${sale.item_name ?? ''} × ${sale.quantity ?? 1}${sale.discount_sen ? ' (diskaun)' : ''}`;

    return {
      businessName: biz.ok ? biz.data : null,
      number,
      date: formatDate(sale.sale_date),
      itemLine,
      total: formatMoney(sale.total_sen),
    };
  });
}

// Render the resit as a PNG blob (S12 preview, share, download).
// footer.notEinvoice text is passed in by the caller (i18n).
export async function renderResitPng(data: ResitData, footerText: string): Promise<Blob> {
  const W = 480;
  const H = 640;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('VALIDATION: canvas unavailable');

  // paper
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#d0d7de';
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, W - 24, H - 24);

  ctx.fillStyle = '#1f2328';
  ctx.textAlign = 'center';

  // business name (or app name when unset)
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(data.businessName ?? 'ResitKu', W / 2, 80, W - 60);

  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#57606a';
  ctx.fillText(`${data.number} · ${data.date}`, W / 2, 112);

  ctx.strokeStyle = '#d0d7de';
  ctx.beginPath();
  ctx.moveTo(40, 140);
  ctx.lineTo(W - 40, 140);
  ctx.stroke();

  // item line
  ctx.fillStyle = '#1f2328';
  ctx.textAlign = 'left';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(data.itemLine, 48, 185, W - 160);

  // total
  ctx.textAlign = 'right';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(data.total, W - 48, 185);

  // separator
  ctx.beginPath();
  ctx.moveTo(40, 520);
  ctx.lineTo(W - 40, 520);
  ctx.stroke();

  // footer: NOT an e-Invoice (REQ-030)
  ctx.textAlign = 'center';
  ctx.fillStyle = '#57606a';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(footerText, W / 2, 560);
  ctx.fillText('ResitKu', W / 2, 590);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/png'),
  );
  if (!blob) throw new Error('VALIDATION: render failed');
  return blob;
}

// Share (Web Share API when available) or download as fallback (FEAT-017).
export async function shareOrDownload(blob: Blob, fileName: string): Promise<'shared' | 'downloaded'> {
  const file = new File([blob], fileName, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: fileName });
      return 'shared';
    } catch {
      // user cancelled or share failed → fall through to download
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return 'downloaded';
}
