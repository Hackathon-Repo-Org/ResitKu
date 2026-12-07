// TASK-013 · ConfirmDialog: used for delete confirmations (REQ-014, FEAT-008/011/019).
//
// Look adapted from:
// From Uiverse.io by 0xnihilism - https://uiverse.io/0xnihilism/thin-crab-36
// MIT License, Copyright (c) 0xnihilism (0xNihilist )
// Classes renamed brutalist-card* → rk-warn*. The two links became real
// buttons: the white one cancels (blue on hover), the black one confirms
// (red on hover). Every use in the app is a delete or reset, so the header
// reads "Amaran" / "Warning".

import type { ReactNode } from 'react';
import { t } from '../i18n';

type Props = {
  message: ReactNode;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDialog({ message, confirmLabel, onConfirm, onCancel }: Props) {
  return (
    <div className="dialog-backdrop" onClick={onCancel}>
      <div
        className="rk-warn"
        role="alertdialog"
        aria-labelledby="rk-warn-title"
        aria-describedby="rk-warn-message"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="rk-warn__header">
          <div className="rk-warn__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
            </svg>
          </div>
          <div className="rk-warn__alert" id="rk-warn-title">
            {t('confirm.title')}
          </div>
        </div>
        <div className="rk-warn__message" id="rk-warn-message">
          {message}
        </div>
        <div className="rk-warn__actions">
          <button type="button" className="rk-warn__button rk-warn__button--mark" onClick={onCancel}>
            {t('btn.cancel')}
          </button>
          <button type="button" className="rk-warn__button rk-warn__button--read" onClick={onConfirm}>
            {confirmLabel ?? t('btn.confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}
