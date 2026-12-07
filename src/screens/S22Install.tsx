// S22 Install app (/install): the install guide on its own page, reachable
// from the sidebar (desktop) and the Account page (phone). Always shown here;
// on Home the same card appears only once.
import { useNavigate } from 'react-router-dom';
import { t } from '../i18n';
import { Button } from '../components/Button';
import { InstallCard } from '../components/InstallCard';

export function S22Install() {
  const navigate = useNavigate();
  return (
    <div className="stack">
      <h1 className="screen-title">{t('title.install')}</h1>
      <InstallCard mode="page" />
      <Button variant="linklike" onClick={() => navigate('/')}>
        {t('btn.back')}
      </Button>
    </div>
  );
}
