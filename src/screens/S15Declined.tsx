// TASK-015 · Declined screen (FEAT-002 alternative, ISS-021 provisional approved):
// msg.declined + "read the notice again" + "log out". No real records can be saved.

import { useNavigate } from 'react-router-dom';
import { signOut } from '../api/auth';
import { t } from '../i18n';
import { Button } from '../components/Button';

export function S15Declined() {
  const navigate = useNavigate();
  return (
    <div className="stack">
      <h1 className="screen-title">{t('title.privacy')}</h1>
      <p>{t('msg.declined')}</p>
      <Button onClick={() => navigate('/consent')}>{t('btn.readNoticeAgain')}</Button>
      <Button variant="linklike" onClick={() => void signOut()}>
        {t('btn.logout')}
      </Button>
    </div>
  );
}
