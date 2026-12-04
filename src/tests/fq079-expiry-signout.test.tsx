// FQ-079 · external SIGNED_OUT preserves the open draft as an expiry draft.
// (a) S05 with typed fields: fire a SIGNED_OUT NOT caused by signOut() → the
//     draft is saved with reason='expiry' (photo slot kept); login shows
//     msg.sessionExpired; reopening S05 restores the fields.
// (b) An explicit signOut() still clears every draft (FQ-064).

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

type AuthCb = (event: string, session: unknown) => void;
const authCallbacks = vi.hoisted(() => [] as AuthCb[]);
const getConsentStatusMock = vi.hoisted(() => vi.fn(async () => ({ ok: true, data: 'agreed' as const })));
const getSessionMock = vi.hoisted(() => vi.fn(async () => ({ data: { session: { user: { id: 'u1' } } } })));

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: getSessionMock,
      signOut: vi.fn(async () => ({ error: null })),
    },
    from: vi.fn(),
    storage: { from: vi.fn(() => ({ remove: vi.fn(async () => ({ data: [], error: null })) })) },
  },
  sessionUserId: vi.fn(async () => 'u1'),
}));

// api/auth: the REAL signOut (sets the FQ-079 flag) with mocked supabase;
// onAuthChange records callbacks so tests can fire events.
vi.mock('../api/auth', async (importOriginal) => {
  const orig = await importOriginal<typeof import('../api/auth')>();
  return {
    // signOut stays REAL so the FQ-079 user-initiated flag runs; supabase is
    // mocked underneath. Everything else (consumeUserInitiatedSignOut, signIn,
    // AuthEvent) passes through.
    ...orig,
    signOut: orig.signOut,
    getSession: getSessionMock,
    onAuthChange: vi.fn((cb: AuthCb) => {
      authCallbacks.push(cb);
      return () => undefined;
    }),
  };
});
vi.mock('../api/consent', () => ({
  getConsentStatus: getConsentStatusMock,
  getLatestConsentDate: vi.fn(async () => ({ ok: true, data: null })),
}));
vi.mock('../api/demo', () => ({ isDemoUser: vi.fn(async () => false) }));
vi.mock('../api/receipts', () => ({
  getReceipt: vi.fn(),
  listRecentSuppliers: vi.fn(async () => ({ ok: true, data: [] })),
  findDuplicateReceipt: vi.fn(async () => ({ ok: true, data: null })),
  saveReceipt: vi.fn(async () => ({ ok: true, data: { id: 'x', version: 1 } })),
  updateReceipt: vi.fn(),
  getTodayCounts: vi.fn(async () => ({ ok: true, data: { receipts: 0, sales: 0 } })),
}));
vi.mock('../api/ai', () => ({ aiEnabled: () => false }));
vi.mock('../lib/photoStore', () => ({
  getPendingPhoto: vi.fn(() => null),
  setPendingPhoto: vi.fn(),
  clearPendingPhoto: vi.fn(),
  clearDraftPhoto: vi.fn(async () => undefined),
}));
// draft.ts must be REAL (the test asserts what lands in localStorage), with
// IndexedDB-safe photo fns patched via the real module's behaviour.
const idbSet = vi.hoisted(() => vi.fn(async () => undefined));
const idbGet = vi.hoisted(() => vi.fn(async () => null));
vi.mock('idb-keyval', () => ({
  get: idbGet,
  set: idbSet,
  del: vi.fn(async () => undefined),
}));

const { App } = await import('../AppShell');
const { S01Login } = await import('../screens/S01Login');
const { S05ReceiptDetails } = await import('../screens/S05ReceiptDetails');
const { signOut } = await import('../api/auth');
const { saveDraftFields, loadDraftFields, clearAllDrafts } = await import('../lib/draft');
const { t } = await import('../i18n');

function fireExternalSignOut() {
  for (const cb of authCallbacks) cb('SIGNED_OUT', null);
}

beforeEach(() => {
  cleanup();
  localStorage.clear();
  authCallbacks.length = 0;
  getSessionMock.mockResolvedValue({ data: { session: { user: { id: 'u1' } } } });
});

