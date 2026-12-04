// FQ-091/092 rework · integration test: /forgot and /signup must be reachable
// WITHOUT a session — a logged-out visitor sees the S17 / S19 content, not the
// login form. (The bug: the routes sat inside the <Route element={<Guarded />}>
// group, so Guarded redirected them to /login.)

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, cleanup } from '@testing-library/react';

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(async () => ({ data: { session: null } })), // NO session
      onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
    },
    from: vi.fn(),
  },
  sessionUserId: vi.fn(async () => 'u1'),
}));

vi.mock('../api/auth', async (importOriginal) => {
  const orig = await importOriginal<typeof import('../api/auth')>();
  return { ...orig, getSession: vi.fn(async () => null) };
});
vi.mock('../api/consent', () => ({
  getConsentStatus: vi.fn(async () => ({ ok: true, data: 'none' as const })),
  getLatestConsentDate: vi.fn(async () => ({ ok: true, data: null })),
}));
vi.mock('../api/demo', () => ({ isDemoUser: vi.fn(async () => false) }));
vi.mock('../api/receipts', () => ({
  getTodayCounts: vi.fn(async () => ({ ok: true, data: { receipts: 0, sales: 0 } })),
}));
vi.mock('../api/ai', async (importOriginal) => {
  const orig = await importOriginal<typeof import('../api/ai')>();
  return { ...orig, aiEnabled: () => false, getAiConsent: vi.fn(async () => ({ ok: true, data: 'none' as const })) };
});
vi.mock('../api/dataRequests', () => ({
  hasOpenDataRequest: vi.fn(async () => ({ ok: true, data: null })),
}));
vi.mock('idb-keyval', () => ({
  get: vi.fn(async () => null),
  set: vi.fn(async () => undefined),
  del: vi.fn(async () => undefined),
}));

import { App } from '../AppShell';
import { t } from '../i18n';

beforeEach(() => {
  cleanup();
  localStorage.clear();
});

describe('FQ-091/092 rework: /forgot and /signup are reachable without a session', () => {
  it('a logged-out visitor at /forgot sees the S17 forgot-password content', async () => {
    render(<App />, { wrapper: undefined });
    // navigate by history is not directly available; render App and use window.history
    window.history.pushState({}, '', '/forgot');
    // the App renders its own BrowserRouter — a full re-mount is needed per path,
    // so this test navigates via pushState after mount and waits for S17 content
    await waitFor(() => expect(document.body.textContent).toContain(t('hint.forgotPassword')), { timeout: 5000 });
    expect(document.body.textContent).not.toContain(t('btn.login'));
  });

  it('a logged-out visitor at /signup sees the S19 sign-up content', async () => {
    cleanup();
    render(<App />);
    window.history.pushState({}, '', '/signup');
    await waitFor(() => expect(document.body.textContent).toContain(t('btn.signUp')), { timeout: 5000 });
    expect(document.body.textContent).toContain(t('btn.goLogin'));
  });
});
