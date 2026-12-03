// FQ-065 rework · MoneyInput keeps the TYPED TEXT on screen:
//   typing '12.50' → the field shows '12.50' (never reformatted mid-typing)
//   and the last onChangeSen is (1250, true);
//   typing 'abc' → the field keeps 'abc' and reports (null, false);
//   a sen change from OUTSIDE (edit-mode load) replaces the displayed text.

import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MoneyInput } from '../components/MoneyInput';

function renderMoney(sen: number | null, onChangeSen = (_s: number | null, _v: boolean) => undefined) {
  cleanup();
  const { rerender } = render(
    <MemoryRouter>
      <MoneyInput label="Total" sen={sen} onChangeSen={onChangeSen} />
    </MemoryRouter>,
  );
  const input = () => screen.getByPlaceholderText('0.00') as HTMLInputElement;
  const type = (value: string) => {
    // simulate per-keystroke typing (no userEvent dependency)
    let current = input().value;
    for (const ch of value) {
      current += ch;
      fireEvent.change(input(), { target: { value: current } });
    }
  };
  return { input, rerender: (nextSen: number | null) => rerender(
    <MemoryRouter><MoneyInput label="Total" sen={nextSen} onChangeSen={onChangeSen} /></MemoryRouter>,
  ), type };
}

describe('FQ-065 rework: MoneyInput typed-text state', () => {
  it("typing '12.50' shows 12.50 and the last onChangeSen is (1250, true)", () => {
    const calls: Array<[number | null, boolean]> = [];
    const m = renderMoney(null, (sen, valid) => calls.push([sen, valid]));
    m.type('12.50');
    expect(m.input().value).toBe('12.50');
    expect(calls[calls.length - 1]).toEqual([1250, true]);
  });

  it("typing '1' shows '1' (no mid-typing reformat to 1.00)", () => {
    const m = renderMoney(null, () => undefined);
    m.type('1');
    expect(m.input().value).toBe('1');
  });

  it("typing 'abc' keeps 'abc' on screen and reports (null, false)", () => {
    const calls: Array<[number | null, boolean]> = [];
    const m = renderMoney(null, (sen, valid) => calls.push([sen, valid]));
    m.type('abc');
    expect(m.input().value).toBe('abc');
    expect(calls[calls.length - 1]).toEqual([null, false]);
  });

  it('a sen change from outside (edit load) replaces the displayed text', () => {
    const m = renderMoney(null, () => undefined);
    m.type('5');
    m.rerender(123450); // edit-mode load: sen arrives after mount
    expect(m.input().value).toBe('1,234.50');
  });
});
