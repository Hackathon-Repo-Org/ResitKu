// FQ-085 · resit preview business name:
// no name → the compact input + Save with the hint is shown;
// save → renderResitPng is called again with the NEW businessName and the SAME
// resit number (assign_resit_no returns the stored number);
// failed save → the old image is kept and msg.notSaved shows.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: { getSession: vi.fn(async () => ({ data: { session: { user: { id: 'u1' } } } })) },
    from: vi.fn(),
  },
  sessionUserId: vi.fn(async () => 'u1'),
}));

const saleRow = {
  id: '11111111-1111-4111-8111-111111111111', user_id: 'u1', sale_date: '2026-12-04',
  kind: 'item' as const, dessert_id: null, item_name: 'Kek', unit_price_sen: 500,
  quantity: 2, discount_sen: null, total_sen: 1000, version: 1, created_at: 'x', resit_no: 3,
};

const getBusinessName = vi.hoisted(() => vi.fn());
const saveBusinessName = vi.hoisted(() => vi.fn());
const buildResitData = vi.hoisted(() => vi.fn());
const renderResitPng = vi.hoisted(() => vi.fn());

const getSale = vi.hoisted(() =>
  vi.fn(async () => ({ ok: true, data: saleRow })),
);
vi.mock('../api/sales', () => ({ getSale }));
vi.mock('../api/resit', () => ({
  getSale: vi.fn(async () => ({ ok: true, data: saleRow })),
  getBusinessName: (...a: unknown[]) => getBusinessName(...(a as [])),
  saveBusinessName: (...a: unknown[]) => saveBusinessName(...(a as [])),
  buildResitData: (...a: unknown[]) => buildResitData(...(a as [])),
  renderResitPng: (...a: unknown[]) => renderResitPng(...(a as [])),
  shareOrDownload: vi.fn(),
}));

const { S12ResitPreview } = await import('../screens/S12ResitPreview');
const { t } = await import('../i18n');

function renderS12() {
  // S12 reads :id via useParams — it must mount under a matching Route.
  return render(
    <MemoryRouter initialEntries={['/sales/s1/resit']}>
      <Routes>
        <Route path="/sales/:id/resit" element={<S12ResitPreview />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  cleanup();
  getBusinessName.mockReset();
  saveBusinessName.mockReset();
  buildResitData.mockReset();
  renderResitPng.mockReset();
  renderResitPng.mockImplementation(async () => new Blob(['png'], { type: 'image/png' }));
  // every mount calls getBusinessName — a default keeps the tree alive
  getBusinessName.mockResolvedValue({ ok: true, data: null });
  // the mount chain: getSale → buildResitData → renderResitPng
  buildResitData.mockResolvedValue({
    ok: true,
    data: { businessName: null, number: 'R-0003', date: '04/12/2026', itemLine: 'Kek × 2', total: 'RM10.00' },
  });
});

describe('FQ-085: business name on the resit preview', () => {
  it('no saved name → the compact input + Save with the hint are shown', async () => {
    getBusinessName.mockResolvedValue({ ok: true, data: null });
    buildResitData.mockResolvedValue({
      ok: true,
      data: { businessName: null, number: 'R-0003', date: '04/12/2026', itemLine: 'Kek × 2', total: 'RM10.00' },
    });
    renderS12();
    expect(await screen.findByLabelText(t('field.businessName'))).toBeTruthy();
    // FQ-085 rework: label.noBusinessName appears EXACTLY ONCE (only the
    // compact field's hint — S12's own line shows just number · date)
    expect(screen.getAllByText(t('label.noBusinessName')).length).toBe(1);
    expect(screen.getByRole('button', { name: t('btn.save') })).toBeTruthy();
  });

  it('a successful save calls renderResitPng again with the NEW name and the SAME number', async () => {
    let savedName: string | null = null;
    getBusinessName.mockImplementation(async () => ({ ok: true, data: savedName }));
    buildResitData.mockImplementation(async () => ({
      ok: true,
      data: {
        businessName: savedName,
        number: 'R-0003', // stored number — assign_resit_no never renumbers
        date: '04/12/2026',
        itemLine: 'Kek × 2',
        total: 'RM10.00',
      },
    }));
    renderS12();
    const input = await screen.findByLabelText(t('field.businessName'));
    // wait for the mount chain (getSale → buildResitData → renderResitPng)
    await waitFor(() => expect(buildResitData).toHaveBeenCalledTimes(1));

    // she types a name and saves
    savedName = 'Kedai FQ85';
    fireEvent.change(input, { target: { value: 'Kedai FQ85' } });
    saveBusinessName.mockResolvedValueOnce({ ok: true, data: null });
    fireEvent.click(screen.getByRole('button', { name: t('btn.save') }));

    await waitFor(() => expect(buildResitData).toHaveBeenCalledTimes(2));
    // the second render call carries the new business name, same number
    const secondRenderArg = renderResitPng.mock.calls[1][0] as { businessName: string; number: string };
    expect(secondRenderArg.businessName).toBe('Kedai FQ85');
    expect(secondRenderArg.number).toBe('R-0003');
    expect(renderResitPng).toHaveBeenCalledTimes(2);
  });

  it('a failed save keeps the old image and shows msg.notSaved', async () => {
    getBusinessName.mockImplementation(async () => ({ ok: true, data: null }));
    buildResitData.mockResolvedValue({
      ok: true,
      data: { businessName: null, number: 'R-0003', date: '04/12/2026', itemLine: 'Kek × 2', total: 'RM10.00' },
    });
    renderS12();
    const input = await screen.findByLabelText(t('field.businessName'));
    await waitFor(() => expect(buildResitData).toHaveBeenCalledTimes(1));

    // first save succeeds so an image exists
    saveBusinessName.mockResolvedValueOnce({ ok: true, data: null });
    fireEvent.change(input, { target: { value: 'Kedai Gagal' } });
    fireEvent.click(screen.getByRole('button', { name: t('btn.save') }));
    await waitFor(() => expect(renderResitPng).toHaveBeenCalledTimes(1));
    const rendersAfterFirstSave = renderResitPng.mock.calls.length;

    // after the successful save the compact field shows the name + btn.edit
    fireEvent.click(screen.getByRole('button', { name: t('btn.edit') }));
    // second save fails → no re-render, old image kept, msg.notSaved
    saveBusinessName.mockResolvedValueOnce({ ok: false, error: 'NETWORK' as const });
    fireEvent.click(screen.getByRole('button', { name: t('btn.save') }));
    await waitFor(() => expect(screen.getAllByText(t('msg.notSaved')).length).toBeGreaterThan(0));
    expect(renderResitPng).toHaveBeenCalledTimes(rendersAfterFirstSave);
  });
});
