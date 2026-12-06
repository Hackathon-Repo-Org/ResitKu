// TASK-046 · AppHeader: green sticky bar (§8.7). App name on Home; back arrow +
// screen title elsewhere. The screen title text comes from t() by the caller.
// Responsive (user request, 2026-12-05): on mobile (<1024px, where the desktop
// sidebar is hidden) a compact BM/EN pill sits in the header's right side.

import { useNavigate } from 'react-router-dom';
import { Icon } from './Icon';
import { LangSwitch } from './LangSwitch';
import { useIsDesktop } from './useIsDesktop';
import { t } from '../i18n';

// FQ-043: `onBack` (from useDiscardWarning) lets a filled form ask
// "Buang butiran yang diisi?" before the header arrow navigates.
export function AppHeader({
  title,
  back,
  onBack,
  showAccount,
}: {
  title: string;
  back?: string;
  onBack?: () => void;
  // FEAT-023 / FQ-084: the round account button, Home header only.
  showAccount?: boolean;
}) {
  const navigate = useNavigate();
  const isDesktop = useIsDesktop();

  // One language toggle rule: desktop → sidebar footer; mobile → header.
  const headerLang = isDesktop ? null : <HeaderLangSwitch />;

  if (back) {
    const handleBack = onBack
      ? () => onBack()
      : () => navigate(back);
    return (
      <header className="app-header">
        <button type="button" className="header-back" aria-label="Home" onClick={handleBack}>
          <Icon name="back" size={22} />
        </button>
        <span className="header-title">{title}</span>
        {headerLang}
      </header>
    );
  }
  return (
    <header className="app-header">
      <span className="header-brand">
        <Icon name="receipt" size={24} />
        {title}
      </span>
      {headerLang}
      {showAccount && <AccountButton />}
      {showAccount && <GuideButton />}
    </header>
  );
}

// Compact on-green variant of the language pill for the mobile header.
// The default LangSwitch markup is reused; CSS recolors it via .lang-switch--on-primary.
function HeaderLangSwitch() {
  return (
    <div className="header-lang">
      <LangSwitch />
    </div>
  );
}

// FQ-084: round user-icon button, right side of the green Home header,
// aria-label btn.account, ≥ 44px target, white on the green header → /account.
// FEAT-032 / TASK-059: guide entry in the Home header (mobile + desktop).
function GuideButton() {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      className="header-back"
      aria-label={t('title.guide')}
      onClick={() => navigate('/guide')}
      style={{
        width: 44,
        height: 44,
        borderRadius: '50%',
        color: '#fff',
        flexShrink: 0,
        padding: 0,
        justifyContent: 'center',
      }}
    >
      <Icon name="info" size={20} />
    </button>
  );
}

function AccountButton() {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      className="header-back"
      aria-label={t('btn.account')}
      onClick={() => navigate('/account')}
      // FQ-084 rework: marginLeft auto pushes the button to the top-right of
      // the green header (the header is a plain flex row, no space-between).
      // FQ-084 rework 2: padding 0 — the global button padding squashed the
      // 44px round icon to 12x22; centered content keeps the icon round.
      style={{
        width: 44,
        height: 44,
        borderRadius: '50%',
        color: '#fff',
        flexShrink: 0,
        marginLeft: 'auto',
        padding: 0,
        justifyContent: 'center',
      }}
    >
      <Icon name="user" size={22} />
    </button>
  );
}
