// FEAT-038 · Install ResitKu as an app (home-screen icon).
// The browser fires `beforeinstallprompt` once, often before React mounts, so
// it is captured at module load (imported from main.tsx) and kept here.
// No service worker on purpose: the app needs the network for every save, and
// an offline cache could serve a stale build after a redeploy.

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

let deferred: InstallEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((fn) => fn());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // show our own button instead of the mini-infobar
    deferred = e as InstallEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    notify();
  });
}

export function canInstall(): boolean {
  return deferred !== null;
}

export function subscribeInstall(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Opens the browser's install dialog. True when the user accepted. */
export async function promptInstall(): Promise<boolean> {
  const e = deferred;
  if (!e) return false;
  deferred = null; // the event can be used once
  notify();
  await e.prompt();
  const choice = await e.userChoice;
  return choice.outcome === 'accepted';
}

/** Test hook: simulate the browser offering an install. */
export function __setInstallEventForTest(e: InstallEvent | null): void {
  deferred = e;
  notify();
}
