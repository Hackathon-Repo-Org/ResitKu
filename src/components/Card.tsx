// TASK-046 · shared visual primitives (§8.7): Card, Tile, StatCard, Tag, EmptyState.
// Visual only — no behaviour, no text (labels come from t() by the caller).

import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Icon, type IconName } from './Icon';

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="card">
      {title && <h2 className="card-title">{title}</h2>}
      {children}
    </div>
  );
}

export function Tile({
  to,
  icon,
  label,
}: {
  to: string;
  icon: IconName;
  label: string;
}) {
  return (
    <Link to={to} className="tile">
      <span className="tile-icon">
        <Icon name={icon} />
      </span>
      <span className="tile-label">{label}</span>
    </Link>
  );
}

export function StatCard({
  label,
  value,
  variant,
  full,
}: {
  label: string;
  value: string;
  variant?: 'neutral' | 'positive' | 'cost';
  full?: boolean;
}) {
  return (
    <div
      className={`stat-card ${variant ?? 'neutral'} ${full ? 'full' : ''}`}
      style={full ? { gridColumn: '1 / -1' } : undefined}
    >
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
    </div>
  );
}

export function Tag({ children, demo }: { children: ReactNode; demo?: boolean }) {
  return <span className={`tag ${demo ? 'demo' : ''}`}>{children}</span>;
}

export function EmptyState({
  icon,
  message,
  action,
}: {
  icon?: IconName;
  message: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Icon name={icon ?? 'search'} size={28} />
      </span>
      <p style={{ margin: 0 }}>{message}</p>
      {action}
    </div>
  );
}
