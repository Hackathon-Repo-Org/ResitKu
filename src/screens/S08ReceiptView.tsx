// TASK-020 · S08 Receipt view, edit, delete (FEAT-008, REQ-013, 014, 035) · FUNC-011, 013.
// "Dipadam" only when record AND photo are both gone (REQ-027). Version conflicts on edit
// are surfaced in S05 edit mode (msg.changedElsewhere).

import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { deleteReceipt, getReceipt } from '../api/receipts';
import { formatDate } from '../lib/dates';
import { formatMoney } from '../lib/money';
import { t } from '../i18n';
import { Button } from '../components/Button';
import { PhotoZoom } from '../components/PhotoZoom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ErrorState } from '../components/states';
import { useToast } from '../components/useToast';
import { Card } from '../components/Card';
import type { ReceiptRow } from '../api/receipts';

export function S08ReceiptView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [receipt, setReceipt] = useState<(ReceiptRow & { photoUrl: string | null }) | null>(null);
  const [error, setError] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { showToast, ToastEl } = useToast();

  // External data fetch: results land in state from the async callback
  // (no synchronous setState inside the effect body).
  useEffect(() => {
    let cancelled = false;
    if (!id) return;
    getReceipt(id).then((r) => {
      if (cancelled) return;
      if (r.ok) {
        setReceipt(r.data);
        setError(false);
      } else setError(true);
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const load = useCallback(() => {
    if (!id) return;
    setReceipt(null);
    setError(false);
    void getReceipt(id).then((r) => {
      if (r.ok) setReceipt(r.data);
      else setError(true);
    });
  }, [id]);

  async function doDelete() {
    if (!id) return;
    setConfirming(false);
    setDeleting(true);
    setDeleteFailed(false);
    const r = await deleteReceipt(id);
    setDeleting(false);
    if (r.ok) {
      // FUNC-013 already confirmed row AND photo removal before returning.
      showToast(t('msg.deleted'));
      setTimeout(() => navigate('/receipts', { replace: true }), 500);
    } else {
      setDeleteFailed(true); // "Belum dipadam. Cuba lagi." (REQ-014)
    }
  }

  if (error) {
    return (
      <div className="stack">
        <h1 className="screen-title">{t('title.receipt')}</h1>
        <ErrorState onRetry={() => void load()} />
      </div>
    );
  }

  return (
    <div className="stack">
      {ToastEl}
      <h1 className="screen-title">{t('title.receipt')}</h1>

      {!receipt && <p className="hint">…</p>}

      {receipt && (
        <>
          {receipt.photoUrl && (
            <div className="photo-frame">
              <PhotoZoom src={receipt.photoUrl} alt={t('title.receipt')} />
            </div>
          )}

          <Card>
          <div className="list-item" style={{ boxShadow: 'none', border: 'none', padding: 0, background: 'transparent' }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700 }}>{receipt.supplier_name ?? t('label.noSupplier')}</div>
              <div className="hint">{formatDate(receipt.receipt_date)}</div>
            </div>
            <div className="money" style={{ fontSize: '1.2rem' }}>
              {receipt.total_sen === null ? t('label.noTotal') : formatMoney(receipt.total_sen)}
            </div>
          </div>
          {receipt.category && (
            <p className="hint">
              {t('field.category')}: {t(`cat.${receipt.category}`)}
            </p>
          )}
          {receipt.tax_sen !== null && (
            <p className="hint">
              {t('field.tax')}: {formatMoney(receipt.tax_sen)}
            </p>
          )}
          </Card>

          {deleteFailed && <p className="error-text">{t('msg.notDeleted')}</p>}

          <div className="row">
            <Button onClick={() => navigate(`/receipt/${receipt.id}/edit`)} disabled={deleting}>
              {t('btn.edit')}
            </Button>
            <Button variant="danger" onClick={() => setConfirming(true)} busy={deleting}>
              {t('btn.delete')}
            </Button>
          </div>
        </>
      )}

      <Button variant="linklike" onClick={() => navigate(-1)}>
        {t('btn.back')}
      </Button>

      {confirming && (
        <ConfirmDialog
          message={t('msg.confirmDeleteReceipt')}
          onConfirm={() => void doDelete()}
          onCancel={() => setConfirming(false)}
        />
      )}
    </div>
  );
}
