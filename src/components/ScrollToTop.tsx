// FQ-103: SPA route changes kept the previous scroll position (browser scroll
// restoration), so Home opened ~93px down with the demo banner under the
// sticky header. Scroll to the top on every pathname change.
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}
