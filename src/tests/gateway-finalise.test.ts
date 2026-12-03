// FQ-049 rework #2 · the gateway's reservation row is finalised with the real
// uuid — never the 'gateway' placeholder. A mocked successful ILMU call updates
// the row (ok=true, error null, model set); a mocked ILMU failure sets its code.
// Mocked supabase-js records every ai_usage update.

import { beforeEach, describe, expect, it, vi } from 'vitest';

// Track the ai_usage updates: (id, patch)
const usageUpdates = vi.hoisted(() => [] as Array<{ id: string; patch: Record<string, unknown> }>);
const reservationId = vi.hoisted(() => '11111111-2222-4333-8444-555555555555');
const rpcCalls = vi.hoisted(() => vi.fn());
const ilmuResponse = vi.hoisted(() => vi.fn());
const envValues = vi.hoisted(() =>
  ({
    SUPABASE_URL: 'http://localhost:54321',
    SUPABASE_ANON_KEY: 'anon',
    SUPABASE_SERVICE_ROLE_KEY: 'service',
    AI_ENABLED: 'true',
    ALLOWED_ORIGINS: 'http://localhost:5173',
    ILMU_MOCK: '1',
    ILMU_MODEL: 'ilmu-vision-v1.3',
  }) as Record<string, string | undefined>,
);

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({
    auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'u1', is_anonymous: true } } })) },
    rpc: rpcCalls,
    from: (table: string) => ({
      update: (patch: Record<string, unknown>) => ({
        eq: (_col: string, id: string) => {
          if (table === 'ai_usage') usageUpdates.push({ id, patch });
          return Promise.resolve({ data: null, error: null });
        },
      }),
    }),
  })),
}));

vi.mock('../../supabase/functions/_shared/ilmu.ts', () => ({
  callIlmu: ilmuResponse,
}));

import { handlerMain } from '../../supabase/functions/read-receipt/index.ts';

beforeEach(() => {
  usageUpdates.length = 0;
  rpcCalls.mockReset();
  ilmuResponse.mockReset();
  (globalThis as unknown as { envGet?: unknown }).envGet = (n: string) => envValues[n];
});

// A valid 1x1 JPEG (magic bytes ff d8 ff)
const jpegB64 = Buffer.from([0xff, 0xd8, 0xff, 0x00]).toString('base64');

function postRequest() {
  return new Request('https://fn.example/read-receipt', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer jwt',
      Origin: 'http://localhost:5173',
    },
    body: JSON.stringify({ image: jpegB64, mime: 'image/jpeg' }),
  });
}

describe('FQ-049 rework: the gateway row is finalised with its real uuid', () => {
  it('a successful ILMU call finalises ok=true, error null, model set', async () => {
    rpcCalls.mockImplementation((_fn: string, args: Record<string, unknown>) => {
      if (args && 'p_user' in args) return Promise.resolve({ data: reservationId, error: null });
      return Promise.resolve({ data: true, error: null }); // has_ai_consent
    });
    ilmuResponse.mockResolvedValue({
      ok: true,
      text: '{"supplier":"Kedai","date":null,"total":null,"tax":null,"category":null,"items_sum":null}',
      status: 200,
      ms: 5,
    });

    const res = await handlerMain(postRequest());
    expect((await res.json() as { ok: boolean }).ok).toBe(true);

    expect(usageUpdates).toHaveLength(1);
    expect(usageUpdates[0].id).toBe(reservationId); // the REAL uuid, not 'gateway'
    expect(usageUpdates[0].patch.ok).toBe(true);
    expect(usageUpdates[0].patch.error).toBeNull();
    expect(usageUpdates[0].patch.model).toBe('ilmu-vision-v1.3');
    expect(typeof usageUpdates[0].patch.ms).toBe('number');
    expect((usageUpdates[0].patch.prompt_version as string).length).toBeGreaterThan(0);
  });

  it('a mocked ILMU failure finalises the row with its error code', async () => {
    rpcCalls.mockImplementation((_fn: string, args: Record<string, unknown>) => {
      if (args && 'p_user' in args) return Promise.resolve({ data: reservationId, error: null });
      return Promise.resolve({ data: true, error: null });
    });
    ilmuResponse.mockResolvedValue({ ok: false, error: 'UPSTREAM', ms: 5 });

    const res = await handlerMain(postRequest());
    expect((await res.json() as { ok: boolean; error?: string }).error).toBe('UPSTREAM');

    expect(usageUpdates).toHaveLength(1);
    expect(usageUpdates[0].id).toBe(reservationId);
    expect(usageUpdates[0].patch.ok).toBe(false);
    expect(usageUpdates[0].patch.error).toBe('UPSTREAM');
  });

  it('TOO_LARGE (refused before the policy stage) still finalises its own row', async () => {
    rpcCalls.mockImplementation((_fn: string, args: Record<string, unknown>) => {
      if (args && 'p_user' in args) return Promise.resolve({ data: reservationId, error: null });
      return Promise.resolve({ data: true, error: null });
    });

    // 700 KB of JPEG bytes > MAX_BYTES (600 KB)
    const big = Buffer.alloc(700 * 1024, 0xff);
    big[0] = 0xff; big[1] = 0xd8; big[2] = 0xff;
    const req = new Request('https://fn.example/read-receipt', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer jwt',
        Origin: 'http://localhost:5173',
      },
      body: JSON.stringify({ image: big.toString('base64'), mime: 'image/jpeg' }),
    });
    const res = await handlerMain(req);
    expect((await res.json() as { ok: boolean; error?: string }).error).toBe('TOO_LARGE');

    expect(usageUpdates).toHaveLength(1);
    expect(usageUpdates[0].id).toBe(reservationId);
    expect(usageUpdates[0].patch.error).toBe('TOO_LARGE');
  });
});
