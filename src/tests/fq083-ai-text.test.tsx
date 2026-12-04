// FQ-083 · S13 shows hint.aiPermission (the §13.4 state text) and NOT
// msg.aiConsentPrompt (the S14 photo-time question). S14 still shows
// msg.aiConsentPrompt.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, cleanup, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: { getSession: vi.fn(async () => ({ data: { session: { user: { id: 'u1' } } } })) },
    from: vi.fn(),
  },
  sessionUserId: vi.fn(async () => 'u1'),
}));

vi.mock('../api/consent', () => ({
  getLatestConsentDate: vi.fn(async () => ({ ok: true, data: null })),
}));
vi.mock('../api/demo', () => ({ isDemoUser: vi.fn(async () => false) }));
vi.mock('../api/resit', () => ({
  getBusinessName: vi.fn(async () => ({ ok: true, data: null })),
  saveBusinessName: vi.fn(async () => ({ ok: true, data: null })),
}));
vi.mock('../api/dataRequests', () => ({
  hasOpenDataRequest: vi.fn(async () => ({ ok: true, data: null })),
  requestDataDeletion: vi.fn(async () => ({ ok: true, data: null })),
}));
vi.mock('../api/ai', async (importOriginal) => {
  const orig = await importOriginal<typeof import('../api/ai')>();
  return {
    ...orig,
    aiEnabled: () => true,
    // S14 ask-phase: no consent decision yet
    getAiConsent: vi.fn(async () => ({ ok: true, data: 'none' as const })),
  };
});
vi.mock('../api/auth', async (importOriginal) => {
  const orig = await importOriginal<typeof import('../api/auth')>();
  return { ...orig, signOut: vi.fn(async () => ({ ok: true, data: null })) };
});
vi.mock('idb-keyval', () => ({
  get: vi.fn(async () => null),
  set: vi.fn(async () => undefined),
  del: vi.fn(async () => undefined),
}));

const { S13Privacy } = await import('../screens/S13Privacy');
const { S14AiRead } = await import('../screens/S14AiRead');
const { Ctx } = await import('../AppContext');
const { t } = await import('../i18n');

function WithCtx({ children }: { children: React.ReactNode }) {
  return (
    <Ctx.Provider
      value={{
        session: { user: { id: 'u1' } } as never,
        consent: 'agreed',
        consentError: false,
        demo: false,
        refreshConsent: async () => undefined,
        headerGuard: null,
        setHeaderGuard: () => undefined,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

beforeEach(() => {
  cleanup();
  localStorage.clear();
});

describe('FQ-083: the AI permission text per screen', () => {
  it('S13 renders hint.aiPermission and not msg.aiConsentPrompt', async () => {
    render(
      <MemoryRouter initialEntries={['/privacy']}>
        <WithCtx>
          <S13Privacy />
        </WithCtx>
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.getByText(t('label.aiPermission'))).toBeTruthy());
    expect(screen.getByText(t('hint.aiPermission'))).toBeTruthy();
    expect(screen.queryByText(t('msg.aiConsentPrompt'))).toBeNull();
  });

  it('S14 still renders msg.aiConsentPrompt (consent question unchanged)', async () => {
    render(
      <MemoryRouter initialEntries={['/receipt/new/ai']}>
        <WithCtx>
          <S14AiRead />
        </WithCtx>
      </MemoryRouter>,
    );
    expect(await screen.findByText(t('msg.aiConsentPrompt'))).toBeTruthy();
  });
});
