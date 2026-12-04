// FQ-089 / FEAT-027 · CSV export of a loaded records period (month tab).
// RFC 4180: comma separator, CRLF line ends, quoting for , " and line breaks
// (a " is doubled). Formula guard: text cells starting with = + - @ tab or CR
// get a leading apostrophe. UTF-8 BOM first so Excel shows BM text right.
// No ids, photo paths, user id or email in the file.

import { t } from '../i18n';
import type { RecordsSummary } from '../api/records';

function csvField(text: string): string {
  // formula guard first: a leading ', +, -, @, tab or CR in a TEXT cell
  let v = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  if (v.includes('"') || v.includes(',') || v.includes('\n') || v.includes('\r')) {
    v = `"${v.replace(/"/g, '""')}"`;
  }
  return v;
}

/** Integer sen → "12.50" (plain number, 2 decimals, dot; empty when null). */
function moneyCell(sen: number | null | undefined): string {
  if (sen === null || sen === undefined) return '';
  const sign = sen < 0 ? '-' : '';
  const abs = Math.abs(Math.trunc(sen));
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

function numCell(n: number | null | undefined): string {
  return n === null || n === undefined ? '' : String(n);
}

export function recordsToCsv(summary: RecordsSummary): string {
  const headers = [
    t('csv.type'), t('csv.date'), t('csv.name'), t('csv.category'),
    t('csv.quantity'), t('csv.unitPrice'), t('csv.discount'), t('csv.total'),
  ];
  const rows: string[][] = [headers.map(csvField)];

  // oldest first (the summary's items are newest-first)
  const items = [...summary.items].reverse();
  for (const it of items) {
    if (it.type === 'sale') {
      const s = it.row;
      rows.push([
        csvField(t('csv.sale')),
        csvField(s.sale_date),
        csvField(s.item_name ?? t('label.dailyTotal')),
        csvField(''), // sales have no category
        csvField(numCell(s.quantity)),
        csvField(moneyCell(s.unit_price_sen)),
        csvField(moneyCell(s.discount_sen)),
        csvField(moneyCell(s.total_sen)),
      ]);
    } else {
      const r = it.row;
      rows.push([
        csvField(t('csv.expense')),
        csvField(r.receipt_date),
        csvField(r.supplier_name ?? ''),
        csvField(r.category ? t(`cat.${r.category}`) : ''),
        csvField(''), // receipts have no quantity
        csvField(''), // no unit price on a receipt
        csvField(''), // receipts have no discount
        csvField(moneyCell(r.total_sen)),
      ]);
    }
  }

  // UTF-8 BOM first so Excel opens BM text correctly
  return '\uFEFF' + rows.map((r) => r.join(',')).join('\r\n');
}

/** Filename for a month range shown on the month tab: resitku-YYYY-MM.csv */
export function csvFileName(range: { start: string }): string {
  return `resitku-${range.start.slice(0, 7)}.csv`;
}
