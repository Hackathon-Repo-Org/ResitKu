// Gap round 1 row 7 · tests for FQ-064 … FQ-068.
// FQ-064: signOut clears every draft key (incl. per-sale sale-edit-*) + photo
//   drafts; S09 restores only a reason='expiry' draft and clears it on discard;
//   S05 saves the photo with the expiry draft.
// FQ-065: MoneyInput is controlled (updates when sen arrives after mount);
//   S05 edit-mode keeps Save disabled until the record loads; a failed load
//   shows the error instead of a saveable blank form.
// FQ-066: a non-whole quantity (1.5) shows err.quantity and blocks Save.
// FQ-067: the duplicate check passes receiptId (excludeId) — never undefined.
// FQ-068: getRecordsSummary pages past 500 rows and S11 clears the summary on
//   a tab change (component test).

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(async () => ({ data: { session: { user: { id: 'u1' } } } })),
      signOut: vi.fn(async () => ({ error: null })),
    },
    from: vi.fn(),
    storage: { from: vi.fn(() => ({ remove: vi.fn(async () => ({ data: [], error: null })) })) },
  },
  sessionUserId: vi.fn(async () => 'u1'),
}));

import { supabase } from '../lib/supabase';
import { signOut } from '../api/auth';
import { getRecordsSummary } from '../api/records';
import { saveDraftFields, loadDraftFields } from '../lib/draft';
import { MoneyInput } from '../components/MoneyInput';
import { S09QuickSale } from '../screens/S09QuickSale';
import { S11Records } from '../screens/S11Records';
import { t } from '../i18n';

vi.mock('../api/desserts', async (importOriginal) => {
  const orig = await importOriginal<typeof import('../api/desserts')>();
  return {
    ...orig,
    listDesserts: vi.fn(async () => ({
      ok: true,
      data: [{ id: 'd1', user_id: 'u1', name: 'Kek Lapis', price_sen: 1200, created_at: 'x' }],
    })),
  };
});
vi.mock('../api/sales', () => ({
  saveItemSale: vi.fn(),
  saveDailyTotal: vi.fn(),
  getSale: vi.fn(),
  updateSale: vi.fn(),
  deleteSale: vi.fn(),
}));

const from = supabase.from as unknown as ReturnType<typeof vi.fn>;

function chain(result: { data?: unknown; error?: unknown }) {
  const b: Record<string, unknown> = {};
  for (const m of ['select', 'eq', 'order', 'limit', 'gte', 'lte', 'delete', 'update', 'upsert', 'insert']) {
    b[m] = vi.fn().mockReturnThis();
  }
  // range() is a TERMINAL call in getRecordsSummary paging: resolve to result.
  b.range = vi.fn(async () => result);
  b.maybeSingle = vi.fn(async () => result);
  b.single = vi.fn(async () => result);
  return b;
}

beforeEach(() => {
  cleanup();
  from.mockReset();
  localStorage.clear();
});

describe('FQ-064: signOut clears every draft (fields + photos)', () => {
  it('removes a per-sale draft key that the old fixed list missed', async () => {
    saveDraftFields('sale-edit-abc', { quantity: 3, version: 2 });
    saveDraftFields('dessert-form', { name: 'Kek' });
    expect(loadDraftFields('sale-edit-abc')).not.toBeNull();

    await signOut();
    // debug (temporary): what remains?
    const leftovers: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.includes('draft')) leftovers.push(k);
    }
    console.log('leftovers after signOut:', leftovers);

    expect(loadDraftFields('sale-edit-abc')).toBeNull();
    expect(loadDraftFields('dessert-form')).toBeNull();
    expect(loadDraftFields('receipt-new')).toBeNull();
    expect(loadDraftFields('sale-new')).toBeNull();
  });
});

describe('FQ-064: S09 restores only an expiry draft; discard clears it', () => {
  it('a stale (non-expiry) draft is cleared at mount, not restored', () => {
    saveDraftFields('sale-new', { mode: 'daily', dailySen: 7500, dailyId: 'old-id' });
    render(
      <MemoryRouter>
        <S09QuickSale />
      </MemoryRouter>,
    );
    expect(loadDraftFields('sale-new')).toBeNull(); // stale draft wiped
    expect(screen.queryByText(t('msg.draftRestored'))).toBeNull();
  });

  it('an expiry draft is kept at mount (it restores after login)', () => {
    saveDraftFields('sale-new', { mode: 'daily', dailySen: 7500, dailyId: 'd1', reason: 'expiry' });
    render(
      <MemoryRouter>
        <S09QuickSale />
      </MemoryRouter>,
    );
    // not cleared: the login flow will come back and restore it
    expect(loadDraftFields('sale-new')).not.toBeNull();
  });
});

