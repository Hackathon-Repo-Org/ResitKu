// TASK-023 · Edit or delete a sale (FEAT-019, REQ-021, 013) · FUNC-019, 020.
// Opened from S11. Version conflict → msg.changedElsewhere, reload, no silent overwrite.

import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { deleteSale, getSale, updateSale } from '../api/sales';
import { formatMoney } from '../lib/money';
import { t } from '../i18n';
import { Button } from '../components/Button';
import { MoneyInput } from '../components/MoneyInput';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ErrorState } from '../components/states';
import { useToast } from '../components/Toast';
import type { SaleRow } from '../api/sales';

export function SaleEdit() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [sale, setSale] = useState<SaleRow | null>(null);
  const [error, setError] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [priceSen, setPriceSen] = useState<number | null>(null);
  const [priceValid, setPriceValid] = useState(true);
  const [discountSen, setDiscountSen] = useState<number | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const { ToastEl, showToast } = useToast();

  const load = useCallback(async () => {
    if (!id) return;
    setError(false);
    setSale(null);
    const r = await getSale(id);
    if (r.ok) {
      setSale(r.data);
      setQuantity(r.data.quantity ?? 1);
      setPriceSen(r.data.unit_price_sen);
      setDiscountSen(r.data.discount_sen);
    } else setError(true);
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function save() {
    if (!sale || priceSen === null) return;
    setFieldError(null);
    setSaveError(null);
    if (!priceValid) {
      setFieldError(t('err.money'));
      return;
    }
    if (quantity < 1 || quantity > 999) {
      setFieldError(t('err.quantity'));
      return;
    }
    const gross = quantity * priceSen;
    if ((discountSen ?? 0) > gross) {
      setFieldError(t('err.discountTooHigh'));
      return;
    }
    setBusy(true);
    const r = await updateSale(sale.id, sale.version, {
      quantity,
      unit_price_sen: priceSen,
      discount_sen: discountSen,
      total_sen: gross - (discountSen ?? 0),
    });
    setBusy(false);
    if (!r.ok) {
      setSaveError(t(r.error === 'CONFLICT' ? 'msg.changedElsewhere' : 'msg.notSaved'));
      if (r.error === 'CONFLICT') void load(); // reload latest, no silent overwrite
      return;
    }
    showToast(t('msg.saleSaved'));
    setTimeout(() => navigate('/records', { replace: true }), 500);
  }

  async function doDelete() {
    if (!sale) return;
    setConfirming(false);
    const r = await deleteSale(sale.id);
    if (!r.ok) {
      setSaveError(t('msg.notDeleted'));
      return;
    }
    showToast(t('msg.deleted'));
    setTimeout(() => navigate('/records', { replace: true }), 500);
  }

  if (error) {
    return (
      <div className="stack">
        <ErrorState onRetry={() => void load()} />
      </div>
    );
  }

  return (
    <div className="stack">
      {ToastEl}
      <h1 className="screen-title">{sale?.item_name ?? t('label.dailyTotal')}</h1>

      {!sale && <p className="hint">…</p>}

      {sale && sale.kind === 'item' && (
        <>
          <div className="list-item">
            <div style={{ flex: 1 }}>{sale.item_name}</div>
          </div>
          <div>
            <label>{t('field.quantity')}</label>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={999}
              value={quantity}
              onChange={(e) => setQuantity(Math.min(999, Math.max(0, Number(e.target.value) || 0)))}
            />
            {fieldError === t('err.quantity') && <p className="error-text">{fieldError}</p>}
          </div>
          <MoneyInput
            label={t('field.price')}
            sen={priceSen}
            onChangeSen={(sen, valid) => {
              setPriceSen(sen);
              setPriceValid(valid);
            }}
            error={fieldError === t('err.money') ? fieldError : null}
          />
          <MoneyInput
            label={t('field.discount')}
            sen={discountSen}
            onChangeSen={(sen) => setDiscountSen(sen)}
            error={fieldError === t('err.discountTooHigh') ? fieldError : null}
          />
        </>
      )}

      {sale && sale.kind === 'daily_total' && (
        <p className="hint">{formatMoney(sale.total_sen)} · {sale.sale_date}</p>
      )}

      {saveError && <p className="error-text">{saveError}</p>}

      {sale && (
        <div className="row">
          {sale.kind === 'item' && (
            <Button variant="primary" onClick={() => void save()} busy={busy}>
              {t('btn.save')}
            </Button>
          )}
          <Button variant="danger" onClick={() => setConfirming(true)} busy={busy}>
            {t('btn.delete')}
          </Button>
        </div>
      )}

      {sale && (
        <Button onClick={() => navigate(`/sales/${sale.id}/resit`)}>{t('btn.makeResit')}</Button>
      )}

      <Button variant="linklike" onClick={() => navigate('/records')}>
        {t('btn.back')}
      </Button>

      {confirming && (
        <ConfirmDialog
          message={t('msg.confirmDeleteSale')}
          onConfirm={() => void doDelete()}
          onCancel={() => setConfirming(false)}
        />
      )}
    </div>
  );
}