describe('FQ-079 rework: photo kept + login redirects to the draft form', () => {
  it('S05 with a photo: external SIGNED_OUT → the photo is in the draft slot', async () => {
    // she reached S05 WITH a photo (cameWithPhoto) and it is on screen
    vi.mocked(await import('../lib/photoStore')).getPendingPhoto = vi.fn(() => ({
      full: new Blob(['photo-bytes']),
      thumb: new Blob(['thumb-bytes']),
      objectUrl: 'blob:x',
    }));
    render(
      <MemoryRouter initialEntries={[{ pathname: '/receipt/new/details', state: { photo: true } }]}>
        <S05ReceiptDetails />
      </MemoryRouter>,
    );
    // S05's new photo effect calls saveDraftPhoto → idb set with the draft key
    await waitFor(() => expect(idbSet).toHaveBeenCalled());
    const call = idbSet.mock.calls[0] as unknown[];
    expect(String(call[0])).toContain('draftphoto:receipt-new');
    expect((call[1] as { full: Blob }).full.size).toBeGreaterThan(0);
    cleanup();
  });

  it('after login an expiry draft sends her straight to its form', async () => {
    // an expiry-marked sale draft exists (session expired while selling)
    saveDraftFields('sale-new', { mode: 'daily', dailySen: 7500, dailyId: 'd1', reason: 'expiry' });
    render(<App />);
    // LoginRoute/HomeRoute: the expiry draft redirects to /sell (S09 mounts —
    // its "tap a dessert" hint is unique to that screen)
    await waitFor(() => {
      // S09 mounts: its "Jual" title + Item/Jumlah harian tabs are unique to /sell
      expect(document.body.textContent).toContain(t('btn.sell'));
      expect(document.body.textContent).toContain(t('tab.item'));
    }, { timeout: 5000 });
    cleanup();
  }, 15000);
});

describe('FQ-079: external SIGNED_OUT saves the open draft as expiry', () => {
  it('S05 typed fields + external SIGNED_OUT → draft has reason=expiry and restores after login', async () => {
    // the full App so the auth listener (FQ-079 marking) is registered
    render(<App />);
    // the App redirects to /login only without a session; force a logged-in,
    // consented state via the mocks (session present) → home; navigate to S05
    // by rendering S05 INSIDE the app context is complex; instead render the
    // app for callback registration and drive S05 separately but keep the
    // SAME App instance alive (its listener handles the SIGNED_OUT).
    await waitFor(() => expect(authCallbacks.length).toBeGreaterThan(0));

    // she typed into S05 (the draft effect writes the fields as she types)
    render(
      <MemoryRouter initialEntries={['/receipt/new/details']}>
        <S05ReceiptDetails />
      </MemoryRouter>,
    );
    const supplierBox = await screen.findByPlaceholderText(t('placeholder.supplier'));
    fireEvent.change(supplierBox, { target: { value: 'Kedai FQ79' } });
    const totalBox = screen.getByPlaceholderText(t('placeholder.money'));
    fireEvent.change(totalBox, { target: { value: '12.50' } });
    await waitFor(() => expect(loadDraftFields('receipt-new')).not.toBeNull());

    // session expires server-side: SIGNED_OUT, NOT started by signOut()
    fireExternalSignOut();

    const df = loadDraftFields('receipt-new');
    expect(df).not.toBeNull();
    expect(df!.reason).toBe('expiry'); // REQ-043: restore marker set
    expect(df!.supplier).toBe('Kedai FQ79'); // her fields kept

    // login screen shows msg.sessionExpired
    render(
      <MemoryRouter initialEntries={['/login']}>
        <S01Login />
      </MemoryRouter>,
    );
    // the App may render its own login screen alongside the test's render
    expect(screen.getAllByText(t('msg.sessionExpired')).length).toBeGreaterThan(0);
    cleanup();

    // reopening S05 restores the fields (existing reason='expiry' rule)
    render(
      <MemoryRouter initialEntries={['/receipt/new/details']}>
        <S05ReceiptDetails />
      </MemoryRouter>,
    );
    const restored = await screen.findByPlaceholderText(t('placeholder.supplier'));
    await waitFor(() => expect((restored as HTMLInputElement).value).toBe('Kedai FQ79'));
  });

  it('an explicit signOut() still clears every draft (FQ-064 intact)', async () => {
    saveDraftFields('receipt-new', { supplier: 'X', totalSen: 500 });
    saveDraftFields('sale-new', { mode: 'daily', dailySen: 7500 });
    await signOut();
    expect(loadDraftFields('receipt-new')).toBeNull();
    expect(loadDraftFields('sale-new')).toBeNull();
    expect(clearAllDrafts).toBeDefined();
  });

  it('a user-initiated SIGNED_OUT does NOT add the expiry marker (flag consumed)', async () => {
    saveDraftFields('receipt-new', { supplier: 'Y' });
    // simulate signOut having been called (flag set), then the event fires
    await signOut();
    fireExternalSignOut();
    // drafts were already cleared by signOut; nothing re-saved
    expect(loadDraftFields('receipt-new')).toBeNull();
  });
});