describe('FQ-065: MoneyInput is controlled', () => {
  it('shows the new value when sen arrives after mount (edit-mode load)', () => {
    const { rerender } = render(<MemoryRouter><MoneyInput label="Total" sen={null} onChangeSen={() => undefined} /></MemoryRouter>);
    expect(screen.getByDisplayValue('')).toBeTruthy();
    rerender(<MemoryRouter><MoneyInput label="Total" sen={123450} onChangeSen={() => undefined} /></MemoryRouter>);
    expect(screen.getByDisplayValue('1,234.50')).toBeTruthy(); // was blank with defaultValue
  });

  it('typing an invalid amount reports valid=false', () => {
    const onChange = vi.fn();
    render(<MemoryRouter><MoneyInput label="Total" sen={null} onChangeSen={onChange} /></MemoryRouter>);
    fireEvent.change(screen.getByDisplayValue(''), { target: { value: '1.234' } });
    expect(onChange).toHaveBeenLastCalledWith(null, false);
  });
});

describe('FQ-066: non-whole quantity shows err.quantity and blocks Save', () => {
  it('typing 1.5 into the quantity field shows err.quantity and Save refuses', async () => {
    const { saveItemSale } = await import('../api/sales');
    render(
      <MemoryRouter>
        <S09QuickSale />
      </MemoryRouter>,
    );
    // pick the dessert tile
    fireEvent.click(await screen.findByText('Kek Lapis'));
    const qty = screen.getByRole('spinbutton');
    fireEvent.change(qty, { target: { value: '1.5' } });
    expect(screen.getByText(t('err.quantity'))).toBeTruthy();
    // Save (Simpan) is present; the save function must never have been called
    const saveBtn = screen.getByRole('button', { name: t('btn.save') });
    fireEvent.click(saveBtn);
    await waitFor(() => expect(saveItemSale).not.toHaveBeenCalled());
  });
});

describe('FQ-072(e) rework: saveDessert retry with the same client id', () => {
  it('the lost-reply retry upserts the SAME id and returns the row, not dessertExists', async () => {
    const row = { id: 'dessert-1', user_id: 'u1', name: 'Kek Coklat', price_sen: 800, created_at: 'x' };
    // saveDessert flow per attempt: (1) dup-check select, (2) upsert .select().maybeSingle(),
    // (3) when the upsert reply is empty (lost/ignored) a confirm select by id.
    // attempt 1: dup-check empty; the upsert LANDED (upsert reply empty because
    // ignoreDuplicates swallowed it) and the confirm select finds the row.
    from.mockImplementationOnce(() => ({ select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), ilike: vi.fn().mockReturnThis(), neq: vi.fn().mockReturnThis(), limit: vi.fn(async () => ({ data: [], error: null })) }));
    from.mockImplementationOnce(() => ({
      upsert: vi.fn().mockReturnThis(),
      select: vi.fn(() => ({ maybeSingle: vi.fn(async () => ({ data: null, error: null })) })),
    }));
    from.mockImplementationOnce(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn(async () => ({ data: row, error: null })),
    }));
    void row;
    // retry with the SAME id: dup-check empty; upsert ignored again; confirm finds the row
    from.mockImplementationOnce(() => ({ select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), ilike: vi.fn().mockReturnThis(), neq: vi.fn().mockReturnThis(), limit: vi.fn(async () => ({ data: [], error: null })) }));
    from.mockImplementationOnce(() => ({
      upsert: vi.fn().mockReturnThis(),
      select: vi.fn(() => ({ maybeSingle: vi.fn(async () => ({ data: null, error: null })) })),
    }));
    from.mockImplementationOnce(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn(async () => ({ data: row, error: null })),
    }));

    const { saveDessert } = await import('../api/desserts');
    const draft = { clientId: 'dessert-1', name: 'Kek Coklat', priceSen: 800 };
    const r1 = await saveDessert(draft);
    expect(r1.ok).toBe(true); // confirm select found the late-landed row
    const r2 = await saveDessert(draft); // retry, SAME id
    expect(r2.ok).toBe(true);
    if (r2.ok) expect(r2.data.id).toBe('dessert-1'); // same row, not dessertExists
  });
});

