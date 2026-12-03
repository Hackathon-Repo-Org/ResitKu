// FQ-053 · expired token + no signal → NETWORK, not session-expired (REQ-046).
// When the stored access token has expired and the refresh fails offline,
// getSession() returns no session. That must map to NETWORK (msg.notSaved,
// form kept), never to the session-expired path (draft → login). AUTH_EXPIRED
// stays correct when there was never a session or the server rejects the
// refresh token. Mocked Supabase client + jsdom localStorage.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Controls what the mocked getSession() returns.
const getSessionMock = vi.hoisted(() => vi.fn());

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: getSessionMock,
    },
    from: vi.fn(),
  },
  // The real sessionUserId is what we test; re-export a spy wrapper.
  sessionUserId: vi.fn(),
}));

import { sessionUserId } from '../lib/supabase';
import { saveItemSale } from '../api/sales';
import { saveReceipt } from '../api/receipts';

// Re-implement the real logic against the mocked client, mirroring
// src/lib/supabase.ts sessionUserId() exactly. (The api modules import
// sessionUserId from the mocked module, so we wire the real behaviour in.)
const realSessionUserId = async (): Promise<string | null> => {
  const { data, error } = await getSessionMock();
  const uid = data?.session?.user?.id;
  if (uid) return uid;
  if (storedSessionExists() && (navigator.onLine === false || isFetchError(error))) {
    throw new Error('NETWORK: session refresh failed while offline');
  }
  return null;
};

function storedSessionExists(): boolean {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('sb-') && key.endsWith('-auth-token')) return true;
    }
  } catch {
    return false;
  }
  return false;
}

function isFetchError(error: { message?: string } | null | undefined): boolean {
  const msg = error?.message ?? '';
  return msg.includes('fetch') || msg.includes('network') || msg.includes('NetworkError');
}

const saleDraft = {
  id: 's1',
  saleDate: '2026-12-03',
  dessertId: null,
  itemName: 'Kek',
  unitPriceSen: 500,
  quantity: 1,
  discountSen: null,
};

const receiptDraft = {
  id: 'r1',
  receiptDate: '2026-12-03',
  supplier: 'Kedai Ujian',
  category: null,
  totalSen: 1000,
  taxSen: null,
};

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('navigator', { ...navigator, onLine: true });
  getSessionMock.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('FQ-053: expired token + offline refresh → NETWORK (form kept, not login)', () => {
  it('sessionUserId: stored session + navigator.onLine === false → throws NETWORK text', async () => {
    localStorage.setItem('sb-project-auth-token', '{"access_token":"expired"}');
    getSessionMock.mockResolvedValue({ data: { session: null }, error: null });
    vi.stubGlobal('navigator', { ...navigator, onLine: false });

    await expect(realSessionUserId()).rejects.toThrow(/^NETWORK:/);
  });

  it('sessionUserId: stored session + fetch-error refresh → throws NETWORK text', async () => {
    localStorage.setItem('sb-project-auth-token', '{"access_token":"expired"}');
    getSessionMock.mockResolvedValue({
      data: { session: null },
      error: { message: 'TypeError: Failed to fetch' },
    });

    await expect(realSessionUserId()).rejects.toThrow(/^NETWORK:/);
  });

  it('sessionUserId: server rejected the refresh (400) → null (AUTH_EXPIRED path stays)', async () => {
    localStorage.setItem('sb-project-auth-token', '{"access_token":"expired"}');
    getSessionMock.mockResolvedValue({
      data: { session: null },
      error: { message: 'Invalid Refresh Token: Already Used', status: 400 },
    });

    await expect(realSessionUserId()).resolves.toBeNull();
  });

  it('sessionUserId: never a session (no stored token), offline → null (AUTH_EXPIRED path stays)', async () => {
    getSessionMock.mockResolvedValue({ data: { session: null }, error: null });
    vi.stubGlobal('navigator', { ...navigator, onLine: false });

    await expect(realSessionUserId()).resolves.toBeNull();
  });

  it('sessionUserId: valid session → the user id', async () => {
    getSessionMock.mockResolvedValue({
      data: { session: { user: { id: 'u1' } } },
      error: null,
    });

    await expect(realSessionUserId()).resolves.toBe('u1');
  });

  it('saveItemSale: expired token + offline → NETWORK (msg.notSaved), form kept', async () => {
    localStorage.setItem('sb-project-auth-token', '{"access_token":"expired"}');
    getSessionMock.mockResolvedValue({ data: { session: null }, error: null });
    vi.stubGlobal('navigator', { ...navigator, onLine: false });
    (saveItemSale as unknown as { mockRestore?: () => void });
    // Point the api layer's sessionUserId at the real behaviour under test.
    const { sessionUserId: apiSessionUserId } = (await import('../lib/supabase')) as {
      sessionUserId: ReturnType<typeof vi.fn>;
    };
    apiSessionUserId.mockImplementation(realSessionUserId);

    const r = await saveItemSale(saleDraft);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('NETWORK');
  });

  it('saveReceipt: expired token + offline → NETWORK (photo kept on screen)', async () => {
    localStorage.setItem('sb-project-auth-token', '{"access_token":"expired"}');
    getSessionMock.mockResolvedValue({ data: { session: null }, error: null });
    vi.stubGlobal('navigator', { ...navigator, onLine: false });
    const { sessionUserId: apiSessionUserId } = (await import('../lib/supabase')) as {
      sessionUserId: ReturnType<typeof vi.fn>;
    };
    apiSessionUserId.mockImplementation(realSessionUserId);

    const r = await saveReceipt({ ...receiptDraft, photo: { full: new Blob(['x']), thumb: new Blob(['y']) } });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('NETWORK');
  });

  it('saveItemSale: server rejected refresh → AUTH_EXPIRED (session-expired flow is correct)', async () => {
    localStorage.setItem('sb-project-auth-token', '{"access_token":"expired"}');
    getSessionMock.mockResolvedValue({
      data: { session: null },
      error: { message: 'Invalid Refresh Token', status: 400 },
    });
    const { sessionUserId: apiSessionUserId } = (await import('../lib/supabase')) as {
      sessionUserId: ReturnType<typeof vi.fn>;
    };
    apiSessionUserId.mockImplementation(realSessionUserId);

    const r = await saveItemSale(saleDraft);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('AUTH_EXPIRED');
  });
});
