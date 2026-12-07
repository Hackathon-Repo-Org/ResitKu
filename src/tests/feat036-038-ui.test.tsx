// FEAT-036 product panel + search on Jual, FEAT-037 landing page,
// FEAT-038 install-app card.

import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

vi.mock('../api/desserts', () => ({
  listDesserts: vi.fn(async () => ({
    ok: true,
    data: ['Kuih lapis', 'Seri muka', 'Kek batik', 'Onde-onde', 'Kuih talam'].map((name, i) => ({
      id: `d${i}`,
      user_id: 'u1',
      name,
      price_sen: 100 * (i + 1),
      created_at: '2026-12-01T00:00:00Z',
    })),
  })),
  saveDessert: vi.fn(),
  deleteDessert: vi.fn(),
}));
vi.mock('../api/sales', () => ({ saveItemSale: vi.fn(), saveDailyTotal: vi.fn() }));
vi.mock('../api/demo', () => ({ startDemo: vi.fn(async () => ({ ok: true })) }));
vi.mock('../lib/draft', () => ({
  loadDraftFields: vi.fn(() => null),
  saveDraftFields: vi.fn(),
  clearDraft: vi.fn(),
}));

import { S09QuickSale } from '../screens/S09QuickSale';
import { S20Welcome } from '../screens/S20Welcome';
import { InstallCard } from '../components/InstallCard';
import { __setInstallEventForTest } from '../lib/installPrompt';
import { t } from '../i18n';

function setDesktop(on: boolean) {
  window.matchMedia = ((q: string) => ({
    matches: on && q.includes('min-width: 1024px'),
    media: q,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
}

function renderSell() {
  return render(
    <MemoryRouter initialEntries={['/sell']}>
      <Routes>
        <Route path="/sell" element={<S09QuickSale />} />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
  setDesktop(false);
});

describe('FEAT-036 · Jual product panel', () => {
  it('search filters the products by name (case-insensitive) and shows no-match', async () => {
    setDesktop(false);
    renderSell();
    await waitFor(() => expect(screen.getByText('Kuih lapis')).toBeTruthy());
    const search = screen.getByRole('searchbox', { name: t('field.searchProduct') });
    fireEvent.change(search, { target: { value: 'KUIH' } });
    expect(screen.getByText('Kuih lapis')).toBeTruthy();
    expect(screen.getByText('Kuih talam')).toBeTruthy();
    expect(screen.queryByText('Seri muka')).toBeNull();
    fireEvent.change(search, { target: { value: 'zzz' } });
    expect(screen.getByText(t('msg.noMatch'))).toBeTruthy();
  });

  it('mobile: the grid hides once a product is picked (unchanged flow)', async () => {
    setDesktop(false);
    renderSell();
    await waitFor(() => expect(screen.getByText('Seri muka')).toBeTruthy());
    fireEvent.click(screen.getByText('Seri muka'));
    expect(screen.queryByRole('searchbox')).toBeNull();
    expect(screen.getByText(t('field.quantity'))).toBeTruthy();
  });

  it('desktop: products stay at the side next to the selected item form', async () => {
    setDesktop(true);
    renderSell();
    await waitFor(() => expect(screen.getByText('Seri muka')).toBeTruthy());
    expect(screen.getByText(t('hint.pickProduct'))).toBeTruthy();
    fireEvent.click(screen.getByText('Seri muka'));
    const panel = screen.getByRole('complementary', { name: t('label.products') });
    expect(panel).toBeTruthy();
    expect(screen.getByText(t('field.quantity'))).toBeTruthy();
    // the picked tile is marked, and another product can be picked directly
    expect(screen.getByRole('button', { name: /Seri muka/, pressed: true })).toBeTruthy();
    fireEvent.click(screen.getByText('Kek batik'));
    expect(screen.getByRole('button', { name: /Kek batik/, pressed: true })).toBeTruthy();
  });
});

describe('FEAT-037 · landing page', () => {
  it('shows hero, features, three steps, privacy and every action once', () => {
    render(
      <MemoryRouter>
        <S20Welcome />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { level: 1, name: t('welcome.headline') })).toBeTruthy();
    expect(screen.getByText(t('welcome.fShareT'))).toBeTruthy();
    for (const n of [1, 2, 3]) expect(screen.getByText(t(`welcome.step${n}T`))).toBeTruthy();
    expect(screen.getByText(t('welcome.privacyLine'))).toBeTruthy();
    for (const k of ['btn.welcomeSignup', 'btn.welcomeLogin', 'btn.tryDemo', 'btn.startNow']) {
      expect(screen.getAllByRole('button', { name: t(k) })).toHaveLength(1);
    }
  });
});

describe('FEAT-038 · install card (Uiverse form design)', () => {
  it('Android: Install opens the browser prompt when offered', async () => {
    localStorage.removeItem('resitku:install-card-hidden');
    localStorage.removeItem('resitku:install-card-seen');
    const prompt = vi.fn(async () => {});
    __setInstallEventForTest(
      Object.assign(new Event('beforeinstallprompt'), {
        prompt,
        userChoice: Promise.resolve({ outcome: 'accepted' as const }),
      }),
    );
    render(<InstallCard />);
    expect(screen.getByTestId('install-card')).toBeTruthy();
    expect(screen.getByText(t('install.android1'))).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: t('btn.installApp') }));
    });
    expect(prompt).toHaveBeenCalledOnce();
    expect(screen.queryByTestId('install-card')).toBeNull(); // accepted → hidden
    localStorage.removeItem('resitku:install-card-hidden');
    localStorage.removeItem('resitku:install-card-seen');
  });

  it('iPhone tab shows the Safari steps; Got it hides the card and remembers', () => {
    localStorage.removeItem('resitku:install-card-hidden');
    localStorage.removeItem('resitku:install-card-seen');
    __setInstallEventForTest(null);
    render(<InstallCard />);
    fireEvent.click(screen.getByRole('tab', { name: 'iPhone' }));
    expect(screen.getByRole('tab', { name: 'iPhone', selected: true })).toBeTruthy();
    expect(screen.getByText(t('install.iphone1'))).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t('install.gotIt') }));
    expect(screen.queryByTestId('install-card')).toBeNull();
    cleanup();
    render(<InstallCard />);
    expect(screen.queryByTestId('install-card')).toBeNull();
    localStorage.removeItem('resitku:install-card-hidden');
    localStorage.removeItem('resitku:install-card-seen');
  });
});

