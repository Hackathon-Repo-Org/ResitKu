// FQ-054 / FQ-055 · unit + component tests.
// FQ-054: (a) the S13 AI toggle flips the state only after the server confirms
// (error → msg.notSaved, state unchanged); (b) recordAiConsent writes the
// CURRENT notice_version from app_config; (c) getConsentStatus /
// getLatestConsentDate filter kind='notice'.
// FQ-055: S05 tracks the AI source of tax and category, shows tag.aiCheck on
// them and auto-opens the "Lagi" section when AI filled either.
// api/ai is mocked with controllable fns; the REAL recordAiConsent
// implementation is captured inside the mock factory (before replacement) for
// the notice_version test.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(async () => ({ data: { session: { user: { id: 'u1' } } } })),
    },
    from: vi.fn(),
    functions: { invoke: vi.fn() },
  },
  sessionUserId: vi.fn(async () => 'u1'),
}));

const recordAiConsentMock = vi.fn();
// Captured original implementations (set when the api/ai mock factory runs).
let realRecordAiConsent: ((choice: 'agree' | 'decline') => Promise<{ ok: boolean; data: null; error?: unknown }>) | null = null;

vi.mock('../api/ai', async (importOriginal) => {
  const orig = await importOriginal<typeof import('../api/ai')>();
  realRecordAiConsent = orig.recordAiConsent as never;
  return {
    ...orig,
    getAiConsent: vi.fn(async () => ({ ok: true, data: 'agreed' as const })),
    recordAiConsent: ((...args: Parameters<typeof orig.recordAiConsent>) =>
      recordAiConsentMock(...args)) as typeof orig.recordAiConsent,
    aiEnabled: () => true,
  };
});
vi.mock('../api/receipts', () => ({
  listRecentSuppliers: vi.fn(async () => ({ ok: true, data: [] })),
  findDuplicateReceipt: vi.fn(async () => ({ ok: true, data: null })),
  saveReceipt: vi.fn(),
  updateReceipt: vi.fn(),
  getReceipt: vi.fn(),
}));
vi.mock('../lib/draft', () => ({
  loadDraftFields: vi.fn(() => null),
  saveDraftFields: vi.fn(),
  clearDraft: vi.fn(),
  loadDraftPhoto: vi.fn(async () => null),
}));
vi.mock('../lib/photoStore', () => ({
  saveDraftPhoto: vi.fn(async () => undefined),
  clearDraftPhoto: vi.fn(async () => undefined),
  loadDraftPhoto: vi.fn(async () => null),
  clearAllDraftPhotos: vi.fn(async () => undefined),
}));
vi.mock('../api/resit', () => ({
  getBusinessName: vi.fn(async () => ({ ok: true, data: null })),
  saveBusinessName: vi.fn(async () => ({ ok: true, data: null })),
}));
vi.mock('../api/dataRequests', () => ({
  hasOpenDataRequest: vi.fn(async () => ({ ok: true, data: false })),
  requestDataDeletion: vi.fn(async () => ({ ok: true, data: null })),
}));

const { S13Privacy } = await import('../screens/S13Privacy');
const { S05ReceiptDetails } = await import('../screens/S05ReceiptDetails');
const { Ctx } = await import('../AppContext');
const { t } = await import('../i18n');
const { getConsentStatus, getLatestConsentDate } = await import('../api/consent');

const from = (await import('../lib/supabase')).supabase.from as unknown as ReturnType<typeof vi.fn>;

function chain(result: { data?: unknown; error?: unknown }) {
  const b: Record<string, unknown> = {};
  for (const m of ['select', 'eq', 'order', 'limit', 'update', 'insert', 'upsert']) {
    b[m] = vi.fn().mockReturnThis();
  }
  b.maybeSingle = vi.fn(async () => result);
  b.single = vi.fn(async () => result);
  return b;
}

beforeEach(() => {
  cleanup();
  from.mockReset();
  recordAiConsentMock.mockReset();
});

describe('FQ-054(b): recordAiConsent uses the current notice_version', () => {
  it('reads app_config and writes notice_version 2', async () => {
    from.mockImplementationOnce(() => chain({ data: { value: '2' } }));
    const insert = vi.fn(async () => ({ error: null }));
    from.mockImplementationOnce(() => ({ insert }));

    const r = await realRecordAiConsent!('agree');
    expect(r.ok).toBe(true);
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({ notice_version: 2, kind: 'ai', choice: 'agree' }),
    );
  });

  it('without an app_config row (or on read error) it refuses — never writes v1', async () => {
    from.mockImplementationOnce(() => chain({ data: null }));
    const insert = vi.fn(async () => ({ error: null }));
    from.mockImplementationOnce(() => ({ insert }));

    const r = await realRecordAiConsent!('decline');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('UPSTREAM');
    expect(insert).not.toHaveBeenCalled();
  });

  it('a failed app_config read refuses too', async () => {
    from.mockImplementationOnce(() => chain({ data: null, error: { message: 'db down' } }));
    const insert = vi.fn(async () => ({ error: null }));
    from.mockImplementationOnce(() => ({ insert }));

    const r = await realRecordAiConsent!('agree');
    expect(r.ok).toBe(false);
    expect(insert).not.toHaveBeenCalled();
  });
});

