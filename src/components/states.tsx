// TASK-013 · DemoBanner, ErrorState (with retry), EmptyState (FEAT-015, REQ-026, REQ-052).

import { t } from '../i18n';
import { Button } from './Button';

export function DemoBanner() {
  return <div className="banner">{t('banner.demo')}</div>;
}

export function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="stack" role="alert">
      <p className="error-text">{t('msg.couldNotLoad')}</p>
      <Button onClick={onRetry}>{t('btn.retry')}</Button>
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return <p className="empty-state">{message}</p>;
}
