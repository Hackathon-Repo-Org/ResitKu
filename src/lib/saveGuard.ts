// FUNC-030: withSaveGuard — network actions time out after 20s and report TIMEOUT (REQ-051).
// A late arrival is safe because record ids are client-generated (REQ-029):
// if the first attempt eventually lands, the retry upserts the same id, never a second row.

export const SAVE_TIMEOUT_MS = 20_000;

export class TimeoutError extends Error {
  readonly code = 'TIMEOUT' as const;
}

/**
 * Run an async save action with a hard timeout. Rejects with TimeoutError (code TIMEOUT)
 * after timeoutMs even if the wrapped fn ignores the AbortSignal; the signal is also
 * passed to the fn so in-flight requests can be cancelled where supported.
 */
export async function withSaveGuard<T>(
  fn: (signal: AbortSignal) => Promise<T>,
  timeoutMs: number = SAVE_TIMEOUT_MS,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await Promise.race([
      fn(controller.signal),
      new Promise<never>((_, reject) => {
        controller.signal.addEventListener('abort', () =>
          reject(new TimeoutError('Save timed out')),
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
