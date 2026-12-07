// FEAT-038: "Install app" card on Home; shown only when the browser offers it.
import { useSyncExternalStore } from 'react';
import { canInstall, promptInstall, subscribeInstall } from '../lib/installPrompt';
import { t } from '../i18n';
import { Button } from './Button';
import { Icon } from './Icon';

export function InstallCard() {
  const available = useSyncExternalStore(subscribeInstall, canInstall, () => false);
  if (!available) return null;
  return (
    <div className="install-card" data-testid="install-card">
      <img src="/icon-192.png" alt="" width={44} height={44} />
      <p>{t('hint.installApp')}</p>
      <Button variant="primary" onClick={() => void promptInstall()}>
        <Icon name="plus" size={18} />
        {t('btn.installApp')}
      </Button>
    </div>
  );
}
