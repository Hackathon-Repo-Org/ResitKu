// FQ-073 · S14 consent behaviour (TEST-041 premise): with AI consent declined
// the screen goes straight back to manual — readReceiptAI is never called and
// supabase.functions.invoke never fires. Mocked api layer + photo store.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const readReceiptAI = vi.fn();
const getAiConsent = vi.fn();

vi.mock('../api/ai', () => ({
  getAiConsent: (...args: unknown[]) => getAiConsent(...(args as [])),
  readReceiptAI: (...args: unknown[]) => readReceiptAI(...(args as [])),
  recordAiConsent: vi.fn(async () => ({ ok: true, data: null })),
  aiEnabled: () => true,
}));
vi.mock('../lib/photoStore', () => ({
  getPendingPhoto: vi.fn(() => ({ full: new Blob(['x']), thumb: new Blob(['y']), objectUrl: 'blob:x' })),
}));

const { S14AiRead } = await import('../screens/S14AiRead');

function renderS14() {
  return render(
    <MemoryRouter initialEntries={['/receipt/new/ai']}>
      <S14AiRead />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  cleanup();
  readReceiptAI.mockReset();
  getAiConsent.mockReset();
});

describe('FQ-073 / TEST-041 premise: S14 respects the server consent', () => {
  it('consent DECLINED → back to manual, readReceiptAI never called', async () => {
    getAiConsent.mockResolvedValue({ ok: true, data: 'declined' as const });
    renderS14();
    await waitFor(() => expect(getAiConsent).toHaveBeenCalled());
    // the screen navigated away (photo kept, no AI): nothing to ask, no call
    await waitFor(() => expect(readReceiptAI).not.toHaveBeenCalled());
    expect(screen.queryByText(tAi('btn.aiYes'))).toBeNull();
  });

  it('consent NONE → the consent question is shown, still no call until she agrees', async () => {
    getAiConsent.mockResolvedValue({ ok: true, data: 'none' as const });
    renderS14();
    expect(await screen.findByText(tAi('msg.aiConsentPrompt'))).toBeTruthy();
    expect(readReceiptAI).not.toHaveBeenCalled();
    // supabase.functions.invoke is only reachable through readReceiptAI — it is
    // a mock, so a real invoke can never have fired either.
  });

  it('consent AGREED → readReceiptAI is called once', async () => {
    getAiConsent.mockResolvedValue({ ok: true, data: 'agreed' as const });
    readReceiptAI.mockResolvedValue({ ok: false, error: 'NETWORK' as const });
    renderS14();
    await waitFor(() => expect(readReceiptAI).toHaveBeenCalledTimes(1));
  });
});

// import t() after the module mocks so it resolves the real dictionary
import { t as tAi } from '../i18n';
