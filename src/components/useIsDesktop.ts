// ui-responsive-spec §3: desktop (>=1024px) gets a persistent left sidebar.
// SSR-safe (window guard), listen + change both subscribed (resize edge cases).

import { useEffect, useState } from 'react';

export function useIsDesktop(): boolean {
  const query = '(min-width: 1024px)';
  const get = () =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(query).matches
      : false;
  const [isDesktop, setIsDesktop] = useState<boolean>(get);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia(query);
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  return isDesktop;
}
