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
};

export const Ctx = createContext<AppCtx>({
  session: null,
  consent: 'unknown',
  consentError: false,
  demo: false,
  refreshConsent: async () => {},
});

export const useApp = () => useContext(Ctx);
