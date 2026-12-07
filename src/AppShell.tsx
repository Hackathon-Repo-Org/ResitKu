// TASK-013 · App shell: routes, auth guard, consent guard, demo banner (§8.3 routes).
// Unauthenticated visit to any app route → /login; no current consent → /consent.

import { useCallback, useEffect, useState } from 'react';
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { onAuthChange, getSession, consumeUserInitiatedSignOut } from './api/auth';
import { saveDraftFields, loadDraftFields, loadDraftPhoto, saveDraftPhoto } from './lib/draft';
import { getConsentStatus, type ConsentStatus } from './api/consent';
import { isDemoUser } from './api/demo';
import { t, useLang } from './i18n';
import { DemoBanner } from './components/states';
import { AppHeader } from './components/AppHeader';
import { ScrollToTop } from './components/ScrollToTop';
import { Sidebar } from './components/Sidebar';
import { useIsDesktop } from './components/useIsDesktop';
import { Button } from './components/Button';
import { Icon } from './components/Icon';
import { useApp, Ctx } from './AppContext';

// FQ-079: mark the open new-receipt / new-sale drafts as expiry-left so the
// login → restore flow (REQ-043) brings the fields (and the S05 photo) back.
// Runs synchronously in the auth callback, BEFORE the redirect to /login.
function markOpenDraftsAsExpiry(): void {
  for (const key of ['receipt-new', 'sale-new']) {
    const df = loadDraftFields(key);
    if (df && Object.keys(df).length > 0) {
      saveDraftFields(key, { ...df, reason: 'expiry' });
      if (key === 'receipt-new') {
        // the drafted photo lives in IndexedDB; copy it to the expiry draft's
        // photo slot (same key — loadDraftPhoto reads the same slot, so nothing
        // to copy when a photo is already there; keeping the call makes the
        // intent explicit and refreshes the slot if the API changes).
        void loadDraftPhoto(key).then((p) => {
          if (p) void saveDraftPhoto(key, p);
        });
      }
    }
  }
}

