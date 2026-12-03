// §11: uniform error-code mapping shared by all api/* modules.
// api functions never throw to the UI; they return { ok: false, error }.

import type { ErrorCode, Result } from '../lib/result';
import { err } from '../lib/result';

// Codes that layers throw as plain text (e.g. "VALIDATION: invalid login
// credentials", "AUTH_EXPIRED", "NOT_FOUND"). If the message starts with one,
// that code wins — before any substring heuristics (FQ-028).
const THROWN_CODES: ErrorCode[] = [
  'NETWORK',
  'TIMEOUT',
  'AUTH_EXPIRED',
  'NOT_FOUND',
  'CONFLICT',
  'VALIDATION',
  'MIXED_SALES_METHOD',
  'NO_CONSENT',
  'NO_AI_CONSENT',
  'LIMIT',
];

export function mapError(e: unknown): ErrorCode {
  const message = e instanceof Error ? e.message : String(e);
  for (const code of THROWN_CODES) {
    if (message === code || message.startsWith(`${code}:`) || message.startsWith(`${code} `)) {
      return code;
    }
  }
  if (message.includes('MIXED_SALES_METHOD')) return 'MIXED_SALES_METHOD';
  if (message.includes('desserts_name_unique')) return 'VALIDATION'; // err.dessertExists (ISS-032)
  if (message.includes('RECEIPT_DATE_FUTURE')) return 'VALIDATION'; // err.dateFuture (ISS-033)
  if (message.includes('CONFLICT')) return 'CONFLICT';
  if (message.includes('duplicate key') || message.includes('23505')) return 'CONFLICT';
  if (message.includes('row-level security') || message.includes('42501')) return 'NO_CONSENT';
  // FQ-042: network/offline FIRST — a fetch failure must never read as an
  // expired session (the app would drop the form and go to login).
  if (
    message.includes('fetch') ||
    message.includes('network') ||
    message.includes('NetworkError') ||
    message.includes('ERR_INTERNET') ||
    message.includes('connect') && message.includes('failed')
  ) {
    return 'NETWORK';
  }
  if (message.includes('JWT') || message.includes('401') || message.includes('token')) return 'AUTH_EXPIRED';
  if (message.includes('TIMEOUT')) return 'TIMEOUT';
  if (message.includes('PGRST116') || message.includes('404')) return 'NOT_FOUND';
  return 'UNKNOWN';
}

export function fail(e: unknown): Result<never> {
  const code = mapError(e);
  if (code === 'UNKNOWN') console.error('api error:', e);
  return err(code);
}

export async function guard<T>(fn: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    return fail(e);
  }
}
