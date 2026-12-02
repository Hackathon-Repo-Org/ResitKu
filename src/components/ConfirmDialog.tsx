// TASK-013 · ConfirmDialog: used for delete confirmations (REQ-014, FEAT-008/011/019).

import type { ReactNode } from 'react';
import { t } from '../i18n';
import { Button } from './Button';

type Props = {
  message: ReactNode;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDialog({ message, confirmLabel, onConfirm, onCancel }: Props) {
  return (
    <div className="dialog-backdrop" onClick={onCancel}>
      <div className="dialog" role="alertdialog" onClick={(e) => e.stopPropagation()}>
        <p>{message}</p>
        <div className="row">
          <Button variant="danger" onClick={onConfirm}>
            {confirmLabel ?? t('btn.confirm')}
          </Button>
          <Button onClick={onCancel}>{t('btn.cancel')}</Button>
        </div>
      </div>
    </div>
  );
}
