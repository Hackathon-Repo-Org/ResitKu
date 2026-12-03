// TASK-032 · app-wide context + useApp hook, split from AppShell so each file
// exports one thing (fast-refresh). Types and defaults unchanged.

import { createContext, useContext } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { ConsentStatus } from './api/consent';

export type AppCtx = {
  session: Session | null;
  consent: ConsentStatus | 'unknown';
  consentError: boolean;
  demo: boolean;
  refreshConsent: () => Promise<void>;
  // FQ-043: the current screen's discard guard for the header back arrow.
  // Set by dirty forms (S05, S09, S10, SaleEdit); null when nothing to guard.
  headerGuard: (() => void) | null;
  setHeaderGuard: (fn: (() => void) | null) => void;
};

export const Ctx = createContext<AppCtx>({
  session: null,
  consent: 'unknown',
  consentError: false,
  demo: false,
  refreshConsent: async () => {},
  headerGuard: null,
  setHeaderGuard: () => {},
});

export const useApp = () => useContext(Ctx);