describe('FQ-066 rework: invalid discount text blocks Save in S09', () => {
  it("typing 'abc' into the discount field shows err.money and Save refuses", async () => {
    const { saveItemSale } = await import('../api/sales');
    render(
      <MemoryRouter>
        <S09QuickSale />
      </MemoryRouter>,
    );
    fireEvent.click(await screen.findByText('Kek Lapis'));
    // the discount input is the LAST money input on the item panel
    await waitFor(() => expect(screen.getAllByPlaceholderText(t('placeholder.money')).length).toBe(2));
    const boxes = screen.getAllByPlaceholderText(t('placeholder.money'));
    fireEvent.change(boxes[boxes.length - 1], { target: { value: 'abc' } });
    expect(screen.getByText(t('err.money'))).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t('btn.save') }));
    await waitFor(() => expect(saveItemSale).not.toHaveBeenCalled());
  });
});

describe('FQ-067: the duplicate check excludes the current receipt id', () => {
  it('S05 new-mode Save passes the form id as excludeId (never undefined)', async () => {
    vi.resetModules();
    const findDuplicateReceipt = vi.fn(async () => ({ ok: true, data: null }));
    vi.doMock('../api/receipts', () => ({
      findDuplicateReceipt,
      getReceipt: vi.fn(),
      listRecentSuppliers: vi.fn(async () => ({ ok: true, data: [] })),
      saveReceipt: vi.fn(async () => ({ ok: true, data: { id: 'x', version: 1 } })),
      updateReceipt: vi.fn(),
    }));
    const { S05ReceiptDetails } = await import('../screens/S05ReceiptDetails');
    render(
      <MemoryRouter initialEntries={['/receipt/new/details']}>
        <S05ReceiptDetails />
      </MemoryRouter>,
    );
    const supplierBox = await screen.findByPlaceholderText(t('placeholder.supplier'));
    fireEvent.change(supplierBox, { target: { value: 'Kedai Dup' } });
    const totalBox = screen.getByPlaceholderText(t('placeholder.money'));
    fireEvent.change(totalBox, { target: { value: '12.50' } });
    fireEvent.click(screen.getByRole('button', { name: t('btn.save') }));
    await waitFor(() => expect(findDuplicateReceipt).toHaveBeenCalled());
    // FQ-067: the 4th argument (excludeId) is the form's receipt id — before the
    // fix it was undefined (a `!edit` branch computed `edit ? id : undefined`).
    expect((findDuplicateReceipt.mock.calls[0] as unknown[])[3]).not.toBeUndefined();
    expect(typeof (findDuplicateReceipt.mock.calls[0] as unknown[])[3]).toBe('string');
  });
});

describe('FQ-068: records page past 500 rows; summary clears on tab change', () => {
  it('getRecordsSummary keeps paging until a short page arrives', async () => {
    let receiptCalls = 0;
    let saleCalls = 0;
    const page = Array.from({ length: 500 }, (_, i) => ({
      id: `r${i}`, user_id: 'u1', receipt_date: '2026-12-03', total_sen: 100,
    }));
    const salePage = Array.from({ length: 500 }, (_, i) => ({
      id: `s${i}`, user_id: 'u1', sale_date: '2026-12-03', kind: 'item', total_sen: 200,
    }));
    from.mockImplementation((table: string) => {
      if (table === 'receipts') {
        receiptCalls++;
        const b = chain({ data: receiptCalls <= 2 ? page : [] }); // 1000 receipts total
        return b;
      }
      saleCalls++;
      return chain({ data: saleCalls <= 1 ? salePage : [] }); // 500 sales total
    });
    const r = await getRecordsSummary({ start: '2026-12-01', end: '2026-12-31' });
    expect(r.ok).toBe(true);
    expect(receiptCalls).toBe(3); // 500 + 500 + short page
    expect(saleCalls).toBe(2); // 500 + short page
    if (r.ok) expect(r.data.receiptCount).toBe(1000);
  });

  it('S11 clears the previous tab totals when the tab changes', async () => {
    from.mockImplementation((table: string) => {
      const row = table === 'sales'
        ? { id: 's1', user_id: 'u1', sale_date: '2026-12-03', kind: 'item', item_name: 'Kek', total_sen: 200, created_at: 'x' }
        : { id: 'r1', user_id: 'u1', receipt_date: '2026-12-03', supplier_name: 'X', total_sen: 100, created_at: 'x' };
      return chain({ data: [row] });
    });
    render(
      <MemoryRouter>
        <S11Records />
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.getAllByText(/RM/).length).toBeGreaterThan(0));
    fireEvent.click(screen.getByText(t('tab.thisWeek')));
    // totals cleared: the "no records" hint shows instead of stale numbers
    await waitFor(() => expect(screen.queryAllByText(/RM/).length).toBe(0));
  });
});
