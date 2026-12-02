// TASK-046 · DemoBanner (warning strip with info icon), ErrorState (card with
// alert icon + retry), EmptyState re-exported from Card.tsx (§8.7).
// Visual only — all text via t() by the caller.

import type { ReactNode } from 'react';
import { t } from '../i18n';
import { Button } from './Button';
import { Icon } from './Icon';
import { EmptyState as EmptyStateBase } from './Card';

export function DemoBanner() {
  return (
    <div className="banner" role="status">
      <Icon name="info" size={18} />
      {t('banner.demo')}
    </div>
  );
}

export function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="callout" role="alert">
      <Icon name="alert" size={20} />
      <span style={{ flex: 1 }}>{t('msg.couldNotLoad')}</span>
      <Button onClick={onRetry}>{t('btn.retry')}</Button>
    </div>
  );
}

export function EmptyState({ message, icon, action }: { message: string; icon?: Parameters<typeof EmptyStateBase>[0]['icon']; action?: ReactNode }) {
  return <EmptyStateBase message={message} icon={icon} action={action} />;
}
