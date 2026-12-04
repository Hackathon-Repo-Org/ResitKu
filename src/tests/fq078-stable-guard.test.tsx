// FQ-078 · stable guardedBack: rendering the four form screens must NOT trigger
// the endless setHeaderGuard re-render loop ("Maximum update depth exceeded").
// A console.error spy must never see that message, and the screen component's
// render count stays small (a handful of renders, not hundreds).

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, cleanup, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(async () => ({ data: { session: { user: { id: 'u1' } } } })),
    },
    from: vi.fn(),
    storage: { from: vi.fn() },
  },
  sessionUserId: vi.fn(async () => 'u1'),
}));

vi.mock('../api/receipts', () => ({
  getReceipt: vi.fn(async () => ({ ok: true, data: {
    id: 't1', user_id: 'u1', receipt_date: '2026-12-04', supplier_name: 'X',
    category: null, total_sen: 100, tax_sen: null, photo_path: null,
    thumb_path: null, version: 1, created_at: 'x',
  }})),
  listRecentSuppliers: vi.fn(async () => ({ ok: true, data: [] })),
  findDuplicateReceipt: vi.fn(async () => ({ ok: true, data: null })),
  saveReceipt: vi.fn(async () => ({ ok: true, data: { id: 'x', version: 1 } })),
  updateReceipt: vi.fn(),
}));
vi.mock('../api/sales', () => ({
  getSale: vi.fn(async () => ({ ok: true, data: {
    id: 's1', user_id: 'u1', sale_date: '2026-12-04', kind: 'item',
    dessert_id: null, item_name: 'Kek', unit_price_sen: 500, quantity: 1,
    discount_sen: null, total_sen: 500, version: 1, created_at: 'x',
  }})),
  saveItemSale: vi.fn(),
  saveDailyTotal: vi.fn(),
  updateSale: vi.fn(),
  deleteSale: vi.fn(),
}));
vi.mock('../api/desserts', async (importOriginal) => {
  const orig = await importOriginal<typeof import('../api/desserts')>();
  return { ...orig, listDesserts: vi.fn(async () => ({ ok: true, data: [] })) };
});
vi.mock('../api/ai', () => ({ aiEnabled: () => false }));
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
  getPendingPhoto: vi.fn(() => null),
  clearPendingPhoto: vi.fn(),
}));

// Render-count probe: a wrapper component that counts mounts/renders of the
// wrapped element.
import { useEffect, useRef } from 'react';
function RenderProbe({ children, counter }: { children: React.ReactNode; counter: { n: number } }) {
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    counter.n += 1;
  });
  counter.n += 1;
  return <>{children}</>;
}

import { S05ReceiptDetails } from '../screens/S05ReceiptDetails';
import { S09QuickSale } from '../screens/S09QuickSale';
import { S10Desserts } from '../screens/S10Desserts';
import { SaleEdit } from '../screens/SaleEdit';

function renderAt(path: string, counter: { n: number }) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/receipt/new/details" element={<RenderProbe counter={counter}><S05ReceiptDetails /></RenderProbe>} />
        <Route path="/sell" element={<RenderProbe counter={counter}><S09QuickSale /></RenderProbe>} />
        <Route path="/desserts" element={<RenderProbe counter={counter}><S10Desserts /></RenderProbe>} />
        <Route path="/sales/:id" element={<RenderProbe counter={counter}><SaleEdit /></RenderProbe>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  cleanup();
  localStorage.clear();
});

describe('FQ-078: form screens do not loop on setHeaderGuard', () => {
  for (const [path, label] of [
    ['/receipt/new/details', 'S05'],
    ['/sell', 'S09'],
    ['/desserts', 'S10'],
    ['/sales/s1', 'SaleEdit'],
  ] as const) {
    it(`${label}: no "Maximum update depth" and a small render count`, async () => {
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const counter = { n: 0 };
      renderAt(path, counter);
      // let several effect cycles run — a loop would keep rendering
      await waitFor(() => expect(counter.n).toBeGreaterThan(0));
      await new Promise((r) => setTimeout(r, 150));
      await new Promise((r) => setTimeout(r, 150));

      const loopMsgs = errSpy.mock.calls.filter((c) =>
        String(c[0] ?? '').includes('Maximum update depth'),
      );
      expect(loopMsgs).toEqual([]); // no re-render loop
      expect(counter.n).toBeLessThan(5); // a handful, not hundreds
      errSpy.mockRestore();
    });
  }
});
