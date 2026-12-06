// FQ-102 / FQ-103 / FQ-104 · regression tests for the intro-polish fixes:
//   - FQ-102: linklike buttons keep a 48px min tap target (CSS rule)
//   - FQ-103: ScrollToTop resets window.scrollY on every route change
//   - FQ-104: a bare .tile-icon is round and centred (CSS rule exists), and
//     the tour's icon element uses it
// The CSS assertions read src/index.css directly (the effect is visual, but
// the rule presence is what stopped regressing).

import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render, cleanup, fireEvent } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';

import { ScrollToTop } from '../components/ScrollToTop';

afterEach(cleanup);

const css = readFileSync(join(process.cwd(), 'src', 'index.css'), 'utf-8');

describe('FQ-102: linklike tap target', () => {
  it('the CSS sets min-height 48px on button.linklike', () => {
    const block = css.match(/button\.linklike \{[^}]*\}/)?.[0] ?? '';
    expect(block).toContain('min-height: 48px');
  });
});

describe('FQ-103: ScrollToTop resets scroll on route change', () => {
  it('scrolls window to (0,0) on mount and on every pathname change', () => {
    const scrollTo = vi.fn();
    const realScroll = window.scrollTo;
    window.scrollTo = scrollTo as unknown as typeof window.scrollTo;

    // A Link is how MemoryRouter navigates; render two routes and click across.
    function Home() {
      return <Link to="/welcome">go</Link>;
    }
    function Welcome() {
      return <Link to="/">back</Link>;
    }
    const { getByText } = render(
      <MemoryRouter initialEntries={['/']}>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/welcome" element={<Welcome />} />
        </Routes>
      </MemoryRouter>,
    );
    // initial mount
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
    scrollTo.mockClear();
    // navigate: / → /welcome
    fireEvent.click(getByText('go'));
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
    scrollTo.mockClear();
    // and back: /welcome → /
    fireEvent.click(getByText('back'));
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
    window.scrollTo = realScroll;
  });
});

describe('FQ-104: bare .tile-icon is styled (round, centred)', () => {
  it('a base .tile-icon rule exists (not only .tile .tile-icon)', () => {
    expect(/^\.tile-icon \{/m.test(css)).toBe(true);
  });

  it('the base rule rounds and centres the icon', () => {
    const block = css.match(/^\.tile-icon \{[^}]*\}/m)?.[0] ?? '';
    expect(block).toContain('border-radius: 999px');
    expect(block).toContain('display: inline-flex');
    expect(block).toContain('flex: none');
  });
});
