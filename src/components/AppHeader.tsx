// TASK-046 · AppHeader: green sticky bar (§8.7). App name on Home; back arrow +
// screen title elsewhere. The screen title text comes from t() by the caller.

import { Link } from 'react-router-dom';
import { Icon } from './Icon';

export function AppHeader({ title, back }: { title: string; back?: string }) {
  if (back) {
    return (
      <header className="app-header">
        <Link to={back} className="header-back" aria-label="Home">
          <Icon name="back" size={22} />
        </Link>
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
