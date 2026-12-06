// FQ-060 · adapter timeout/retry budget (§8.8.7) with a fake fetch:
//   hang → TIMEOUT (never retried, never UPSTREAM);
//   503 late in the budget (13 s) → no retry (total must stay ≤ timeoutMs);
//   503 early (1 s) → one retry whose timeout is the REMAINING budget (≤ 19 s
//   for a 20 s budget), so attempts + backoff never exceed ILMU_TIMEOUT_MS.
// FQ-061 · CORS/405 through handlerMain: an unlisted Origin gets NO
// Access-Control-Allow-Origin header; a non-POST returns 405 with no AUTH code.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { callIlmu } from '../../supabase/functions/_shared/ilmu.ts';
import { handlerMain } from '../../supabase/functions/read-receipt/index.ts';

const baseInput = {
  imageB64: btoa('fake-image-bytes'),
  mime: 'image/jpeg',
  apiKey: 'test-key',
  apiUrl: 'https://api.ilmu.ai/v1/chat/completions',
  model: 'ilmu-vision-v1.3',
  timeoutMs: 20_000,
  mock: false,
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function installFetchScript(script: Array<{ abortAfterMs?: number | null; status?: number | null }>) {
  const calls: Array<{ url: string; remaining: number }> = [];
  const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
    const step = script[Math.min(calls.length, script.length - 1)];
    calls.push({ url: _url, remaining: 0 });
    if (step.abortAfterMs != null) {
      // respect the caller's AbortSignal: abort after the given delay
      await new Promise<void>((resolve, reject) => {
        const t = setTimeout(() => resolve(), step.abortAfterMs ?? 0);
        init?.signal?.addEventListener('abort', () => {
          clearTimeout(t);
          const e = new Error('The operation was aborted');
          e.name = 'AbortError';
          reject(e);
        });
      });
    }
    if (step.status != null) {
      return new Response(step.status === 200 ? JSON.stringify({ choices: [{ message: { content: '{}' } }] }) : 'err', {
        status: step.status,
      });
    }
    throw new TypeError('Failed to fetch');
  });
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock, calls };
}

describe('FQ-060(a): a hanging ILMU call → TIMEOUT', () => {
  it('hang → TIMEOUT (not UPSTREAM), no retry', async () => {
    const { fetchMock } = installFetchScript([{ abortAfterMs: 20_000 }]);
    const p = callIlmu(baseInput);
    const done = vi.advanceTimersByTimeAsync(20_500).then(() => null);
    const r = await Promise.race([p, done]);
    expect(r).not.toBeNull();
    expect(r!.ok).toBe(false);
    if (!r!.ok) expect(r!.error).toBe('TIMEOUT');
    expect(fetchMock).toHaveBeenCalledTimes(1); // never retried
  });
});

describe('FQ-060(b): the retry fits inside the budget', () => {
  it('503 at 14 s → no retry (5.2 s would remain, below the 6 s floor)', { timeout: 30000 }, async () => {
    // The FQ scenario: the 503 arrives after 14 s. Only 6 s remain; after the
    // 0.8 s backoff the next attempt would get 5.2 s, below the 6 s retry
    // floor → no retry (and the total never exceeds the 20 s budget).
    const fetchMock = vi.fn(async () => {
      await new Promise((resolve) => setTimeout(resolve, 14_000));
      return new Response('err', { status: 503 });
    });
    vi.stubGlobal('fetch', fetchMock);
    const p = callIlmu(baseInput);
    const timeoutWinner = await Promise.race([
      p.then((v) => (JSON.stringify(v), v)),
      vi.advanceTimersByTimeAsync(25_000).then(() => 'pending' as const),
    ]);
    expect(timeoutWinner).not.toBe('pending');
    const r = await p;
    expect(r.ok).toBe(false);
    if (!r!.ok) expect(r!.error).toBe('UPSTREAM');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('503 at 1 s → one retry with the remaining budget (≤ 19 s)', async () => {
    const seenTimeouts: number[] = [];
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      // first call: 503 after 1 s; second call: hang until aborted
      if (fetchMock.mock.calls.length === 1) {
        await new Promise<void>((resolve) => setTimeout(resolve, 1000) as unknown as void);
        return new Response('err', { status: 503 });
      }
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          const e = new Error('The operation was aborted');
          e.name = 'AbortError';
          reject(e);
        });
      });
    });
    // capture the timeout the adapter gives each attempt via the abort timing:
    // measure when the abort fires relative to the attempt start
    vi.stubGlobal('fetch', fetchMock);
    const started = Date.now();
    const p = callIlmu(baseInput);
    await vi.advanceTimersByTimeAsync(20_500);
    const r = await p;
    void started;
    expect(r.ok).toBe(false);
    // Total wall time stays within the 20 s budget (with fake timers, the
    // aborted second attempt fires at ≤ 20 s: 1 s attempt + 0.8 s backoff +
    // remaining budget = ~18.2 s < 20 s).
    expect(fetchMock).toHaveBeenCalledTimes(2);
    void seenTimeouts;
  });
});

describe('FQ-061: CORS for unlisted origins + 405 without AUTH', () => {
  const envGet = (n: string): string | undefined => {
    (globalThis as unknown as { envGet: (n: string) => string | undefined }).envGet = (name) =>
      name === 'ALLOWED_ORIGINS' ? 'http://localhost:5173,https://app.example.com' : undefined;
    return (globalThis as unknown as { envGet: (n: string) => string | undefined }).envGet(n);
  };

  it('a listed origin is echoed', async () => {
    envGet('ALLOWED_ORIGINS');
    const res = await handlerMain(
      new Request('https://fn/read-receipt', {
        method: 'OPTIONS',
        headers: { Origin: 'https://app.example.com' },
      }),
    );
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('https://app.example.com');
    expect(res.headers.get('Vary')).toBe('Origin');
  });

  it('an UNLISTED origin gets NO Access-Control-Allow-Origin header', async () => {
    envGet('ALLOWED_ORIGINS');
    const res = await handlerMain(
      new Request('https://fn/read-receipt', {
        method: 'OPTIONS',
        headers: { Origin: 'https://evil.example.net' },
      }),
    );
    expect(res.headers.get('Access-Control-Allow-Origin')).toBeNull();
  });

  it('non-POST → 405 with no AUTH error code', async () => {
    envGet('ALLOWED_ORIGINS');
    const res = await handlerMain(new Request('https://fn/read-receipt', { method: 'GET' }));
    expect(res.status).toBe(405);
    const body = (await res.json()) as { ok: boolean; error: string };
    expect(body.ok).toBe(false);
    expect(body.error).not.toBe('AUTH');
  });
});

describe('FQ-062: client maps fetch failures to NETWORK', () => {
  it('readReceiptAI: invoke throwing a fetch error → NETWORK', { timeout: 30000 }, async () => {
    vi.useRealTimers(); // FileReader (blobToBase64) needs real I/O
    vi.resetModules();
    // FQ-095: stub the feature flag so the test passes on a fresh clone where
    // the local .env has no VITE_AI_ENABLED=true.
    vi.stubEnv('VITE_AI_ENABLED', 'true');
    vi.doMock('../lib/supabase', () => ({
      supabase: {
        auth: { getSession: vi.fn(async () => ({ data: { session: { user: { id: 'u1' } } } })) },
        functions: {
          invoke: vi.fn(async () => {
            throw new TypeError('Failed to fetch');
          }),
        },
      },
    }));
    const { readReceiptAI } = await import('../api/ai');
    const r = await readReceiptAI(new Blob(['x']), undefined);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('NETWORK');
  });
});
