// Profile card on S16 Account (adapted from Uiverse.io by WattoRex, MIT).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

const counts = vi.fn();
vi.mock('../api/records', () => ({ getAccountCounts: () => counts() }));

import { ProfileCard } from '../components/ProfileCard';
import { t } from '../i18n';

afterEach(cleanup);

describe('ProfileCard', () => {
  it('shows business name, initials, email, active status and the counts', async () => {
    counts.mockResolvedValueOnce({ ok: true, data: { receipts: 12, sales: 34, desserts: 5 } });
    const onEdit = vi.fn();
    render(<ProfileCard businessName="Kuih Mak Ani" email="ani@example.com" demo={false} onEdit={onEdit} />);
    expect(screen.getByText('Kuih Mak Ani')).toBeTruthy();
    expect(screen.getAllByText('KM')).toHaveLength(2); // avatar + big background mark
    expect(screen.getByText('ani@example.com')).toBeTruthy();
    expect(screen.getByText(new RegExp(t('profile.statusActive')))).toBeTruthy();
    await waitFor(() => expect(screen.getByText('34')).toBeTruthy());
    expect(screen.getByText('12')).toBeTruthy();
    expect(screen.getByText('5')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t('profile.edit')) }));
    expect(onEdit).toHaveBeenCalledOnce();
  });

  it('demo account: demo status, placeholder name; a failed count shows — not 0', async () => {
    counts.mockResolvedValueOnce({ ok: false, error: 'NETWORK' });
    render(<ProfileCard businessName={null} email={null} demo onEdit={() => {}} />);
    expect(screen.getByText(t('profile.noName'))).toBeTruthy();
    expect(screen.getByText(new RegExp(t('profile.statusDemo')))).toBeTruthy();
    await waitFor(() => expect(screen.getAllByText('—')).toHaveLength(3));
    expect(screen.queryByText('0')).toBeNull();
  });
});