describe('FEAT-038 · install card shows once on Home; always on /install', () => {
  it('Home: second visit does not show it again; the page still does', () => {
    localStorage.removeItem('resitku:install-card-hidden');
    localStorage.removeItem('resitku:install-card-seen');
    __setInstallEventForTest(null);
    render(<InstallCard />);
    expect(screen.getByTestId('install-card')).toBeTruthy();
    cleanup();
    render(<InstallCard />); // next Home visit
    expect(screen.queryByTestId('install-card')).toBeNull();
    cleanup();
    render(<InstallCard mode="page" />);
    expect(screen.getByTestId('install-card')).toBeTruthy();
    expect(screen.queryByRole('button', { name: t('install.gotIt') })).toBeNull();
    localStorage.removeItem('resitku:install-card-seen');
  });
});

describe('BM/EN switch reaches the sidebar, tour and guide', () => {
  it('re-translates text that used to be fixed at load', async () => {
    const { setLang, useLang } = await import('../i18n');
    const { Sidebar } = await import('../components/Sidebar');
    const { FirstRunTour } = await import('../components/FirstRunTour');
    const { S21Guide } = await import('../screens/S21Guide');
    function Harness() {
      useLang(); // same as AppShell: re-render on a language change
      return (
        <MemoryRouter>
          <Sidebar />
          <FirstRunTour userId="lang-test-user" />
          <S21Guide />
        </MemoryRouter>
      );
    }
    const count = (s: string) =>
      screen.queryAllByText((_, el) =>
        !!el && Array.from(el.childNodes).some((n) => n.nodeType === 3 && (n.textContent ?? '').includes(s)),
      ).length;
    const texts = () => [t('nav.capture'), t('tour.step1'), t('guide.step1Body')];
    setLang('ms');
    render(<Harness />);
    const bm = texts();
    for (const s of bm) expect(count(s)).toBeGreaterThan(0);
    act(() => setLang('en'));
    const en = texts();
    for (let i = 0; i < en.length; i++) expect(en[i]).not.toBe(bm[i]);
    for (const s of en) expect(count(s)).toBeGreaterThan(0);
    for (const s of bm) expect(count(s)).toBe(0);
    act(() => setLang('ms'));
  });
});
