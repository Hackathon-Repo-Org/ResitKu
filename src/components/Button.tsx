// TASK-013 · shared Button. REQ-028: disabled with the busy label while an action runs.
// All text via t() — no hard-coded strings in components (§19 note 5).

import type { ReactNode } from 'react';
import { t } from '../i18n';

type Props = {
  onClick?: () => void;
  type?: 'button' | 'submit';
  variant?: 'primary' | 'default' | 'danger' | 'linklike' | 'hero' | 'outline' | 'danger-solid';
  busy?: boolean;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
};

export function Button({
  onClick,
  type = 'button',
  variant = 'default',
  busy = false,
  disabled = false,
  className,
  children,
}: Props) {
  const cls = variant === 'primary' ? 'primary' : variant;
  return (
    <button
      type={type}
      className={[cls, className].filter(Boolean).join(' ')}
      onClick={onClick}
      disabled={disabled || busy}
    >
      {busy ? t('msg.saving') : children}
    </button>
  );
}
