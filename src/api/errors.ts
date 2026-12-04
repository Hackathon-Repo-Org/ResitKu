// §11: uniform error-code mapping shared by all api/* modules.
// api functions never throw to the UI; they return { ok: false, error }.

import type { ErrorCode, Result } from '../lib/result';
import { err } from '../lib/result';
import { TimeoutError, SAVE_TIMEOUT_MS } from '../lib/saveGuard';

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
  'TOO_MANY_REQUESTS',
  'LIMIT',
];

export function mapError(e: unknown): ErrorCode {
  // FQ-051: the guard's hard timeout must surface as TIMEOUT (REQ-051), never
  // fall through to UNKNOWN ("Save timed out" matches no other rule).
  if (e instanceof TimeoutError) return 'TIMEOUT';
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

// FQ-051: ONE 20 s budget for every api function (reads and writes alike,
// REQ-051). guard() races the whole function body against a hard timeout, so a
// hung request resolves as TIMEOUT instead of leaving a busy button or a blank
// screen forever. Reads show msg.couldNotLoad + retry; writes show msg.notSaved.
export async function guard<T>(fn: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, data: await withTimeout(fn(), SAVE_TIMEOUT_MS) };
  } catch (e) {
    return fail(e);
  }
}

async function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new TimeoutError('Request timed out')), ms);
  });
  try {
    return await Promise.race([p, timeout]);
  } finally {
    clearTimeout(timer);
  }
}
