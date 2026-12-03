// TASK-046 · AppHeader: green sticky bar (§8.7). App name on Home; back arrow +
// screen title elsewhere. The screen title text comes from t() by the caller.

import { useNavigate } from 'react-router-dom';
import { Icon } from './Icon';

// FQ-043: `onBack` (from useDiscardWarning) lets a filled form ask
// "Buang butiran yang diisi?" before the header arrow navigates.
export function AppHeader({
  title,
  back,
  onBack,
}: {
  title: string;
  back?: string;
  onBack?: () => void;
}) {
  const navigate = useNavigate();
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
      </header>
    );
  }
  return (
    <header className="app-header">
      <span className="header-brand">
        <Icon name="receipt" size={24} />
        {title}
      </span>
    </header>
  );
}