describe('FQ-054(c): consent reads filter kind=notice', () => {
  it('getConsentStatus adds .eq(kind, notice)', async () => {
    // 1st from() call: app_config (currentNoticeVersion); 2nd: consents query.
    from.mockImplementationOnce(() => chain({ data: { value: '2' } }));
    const b = chain({ data: [{ choice: 'agree' }] });
    from.mockReturnValueOnce(b);
    const r = await getConsentStatus();
    expect(r.ok).toBe(true);
    expect(b.eq).toHaveBeenCalledWith('kind', 'notice');
  });

  it('getLatestConsentDate adds .eq(kind, notice) (AI date never shown)', async () => {
    const b = chain({ data: [{ created_at: '2026-12-03T00:00:00Z' }] });
    from.mockReturnValueOnce(b);
    await getLatestConsentDate();
    expect(b.eq).toHaveBeenCalledWith('kind', 'notice');
    expect(b.eq).toHaveBeenCalledWith('choice', 'agree');
  });
});

describe('FQ-054(a): S13 toggle is server-confirmed', () => {
  function renderS13() {
    return render(
      <MemoryRouter initialEntries={['/privacy']}>
        <Ctx.Provider
          value={{
            session: { user: { id: 'u1', app_metadata: {}, user_metadata: {}, aud: 'auth', created_at: 'x' }, access_token: 't', refresh_token: 'r', expires_in: 3600, token_type: 'bearer' } as unknown as import('@supabase/supabase-js').Session,
            consent: 'agreed',
            consentError: false,
            demo: false,
            refreshConsent: async () => undefined,
            headerGuard: null,
            setHeaderGuard: () => undefined,
          }}
        >
          <S13Privacy />
        </Ctx.Provider>
      </MemoryRouter>,
    );
  }

  it('on failure the state does NOT flip and msg.notSaved is shown', async () => {
    recordAiConsentMock.mockResolvedValue({ ok: false, error: 'UPSTREAM' });
    renderS13();
    const btn = await screen.findByRole('button', { name: t('btn.aiWithdraw') });
    fireEvent.click(btn);
    await waitFor(() => expect(recordAiConsentMock).toHaveBeenCalledWith('decline'));
    // state unchanged: the button still shows the withdraw action (AI still on)
    expect(screen.getByRole('button', { name: t('btn.aiWithdraw') })).toBeTruthy();
    // and the failure toast appeared
    expect(await screen.findByText(t('msg.notSaved'))).toBeTruthy();
  });

  it('on success the state flips only after the server confirms', async () => {
    recordAiConsentMock.mockResolvedValue({ ok: true, data: null });
    renderS13();
    const btn = await screen.findByRole('button', { name: t('btn.aiWithdraw') });
    fireEvent.click(btn);
    await waitFor(() => expect(recordAiConsentMock).toHaveBeenCalledWith('decline'));
    expect(await screen.findByRole('button', { name: t('btn.aiAllow') })).toBeTruthy();
  });
});

describe('FQ-055: S05 tags AI tax/category and opens Lagi automatically', () => {
  const suggestion = {
    supplier: 'Kedai AI',
    date: '2026-12-02',
    totalSen: 1500,
    taxSen: 90,
    category: 'bahan_mentah' as const,
    mismatch: false,
    missing: [],
    promptVersion: 'v1',
  };

  it('a suggestion with tax/category renders their tags and the section is open', async () => {
    render(
      <MemoryRouter
        initialEntries={[
          { pathname: '/receipt/new/details', state: { suggestion } },
        ]}
      >
        <S05ReceiptDetails />
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.getAllByText(t('tag.aiCheck')).length).toBeGreaterThanOrEqual(2));
    expect(screen.getByText(t('field.tax'))).toBeTruthy();
    expect(screen.getByText(t('field.category'))).toBeTruthy();
    // the section toggle shows "Kurang" (open state)
    expect(screen.getByText(t('btn.less'))).toBeTruthy();
  });

  it('without AI values for tax/category the section stays closed', () => {
    render(
      <MemoryRouter
        initialEntries={[
          { pathname: '/receipt/new/details', state: { suggestion: { ...suggestion, taxSen: null, category: null } } },
        ]}
      >
        <S05ReceiptDetails />
      </MemoryRouter>,
    );
    // "Lagi" (the toggle) is present, but the section is closed: only the
    // supplier/date/total tags exist (3), never tax/category (which would
    // render 2 more).
    expect(screen.getByText(t('btn.more'))).toBeTruthy();
    expect(screen.getAllByText(t('tag.aiCheck')).length).toBe(3);
  });
});
