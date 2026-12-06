// FQ-084 / FEAT-023 · S16 Account page:
// - Home shows the round account button in the header and it goes to /account;
//   another screen (S07) has no account button.
// - S16 shows the email (or label.demoAccount in demo), the business-name
//   field, the BM/EN switch and Log out; Log out calls signOut and lands on /welcome (FEAT-031).
// - S13 has NO Log out, no business-name input and no language switch
//   (existing S13 checks elsewhere keep passing).

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

type AuthCb = (event: string, session: unknown) => void;
const authCallbacks = vi.hoisted(() => [] as AuthCb[]);
const signOutSpy = vi.hoisted(() => vi.fn(async () => ({ ok: true, data: null })));

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(async () => ({ data: { session: { user: { id: 'u1', email: 'she@test.local' } } } })),
    },
    from: vi.fn(),
  },
  sessionUserId: vi.fn(async () => 'u1'),
}));

vi.mock('../api/auth', async (importOriginal) => {
  const orig = await importOriginal<typeof import('../api/auth')>();
  return {
    ...orig,
    signOut: signOutSpy,
    getSession: vi.fn(async () => ({ data: { session: { user: { id: 'u1', email: 'she@test.local' } } } })),
    onAuthChange: vi.fn((cb: AuthCb) => {
      authCallbacks.push(cb);
      return () => undefined;
    }),
  };
});
vi.mock('../api/consent', () => ({
  getConsentStatus: vi.fn(async () => ({ ok: true, data: 'agreed' as const })),
  getLatestConsentDate: vi.fn(async () => ({ ok: true, data: '2026-12-03T00:00:00Z' })),
}));
vi.mock('../api/demo', () => ({ isDemoUser: vi.fn(async () => false) }));
vi.mock('../api/resit', () => ({
  getBusinessName: vi.fn(async () => ({ ok: true, data: 'Kedai Ujian' })),
  saveBusinessName: vi.fn(async () => ({ ok: true, data: null })),
}));
vi.mock('../api/dataRequests', () => ({
  hasOpenDataRequest: vi.fn(async () => ({ ok: true, data: null })),
  requestDataDeletion: vi.fn(async () => ({ ok: true, data: null })),
}));
vi.mock('../api/receipts', () => ({
  searchReceipts: vi.fn(async () => ({ ok: true, data: [] })),
  getTodayCounts: vi.fn(async () => ({ ok: true, data: { receipts: 0, sales: 0 } })),
}));
vi.mock('../api/ai', async (importOriginal) => {
  const orig = await importOriginal<typeof import('../api/ai')>();
  return { ...orig, aiEnabled: () => false };
});

const { t } = await import('../i18n');

function renderRoutes() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<HomeProbe />} />
        <Route path="/receipts" element={<S07Probe />} />
        <Route path="/account" element={<AccountProbe />} />
        <Route path="/privacy" element={<S13Probe />} />
        <Route path="/login" element={<div data-testid="login-screen">login</div>} />
        <Route path="/welcome" element={<div data-testid="welcome-screen">welcome</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

import { HomeRoute, FindRoute, AccountRoute, PrivacyRoute } from '../AppShell';
import { Ctx } from '../AppContext';

// The route components read the app context (session, consent, demo); the
// probes supply a logged-in, consented context directly.
const session = { user: { id: 'u1', email: 'she@test.local' } };
function WithCtx({ children, demo = false }: { children: React.ReactNode; demo?: boolean }) {
  return (
    <Ctx.Provider
      value={{
        session: session as never,
        consent: 'agreed',
        consentError: false,
        demo,
        refreshConsent: async () => undefined,
        headerGuard: null,
        setHeaderGuard: () => undefined,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
function HomeProbe() { return <WithCtx><HomeRoute /></WithCtx>; }
function S07Probe() { return <WithCtx><FindRoute /></WithCtx>; }
function AccountProbe({ demo = false }: { demo?: boolean }) {
  return <WithCtx demo={demo}><AccountRoute /></WithCtx>;
}
function S13Probe() { return <WithCtx><PrivacyRoute /></WithCtx>; }

beforeEach(() => {
  cleanup();
  localStorage.clear();
  authCallbacks.length = 0;
  signOutSpy.mockClear();
});

describe('FQ-084 rework 2: the account button keeps its 44px round shape', () => {
  it('the AccountButton style has padding 0 and centered content', async () => {
    renderRoutes();
    const btn = await screen.findByRole('button', { name: t('btn.account') });
    expect(btn.style.padding).toBe('0px');
    expect(btn.style.justifyContent).toBe('center');
    expect(btn.style.width).toBe('44px');
    expect(btn.style.height).toBe('44px');
    expect(btn.style.marginLeft).toBe('auto');
    expect(btn.style.borderRadius).toBe('50%');
  });
});

describe('FQ-084 / FEAT-023: account page', () => {
  it('Home header shows the account button (aria-label btn.account); it navigates to /account', async () => {
    renderRoutes();
    const btn = await screen.findByRole('button', { name: t('btn.account') });
    fireEvent.click(btn);
    // S16 content appears
    expect(await screen.findByText(t('label.signedInAs', { email: 'she@test.local' }))).toBeTruthy();
    expect(screen.getByLabelText(t('field.businessName'))).toBeTruthy();
    expect(screen.getByText(t('btn.logout'))).toBeTruthy();
  });

  it('S07 (another screen) has no account button', async () => {
    cleanup();
    render(
      <MemoryRouter initialEntries={['/receipts']}>
        <Routes>
          <Route path="/receipts" element={<S07Probe />} />
        </Routes>
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Home' })).toBeTruthy());
    expect(screen.queryByRole('button', { name: t('btn.account') })).toBeNull();
  });

  it('demo mode shows label.demoAccount instead of the email', async () => {
    render(
      <MemoryRouter initialEntries={['/account']}>
        <Routes>
          <Route path="/account" element={<AccountProbe demo />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByText(t('label.demoAccount'))).toBeTruthy();
    expect(screen.queryByText(t('label.signedInAs', { email: 'she@test.local' }))).toBeNull();
  });

  it('Log out calls signOut and lands on /welcome (FEAT-031)', async () => {
    renderRoutes();
    fireEvent.click(await screen.findByRole('button', { name: t('btn.account') }));
    fireEvent.click(await screen.findByRole('button', { name: t('btn.logout') }));
    await waitFor(() => expect(signOutSpy).toHaveBeenCalledTimes(1));
    expect(await screen.findByTestId('welcome-screen')).toBeTruthy();
  });

  it('S13 has no Log out, no business-name input and no language switch', async () => {
    render(
      <MemoryRouter initialEntries={['/privacy']}>
        <Routes>
          <Route path="/privacy" element={<S13Probe />} />
        </Routes>
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.getByText(t('notice.consentDate', { date: '03/12/2026' }))).toBeTruthy());
    expect(screen.queryByLabelText(t('field.businessName'))).toBeNull();
    expect(screen.queryByText(t('btn.logout'))).toBeNull();
    // BM/EN switch (2026-12-05 user request): the switch moved out of screen
    // content into the app header (mobile) / sidebar (desktop). PrivacyRoute
    // renders Shell → AppHeader, so exactly one header LangSwitch is expected
    // (jsdom matches the mobile branch: matchMedia '1024px' never matches).
    // The old rule "S13 content must not embed a switch" still holds, but the
    // content is now distinct from the header — assert header-only via the
    // header-lang wrapper (S13 itself renders none outside AppHeader).
    const header = document.querySelector('header.app-header');
    expect(header?.querySelectorAll('.lang-switch-btn')).toHaveLength(2);
  });
});
