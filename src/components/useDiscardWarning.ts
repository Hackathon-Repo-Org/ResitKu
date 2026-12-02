// TASK-013 · useDiscardWarning (REQ-042): a form with entered data warns before
// being discarded — both in-app back navigation and closing the tab (beforeunload).

import { useEffect } from 'react';
import { t } from '../i18n';

export function useDiscardWarning(dirty: boolean, onBack?: () => void) {
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = t('msg.discardConfirm');
      return e.returnValue;
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  return function guardedBack() {
    if (!dirty || window.confirm(t('msg.discardConfirm'))) {
      onBack?.();
    }
  };
}
