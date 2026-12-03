// FQ-044 · regression test: the four form screens must STAY OPEN after mount.
// The bug: setHeaderGuard(guardedBack) treats the function as a state UPDATER,
// calls it immediately on mount, and the form navigates away at once.
// Fix: setHeaderGuard(() => guardedBack). This test renders each route inside
// MemoryRouter + the app context and asserts the form (not a redirect) is shown.

import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

// The forms call APIs on mount (recent suppliers, desserts, the sale row) and
// read the session. Mock the whole api layer to return safe, empty results.
vi.mock('../api/receipts', () => ({
  getReceipt: vi.fn(async () => ({ ok: true, data: {
    id: 't1', user_id: 'u1', receipt_date: '2026-12-03', supplier_name: 'X',
    category: null, total_sen: 100, tax_sen: null, photo_path: null,
    thumb_path: null, version: 1, created_at: '2026-12-03T00:00:00Z',
  }})),
  listRecentSuppliers: vi.fn(async () => ({ ok: true, data: [] })),
  saveReceipt: vi.fn(),
  updateReceipt: vi.fn(),
  findDuplicateReceipt: vi.fn(async () => ({ ok: true, data: null })),
}));

vi.mock('../api/sales', () => ({
  getSale: vi.fn(async () => ({ ok: true, data: {
    id: 's1', user_id: 'u1', sale_date: '2026-12-03', kind: 'item',
    dessert_id: null, item_name: 'Kek', unit_price_sen: 500, quantity: 1,
    discount_sen: null, total_sen: 500, version: 1, created_at: '2026-12-03T00:00:00Z',
  }})),
  saveItemSale: vi.fn(),
  saveDailyTotal: vi.fn(),
  updateSale: vi.fn(),
  deleteSale: vi.fn(),
}));

vi.mock('../api/desserts', () => ({
  listDesserts: vi.fn(async () => ({ ok: true, data: [] })),
  saveDessert: vi.fn(),
  deleteDessert: vi.fn(),
}));

vi.mock('../api/ai', () => ({ aiEnabled: () => false }));
vi.mock('../lib/draft', () => ({
  loadDraftFields: vi.fn(() => null),
  saveDraftFields: vi.fn(),
  clearDraft: vi.fn(),
  loadDraftPhoto: vi.fn(async () => null),
}));
vi.mock('../lib/photoStore', () => ({
  getPendingPhoto: vi.fn(() => null),
  clearPendingPhoto: vi.fn(),
}));

import { S05ReceiptDetails } from '../screens/S05ReceiptDetails';
import { S09QuickSale } from '../screens/S09QuickSale';
import { S10Desserts } from '../screens/S10Desserts';
import { SaleEdit } from '../screens/SaleEdit';
import { t } from '../i18n';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/receipt/new/details" element={<S05ReceiptDetails />} />
        <Route path="/sell" element={<S09QuickSale />} />
        <Route path="/desserts" element={<S10Desserts />} />
        <Route path="/sales/:id" element={<SaleEdit />} />
        {/* the "bounced to" destinations — if we land here, the test fails */}
        <Route path="/" element={<div data-testid="home-redirect" />} />
        <Route path="/records" element={<div data-testid="records-redirect" />} />
        <Route path="/login" element={<div data-testid="login-redirect" />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('FQ-044: form routes stay open after mount', () => {
  it('S05 receipt details stays on /receipt/new/details (Masuk manual does not bounce)', async () => {
    renderAt('/receipt/new/details');
    // The header guard effect runs after mount; the form must still be there.
    await waitFor(() => {
      expect(screen.getByText(t('title.receiptDetails'))).toBeTruthy();
    });
    expect(screen.queryByTestId('home-redirect')).toBeNull();
    // let any late effects settle, then assert again
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.getByText(t('title.receiptDetails'))).toBeTruthy();
  });

  it('S09 quick sale stays on /sell', async () => {
    renderAt('/sell');
    await waitFor(() => {
      expect(screen.getByText(t('title.sell'))).toBeTruthy();
    });
    expect(screen.queryByTestId('home-redirect')).toBeNull();
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.getByText(t('title.sell'))).toBeTruthy();
  });

  it('S10 my desserts stays on /desserts', async () => {
    renderAt('/desserts');
    await waitFor(() => {
      expect(screen.getByText(t('title.desserts'))).toBeTruthy();
    });
    expect(screen.queryByTestId('home-redirect')).toBeNull();
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.getByText(t('title.desserts'))).toBeTruthy();
  });

  it('SaleEdit stays on /sales/:id', async () => {
    renderAt('/sales/s1');
    // the sale row loads; the form (heading + item) must still be there.
    // 'Kek' appears in both the heading and the body — use getAllByText.
    await waitFor(() => {
      expect(screen.getAllByText('Kek').length).toBeGreaterThan(0);
    });
    expect(screen.queryByTestId('records-redirect')).toBeNull();
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.getAllByText('Kek').length).toBeGreaterThan(0);
  });
});
