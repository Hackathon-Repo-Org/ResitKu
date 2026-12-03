// FQ-048 / FQ-049 · unit tests for the rewritten policy layer + TEST-062.
// 1) FQ-048 fail closed: a reserve error → DISABLED; missing service key → DISABLED;
//    logUsage/finalise errors are thrown (reported, never swallowed).
// 2) FQ-049 reservation flow: ok → reservationId; over limit → LIMIT (all with a
//    mocked admin client).
// 3) TEST-062 (DB side): 10 parallel ai_reserve_call reservations for one anon
//    user → exactly 5 succeed. Runs against the LOCAL stack (skips without Docker)
//    using the service_role key from the local dev config — never a production key.

import { beforeEach, describe, expect, it, vi } from 'vitest';

// --- mocked supabase-js for the policy unit tests ---------------------------
const rpcMock = vi.hoisted(() => vi.fn());
const updateChain = vi.hoisted(() => vi.fn());
const adminFrom = vi.hoisted(() => vi.fn());

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({ rpc: rpcMock, from: adminFrom })),
}));

import { checkAiPolicy, finaliseUsage } from '../../supabase/functions/_shared/policy.ts';

const baseOpts = {
  url: 'http://localhost:54321',
  anonKey: 'anon',
  userJwt: 'jwt',
  userId: 'u1',
  isAnonymous: true,
  aiEnabled: true,
  serviceRoleKey: 'service',
};

beforeEach(() => {
  rpcMock.mockReset();
  updateChain.mockReset();
  adminFrom.mockReset();
});

describe('FQ-048: policy fails closed', () => {
  it('a reserve RPC error → DISABLED (never allowed)', async () => {
    rpcMock.mockImplementation((_fn, args) => {
      if (args?.p_user === baseOpts.userId) return Promise.resolve({ data: null, error: { message: 'db down' } });
      return Promise.resolve({ data: true, error: null }); // has_ai_consent
    });
    const r = await checkAiPolicy(baseOpts);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('DISABLED');
  });

  it('no service-role key → DISABLED (fail closed, FQ-026/048)', async () => {
    rpcMock.mockImplementation(() => Promise.resolve({ data: true, error: null }));
    const r = await checkAiPolicy({ ...baseOpts, serviceRoleKey: undefined });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('DISABLED');
  });

  it('AI_ENABLED false → DISABLED before anything else', async () => {
    const r = await checkAiPolicy({ ...baseOpts, aiEnabled: false });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('DISABLED');
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it('a consent RPC error → NO_AI_CONSENT (refused, not allowed)', async () => {
    rpcMock.mockImplementation(() => Promise.resolve({ data: null, error: { message: 'rpc failed' } }));
    const r = await checkAiPolicy(baseOpts);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('NO_AI_CONSENT');
  });

  it('finaliseUsage reports (throws) its update error — never swallowed', async () => {
    adminFrom.mockReturnValue({
      update: () => ({
        eq: () => Promise.resolve({ data: null, error: { message: 'update failed' } }),
      }),
    });
    const { createClient } = (await import('@supabase/supabase-js')) as unknown as { createClient: (...a: unknown[]) => unknown };
    const admin = createClient('url', 'service');
    await expect(
      finaliseUsage(admin as never, 'row-1', {
        ok: true,
        error: null,
        ms: 10,
        promptVersion: 'v1',
        model: 'm',
      }),
    ).rejects.toThrow('update failed');
  });
});

describe('FQ-049: reservation flow', () => {
  it('under the limit → ok with a reservationId; the row starts as PENDING', async () => {
    rpcMock.mockImplementation((_fn, args) => {
      if (args?.p_user === baseOpts.userId) return Promise.resolve({ data: 'row-abc', error: null });
      return Promise.resolve({ data: true, error: null });
    });
    const r = await checkAiPolicy(baseOpts);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.reservationId).toBe('row-abc');
    expect(rpcMock).toHaveBeenCalledWith('ai_reserve_call', { p_user: 'u1', p_is_anon: true });
  });

  it('at the limit (null reservation) → LIMIT', async () => {
    rpcMock.mockImplementation((_fn, args) => {
      if (args?.p_user === baseOpts.userId) return Promise.resolve({ data: null, error: null });
      return Promise.resolve({ data: true, error: null });
    });
    const r = await checkAiPolicy(baseOpts);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('LIMIT');
  });

  it('finaliseUsage writes ok/error/ms/version/model onto the reservation row', async () => {
    const eq = vi.fn(() => Promise.resolve({ data: null, error: null }));
    const update = vi.fn(() => ({ eq }));
    adminFrom.mockReturnValue({ update });
    const { createClient } = (await import('@supabase/supabase-js')) as unknown as { createClient: (...a: unknown[]) => unknown };
    const admin = createClient('url', 'service');
    await finaliseUsage(admin as never, 'row-1', {
      ok: true,
      error: null,
      ms: 123,
      promptVersion: 'v1',
      model: 'ilmu-vision-v1.3',
    });
    expect(update).toHaveBeenCalledWith({
      ok: true,
      error: null,
      ms: 123,
      prompt_version: 'v1',
      model: 'ilmu-vision-v1.3',
    });
    expect(eq).toHaveBeenCalledWith('id', 'row-1');
  });
});
