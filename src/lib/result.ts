// §11: all api/* functions return { ok: true, data } | { ok: false, error } and never throw to the UI.

export type ErrorCode =
  | 'NETWORK'
  | 'TIMEOUT'
  | 'AUTH_EXPIRED'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'VALIDATION'
  | 'MIXED_SALES_METHOD'
  | 'NO_CONSENT'
  | 'NO_AI_CONSENT'
  | 'TOO_MANY_REQUESTS'
  | 'LIMIT'
  | 'UNKNOWN';

export type Result<T> = { ok: true; data: T } | { ok: false; error: ErrorCode };

export const ok = <T>(data: T): Result<T> => ({ ok: true, data });
export const err = (error: ErrorCode): Result<never> => ({ ok: false, error });
