// FEAT-034 / TASK-061 · weekly-summary PNG (canvas, WhatsApp-friendly), the
// same rendering path as the sales resit. Contents: business name if set,
// the week's date range, sales / spending / sales-minus-spending totals,
// counts, top 3 best sellers, footer "Ringkasan sahaja — bukan e-Invois
// atau nasihat cukai". NO buyer details, user id, email or receipt photos.
// Share via navigator.share({files}) when supported; a cancelled share is
// not an error. Otherwise download resitku-minggu-YYYY-MM-DD.png.

import { t } from '../i18n';
import { formatMoney } from './money';
import type { RecordsSummary } from '../api/records';
import type { DateRange } from '../api/records';

export type WeekSummaryInput = {
  businessName: string | null;
  range: DateRange;
  summary: RecordsSummary; // the loaded week summary
};

export async function renderWeekSummaryPng(input: WeekSummaryInput): Promise<Blob> {
  const W = 480;
  const H = 620;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('VALIDATION: canvas unavailable');

  // paper
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#eadfd2';
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, W - 24, H - 24);

  ctx.fillStyle = '#2b2118';
  ctx.textAlign = 'center';

  // title (business name if set, else the app name + "Week Summary")
  let y = 64;
  if (input.businessName) {
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(input.businessName, W / 2, y);
    y += 30;
  }
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(t('msg.weekSummaryTitle'), W / 2, y);
  y += 24;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#6b5e52';
  ctx.fillText(`${input.range.start} – ${input.range.end}`, W / 2, y);

  // totals block
  y += 34;
  ctx.strokeStyle = '#eadfd2';
  ctx.beginPath();
  ctx.moveTo(40, y);
  ctx.lineTo(W - 40, y);
  ctx.stroke();

  const line = (label: string, value: string, rowY: number, bold = false) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#2b2118';
    ctx.font = (bold ? 'bold ' : '') + '17px system-ui, sans-serif';
    ctx.fillText(label, 48, rowY);
    ctx.textAlign = 'right';
    ctx.fillText(value, W - 48, rowY);
    ctx.textAlign = 'center';
  };
  y += 30;
  line(t('label.weekSales'), formatMoney(input.summary.salesSen), y);
  y += 30;
  line(t('label.weekSpend'), formatMoney(input.summary.expenseSen), y);
  y += 30;
  line(t('label.weekNet'), formatMoney(input.summary.netSen), y, true);
  y += 34;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#6b5e52';
  ctx.fillText(
    t('label.weekCounts', { s: input.summary.items.filter((i) => i.type === 'sale').length, r: input.summary.receiptCount }),
    W / 2,
    y,
  );

  // top 3 best sellers (name + qty)
  y += 34;
  ctx.strokeStyle = '#eadfd2';
  ctx.beginPath();
  ctx.moveTo(40, y);
  ctx.lineTo(W - 40, y);
  ctx.stroke();
  y += 26;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillStyle = '#2b2118';
  ctx.fillText(t('label.topSellers'), W / 2, y);
  y += 26;
  ctx.font = '15px system-ui, sans-serif';
  const top3 = input.summary.topSellers.slice(0, 3);
  if (top3.length === 0) {
    ctx.fillStyle = '#6b5e52';
    ctx.fillText(t('msg.nothingRecorded'), W / 2, y);
    y += 26;
  } else {
    for (const ts of top3) {
      ctx.fillStyle = '#2b2118';
      ctx.fillText(`${ts.name} — ${ts.qty}`, W / 2, y);
      y += 26;
    }
  }

  // footer
  ctx.strokeStyle = '#eadfd2';
  ctx.beginPath();
  ctx.moveTo(40, H - 84);
  ctx.lineTo(W - 40, H - 84);
  ctx.stroke();
  ctx.fillStyle = '#6b5e52';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(t('msg.weekSummaryFooter'), W / 2, H - 62);
  ctx.fillStyle = '#2b2118';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('ResitKu', W / 2, H - 38);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/png'),
  );
  if (!blob) throw new Error('VALIDATION: render failed');
  return blob;
}

/** Share when supported, download otherwise; a cancelled share is not an error. */
export async function shareOrDownloadWeekSummary(
  blob: Blob,
  range: DateRange,
): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const datePart = range.end.replace(/-/g, '-'); // YYYY-MM-DD (already ISO)
  const fileName = `resitku-minggu-${datePart}.png`;
  const file = new File([blob], fileName, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: fileName });
      return 'shared';
    } catch (e) {
      // AbortError = user cancelled — not an error.
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
      // other failures fall through to download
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
