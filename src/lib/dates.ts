// FUNC-027: all "today/week/month" logic uses timezone Asia/Kuala_Lumpur (REQ-049).
// Week = Monday–Sunday (ISS-014 provisional, approved in TASK-001 #5).

const TZ = 'Asia/Kuala_Lumpur';

/** Current calendar date in MYT as "YYYY-MM-DD". */
export function todayMYT(now: Date = new Date()): string {
  return inTZ(now).toISOString().slice(0, 10);
}

/** Monday–Sunday range containing the current MYT date: { start, end } as "YYYY-MM-DD". */
export function weekRangeMYT(now: Date = new Date()): { start: string; end: string } {
  const d = inTZ(now);
  const dow = (d.getUTCDay() + 6) % 7; // Monday = 0
  const monday = new Date(d);
  monday.setUTCDate(d.getUTCDate() - dow);
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  return { start: monday.toISOString().slice(0, 10), end: sunday.toISOString().slice(0, 10) };
}

/** Calendar month range in MYT: { start, end } as "YYYY-MM-DD". */
export function monthRangeMYT(now: Date = new Date()): { start: string; end: string } {
  const d = inTZ(now);
  const first = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
  return { start: first.toISOString().slice(0, 10), end: last.toISOString().slice(0, 10) };
}

/** "YYYY-MM-DD" → "DD/MM/YYYY" for display (§13.2). */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

/** Week label "DD/MM – DD/MM" (§13.2). */
export function formatWeekRange({ start, end }: { start: string; end: string }): string {
  return `${formatDate(start).slice(0, 5)} – ${formatDate(end).slice(0, 5)}`;
}

/** Start-of-day / end-of-day UTC timestamps covering the given MYT calendar date. */
export function mytDayWindow(iso: string): { startUTC: string; endUTC: string } {
  const [y, m, d] = iso.split('-').map(Number);
  // MYT is UTC+8 with no DST.
  const start = Date.UTC(y, m - 1, d, 0, 0, 0) - 8 * 3600_000;
  const end = start + 24 * 3600_000 - 1;
  return { startUTC: new Date(start).toISOString(), endUTC: new Date(end).toISOString() };
}

function inTZ(now: Date): Date {
  // Shift the instant into MYT wall-clock expressed as UTC, so date math stays in UTC units.
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(now);
  const get = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  return new Date(
    Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second')),
  );
}