export function App() {
  // TASK-040: subscribing the ROOT component to language changes re-renders the
  // whole tree, so every screen's t() calls re-evaluate on a BM/EN switch.
  useLang();
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [consent, setConsent] = useState<ConsentStatus | 'unknown'>('unknown');
  const [consentError, setConsentError] = useState(false);
  const [demo, setDemo] = useState(false);
  const [headerGuard, setHeaderGuard] = useState<(() => void) | null>(null);

  useEffect(() => {
    getSession().then((s) => {
      setSession(s);
      setReady(true);
    });
    // FQ-075: only real identity changes re-run the consent effect. A mere
    // TOKEN_REFRESHED must not — a transient consent-check failure at refresh
    // time would replace an open form with the error card (REQ-042).
    return onAuthChange((event, s) => {
      // FQ-079: a SIGNED_OUT the user did NOT start (server session expired)
      // must preserve the open new-receipt / new-sale draft as an expiry draft
      // (S05 also keeps the photo) so login restores it (REQ-043, TASK-028).
      // An explicit signOut() still clears every draft (FQ-064) — the flag in
      // api/auth tells the two apart.
      if (event === 'SIGNED_OUT' && !s && !consumeUserInitiatedSignOut()) {
        markOpenDraftsAsExpiry();
      }
      if (event !== 'OTHER') setSession(s);
    });
  }, []);

  const refreshConsent = useCallback(async () => {
    setConsentError(false);
    const r = await getConsentStatus();
    if (r.ok) {
      setConsent(r.data);
      setConsentError(false);
    } else {
      // FQ-041: a failed consent check must surface as an error card with a
      // retry — never an endless "…", and never a wrong consent conclusion.
      // FQ-075: on a TEMPORARY failure (network/TIMEOUT), KEEP the last known
      // status so an already-agreed user's open form is not torn down; the
      // error card still shows via consentError. Only an unknown status flips
      // to 'unknown' (e.g. the very first check failed).
      setConsent((prev) => (prev === 'agreed' || prev === 'declined' ? prev : 'unknown'));
      setConsentError(true);
    }
    setDemo(await isDemoUser());
  }, []);

  useEffect(() => {
    // 'ready' gates the null-session branch: before the initial getSession()
    // resolves, session is null although the user may be logged in — treating
    // that as "no consent" bounced an agreed user back to the notice (TEST-004).
    // Both branches only launch async work: consent status comes from the DB
    // (external sync), and the signed-out reset is deferred to a timer.
    const timer = setTimeout(() => {
      if (session) {
        void refreshConsent();
      } else if (ready) {
        setConsent('none');
        setDemo(false);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [session, ready, refreshConsent]);

  if (!ready) return <div className="app-shell" />;

  return (
    <Ctx.Provider value={{ session, consent, consentError, demo, refreshConsent, headerGuard, setHeaderGuard }}>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          <Route path="/login" element={<LoginRoute />} />
          {/* FEAT-031: welcome/intro for logged-out visitors; logged-in never sees it */}
          <Route path="/welcome" element={<WelcomeRoute />} />
          {/* FQ-091/092 rework: /forgot, /reset-password and /signup must be
              reachable WITHOUT a session (FEAT-029/030) — they sat inside the
              Guarded group and a logged-out visitor was bounced to /login. */}
          <Route path="/forgot" element={<ForgotRoute />} />
          <Route path="/reset-password" element={<NewPasswordRoute />} />
          <Route path="/signup" element={<SignUpRoute />} />
          <Route element={<Guarded />}>
            <Route path="/consent" element={<ConsentRoute />} />
            <Route path="/" element={<HomeRoute />} />
            <Route path="/receipt/new" element={<PhotoRoute />} />
            <Route path="/receipt/new/ai" element={<AiRoute />} />
            <Route path="/receipt/new/details" element={<DetailsRoute />} />
            <Route path="/receipt/:id/edit" element={<ReceiptEditRoute />} />
            <Route path="/receipt/:id" element={<ReceiptViewRoute />} />
            <Route path="/receipts" element={<FindRoute />} />
            <Route path="/sell" element={<SellRoute />} />
            <Route path="/sales/:id" element={<SaleEditRoute />} />
            <Route path="/sales/:id/resit" element={<ResitRoute />} />
            <Route path="/desserts" element={<DessertsRoute />} />
            <Route path="/records" element={<RecordsRoute />} />
            <Route path="/privacy" element={<PrivacyRoute />} />
            <Route path="/account" element={<AccountRoute />} />
            {/* FEAT-032: user guide (guarded, normal shell) */}
            <Route path="/guide" element={<GuideRoute />} />
            <Route path="/install" element={<InstallRoute />} />
            <Route path="/declined" element={<DeclinedRoute />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </Ctx.Provider>
  );
}

// FQ-041: when the consent check fails (server unreachable at startup), show
// the standard error card with a retry instead of an endless "…".
function ConsentErrorCard() {
  const { consentError, refreshConsent } = useApp();
  if (!consentError) return null;
  return (
    <div className="app-shell">
      <div className="app-content">
        <div className="callout" role="alert">
          <span className="tile-icon" style={{ background: 'var(--danger-soft)', color: 'var(--danger)', width: 36, height: 36 }}>
            <Icon name="alert" size={18} />
          </span>
          <span style={{ flex: 1 }}>{t('msg.couldNotLoad')}</span>
          <Button onClick={() => void refreshConsent()}>{t('btn.retry')}</Button>
        </div>
      </div>
    </div>
  );
}

// FQ-079: after login, an expiry draft sends her straight back to its form
// (REQ-043) instead of dropping her on Home with her data parked in a draft.
function expiryDraftRoute(): string | null {
  if (loadDraftFields('receipt-new')?.reason === 'expiry') return '/receipt/new/details';
  if (loadDraftFields('sale-new')?.reason === 'expiry') return '/sell';
  return null;
}

// FEAT-031 / TASK-058: logged-out visitors land here from "/" and after logout.
// A logged-in user is redirected the same way as /login (never sees S20).
function WelcomeRoute() {
  const { session, consent } = useApp();
  if (session) {
    if (consent === 'unknown') return <ConsentErrorCard />;
    return <Navigate to={consent === 'agreed' ? '/' : '/consent'} replace />;
  }
  // FEAT-037: the landing page is full width, outside the app shell.
  return <S20Slot />;
}

function LoginRoute() {
  const { session, consent } = useApp();
  if (session) {
    if (consent === 'unknown') return <ConsentErrorCard />;
    if (consent === 'agreed') {
      const dest = expiryDraftRoute();
      if (dest) return <Navigate to={dest} replace />;
    }
    return <Navigate to={consent === 'agreed' ? '/' : '/consent'} replace />;
  }
  return <Shell title={t('title.login')} auth>{<S01Slot />}</Shell>;
}

function ConsentRoute() {
  const { session, consent } = useApp();
  if (!session) return <Navigate to="/login" replace />;
  // Already agreed for the current notice version: no reason to stay here
  // (e.g. navigated here before the consent check completed).
  if (consent === 'agreed') return <Navigate to="/" replace />;
  return <Shell title={t('notice.title')} back="/login" auth>{<S02Slot />}</Shell>;
}

function DeclinedRoute() {
  const { session } = useApp();
  if (!session) return <Navigate to="/login" replace />;
  return <Shell title={t('title.privacy')} back="/login" auth>{<DeclinedSlot />}</Shell>;
}

function Guarded() {
  const { session } = useApp();
  const location = useLocation();
  // FEAT-031: logged-out visitors land on the welcome screen, not login.
  if (!session) return <Navigate to="/welcome" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

// Consent gate: every route except /consent and /declined requires agreement.
// While the consent state is still loading ('unknown'), wait — never bounce a
// consenting user back to the notice on a slow reload (REQ-003, TEST-004).
function RequireConsent({ children }: { children: JSX.Element }) {
  const { consent } = useApp();
  if (consent === 'unknown') return <ConsentErrorCard />;
  if (consent !== 'agreed') return <Navigate to="/consent" replace />;
  return children;
}

export function HomeRoute() {
  // FQ-079: after login she lands here; an expiry draft sends her straight to
  // its form instead of parking her data on Home (REQ-043).
  const dest = expiryDraftRoute();
  if (dest) return <Navigate to={dest} replace />;
  return (
    <Shell title={t('title.login')} showAccount>
      <RequireConsent>{<S03Slot />}</RequireConsent>
    </Shell>
  );
}
// FEAT-029 / FQ-091: S17 forgot password (outside Guarded).
function ForgotRoute() {
  return <Shell title={t('title.forgotPassword')} back="/login" auth>{<ForgotSlot />}</Shell>;
}

// FEAT-029 / FQ-091: S18 new password (outside Guarded; recovery session).
function NewPasswordRoute() {
  return <Shell title={t('title.newPassword')} auth>{<NewPasswordSlot />}</Shell>;
}

// FEAT-030 / FQ-092: S19 sign up (outside Guarded; with a session it redirects
// exactly like LoginRoute — consent must still be agreed, REQ-003).
function SignUpRoute() {
  const { session, consent } = useApp();
  if (session) {
    if (consent === 'unknown') return <ConsentErrorCard />;
    return <Navigate to={consent === 'agreed' ? '/' : '/consent'} replace />;
  }
  return <Shell title={t('title.signUp')} back="/login" auth>{<SignUpSlot />}</Shell>;
}

// FEAT-023 / FQ-084: S16 Account.
export function AccountRoute() {
  return (
    <Shell title={t('title.account')} back="/">
      <RequireConsent>{<AccountSlot />}</RequireConsent>
    </Shell>
  );
}

// FEAT-032 / TASK-059: S21 guide, guarded, normal shell.
function GuideRoute() {
  return (
    <Shell title={t('title.guide')} back="/">
      <RequireConsent>{<S21Slot />}</RequireConsent>
    </Shell>
  );
}
// S22: install-app page, guarded, normal shell.
function InstallRoute() {
  return (
    <Shell title={t('title.install')} back="/">
      <RequireConsent>{<S22Slot />}</RequireConsent>
    </Shell>
  );
}
function PhotoRoute() {
  return (
    <Shell title={t('btn.snapReceipt')} back="/">
      <RequireConsent>{<S04Slot />}</RequireConsent>
    </Shell>
  );
}
function DetailsRoute() {
  return (
    <Shell title={t('title.receiptDetails')} back="/">
      <RequireConsent>{<S05Slot />}</RequireConsent>
    </Shell>
  );
}
function AiRoute() {
  return (
    <Shell title={t('title.receipt')} back="/">
      <RequireConsent>{<S14Slot />}</RequireConsent>
    </Shell>
  );
}
function ReceiptEditRoute() {
  return (
    <Shell title={t('title.receiptDetails')} back="/">
      <RequireConsent>{<S05EditSlot />}</RequireConsent>
    </Shell>
  );
}
function ReceiptViewRoute() {
  return (
    <Shell title={t('title.receipt')} back="/receipts">
      <RequireConsent>{<S08Slot />}</RequireConsent>
    </Shell>
  );
}
export function FindRoute() {
  return (
    <Shell title={t('title.find')} back="/">
      <RequireConsent>{<S07Slot />}</RequireConsent>
    </Shell>
  );
}
function SellRoute() {
  return (
    <Shell title={t('title.sell')} back="/">
      <RequireConsent>{<S09Slot />}</RequireConsent>
    </Shell>
  );
}
function SaleEditRoute() {
  return (
    <Shell title={t('title.sell')} back="/records">
      <RequireConsent>{<SaleEditSlot />}</RequireConsent>
    </Shell>
  );
}
function ResitRoute() {
  return (
    <Shell title={t('title.resit')} back="/records">
      <RequireConsent>{<ResitSlot />}</RequireConsent>
    </Shell>
  );
}
function DessertsRoute() {
  return (
    <Shell title={t('title.desserts')} back="/">
      <RequireConsent>{<S10Slot />}</RequireConsent>
    </Shell>
  );
}
function RecordsRoute() {
  return (
    <Shell title={t('title.records')} back="/">
      <RequireConsent>{<S11Slot />}</RequireConsent>
    </Shell>
  );
}
export function PrivacyRoute() {
  return (
    <Shell title={t('title.privacy')} back="/">{<S13Slot />}</Shell>
  );
}

// Shell: sticky AppHeader (brand on Home, back+title elsewhere — TASK-046 §8.7),
// demo banner under the header. Every screen keeps its way back to Home.
// Responsive (docs/ui-responsive-spec.md §3): on desktop (>=1024px) the guarded
// app screens sit beside a persistent left Sidebar; auth/onboarding screens
// (auth=true, incl. consent/declined) stay a centered card without the sidebar.
function Shell({ children, title, back, showAccount, auth = false }: { children: JSX.Element; title?: string; back?: string; showAccount?: boolean; auth?: boolean }) {
  const { demo, session, headerGuard } = useApp();
  const isDesktop = useIsDesktop();
  const showSidebar = !auth && isDesktop;
  const inner = (
    <div className={auth ? 'auth-shell' : showSidebar ? 'app-shell app-shell--with-sidebar' : 'app-shell'}>
      {session && (
        <AppHeader
          title={title ?? t('title.login')}
          back={back}
          onBack={headerGuard ?? undefined}
          showAccount={showAccount}
        />
      )}
      {demo && session && <DemoBanner />}
      <div className="app-content">{children}</div>
    </div>
  );
  if (!showSidebar) return inner;
  return (
    <div className="app-layout app-layout--with-sidebar">
      <Sidebar />
      <div className="main-content">{inner}</div>
    </div>
  );
}

// Screen slots are filled by the screens in TASK-014–028. These imports resolve
// to the real screen components; each screen file is one per screen ID (§8.3).
import { S01Login } from './screens/S01Login';
import { S20Welcome } from './screens/S20Welcome';
import { S21Guide } from './screens/S21Guide';
import { S22Install } from './screens/S22Install';
import { S02Consent } from './screens/S02Consent';
import { S03Home } from './screens/S03Home';
import { S04Photo } from './screens/S04Photo';
import { S14AiRead } from './screens/S14AiRead';
import { S05ReceiptDetails } from './screens/S05ReceiptDetails';
import { S07Find } from './screens/S07Find';
import { S08ReceiptView } from './screens/S08ReceiptView';
import { S09QuickSale } from './screens/S09QuickSale';
import { S10Desserts } from './screens/S10Desserts';
import { S11Records } from './screens/S11Records';
import { S13Privacy } from './screens/S13Privacy';
import { S15Declined } from './screens/S15Declined';
import { SaleEdit } from './screens/SaleEdit';
import { S12ResitPreview } from './screens/S12ResitPreview';
import { S16Account } from './screens/S16Account';
import { S17ForgotPassword } from './screens/S17ForgotPassword';
import { S18NewPassword } from './screens/S18NewPassword';
import { S19SignUp } from './screens/S19SignUp';

const S01Slot = () => <S01Login />;
const S20Slot = () => <S20Welcome />;
const S21Slot = () => <S21Guide />;
const S22Slot = () => <S22Install />;
const S02Slot = () => <S02Consent />;
const S03Slot = () => <S03Home />;
const S04Slot = () => <S04Photo />;
const S05Slot = () => <S05ReceiptDetails />;
const S14Slot = () => <S14AiRead />;
const S05EditSlot = () => <S05ReceiptDetails edit />;
const S08Slot = () => <S08ReceiptView />;
const S07Slot = () => <S07Find />;
const S09Slot = () => <S09QuickSale />;
const S10Slot = () => <S10Desserts />;
const S11Slot = () => <S11Records />;
const S13Slot = () => <S13Privacy />;
const DeclinedSlot = () => <S15Declined />;
const SaleEditSlot = () => <SaleEdit />;
const ResitSlot = () => <S12ResitPreview />;
const AccountSlot = () => <S16Account />;
const ForgotSlot = () => <S17ForgotPassword />;
const NewPasswordSlot = () => <S18NewPassword />;
const SignUpSlot = () => <S19SignUp />;
