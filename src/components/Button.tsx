// TASK-013 · shared Button. REQ-028: disabled with the busy label while an action runs.
// FQ-021: remaining props (aria-label, id, data-*, form …) spread onto <button>
// so icon-only buttons keep an accessible name. All text via t() (§19 note 5).

import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { t } from '../i18n';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'default' | 'danger' | 'linklike' | 'hero' | 'outline' | 'danger-solid';
  busy?: boolean;
  children: ReactNode;
};

export function Button({
  variant = 'default',
  busy = false,
  className,
  children,
  disabled,
  ...rest
}: Props) {
  const cls = variant === 'primary' ? 'primary' : variant;
  return (
    <button
      className={[cls, className].filter(Boolean).join(' ')}
      disabled={disabled || busy}
      {...rest}
    >
      {busy ? t('msg.saving') : children}
    </button>
  );
}
