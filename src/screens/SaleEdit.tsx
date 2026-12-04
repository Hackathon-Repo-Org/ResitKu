// TASK-023 · Edit or delete a sale (FEAT-019, REQ-021, 013) · FUNC-019, 020.
// Opened from S11. Version conflict → msg.changedElsewhere, reload, no silent overwrite.
// TASK-028/REQ-043: typed edits keep a draft keyed by the sale id, so a session
// expiry mid-edit restores them after re-login instead of reverting to DB values.
// FQ-016: the draft stores the sale version it was typed against and is only
// written after the user CHANGES a field. If the DB version moved on (edited
// elsewhere), the stale draft is dropped and msg.changedElsewhere is shown.

import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { deleteSale, getSale, updateSale } from '../api/sales';
import { loadDraftFields, saveDraftFields, clearDraft } from '../lib/draft';
import { t } from '../i18n';
import { Button } from '../components/Button';
import { MoneyInput } from '../components/MoneyInput';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useDiscardWarning } from '../components/useDiscardWarning';
import { useApp } from '../AppContext';
import { ErrorState } from '../components/states';
import { useToast } from '../components/useToast';
import type { SaleRow } from '../api/sales';

export function SaleEdit() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const draftKey = id ? `sale-edit-${id}` : null;
  const [sale, setSale] = useState<SaleRow | null>(null);
  const [error, setError] = useState(false);
  const [quantity, setQuantity] = useState(1);
  // FQ-066: tracks a non-whole / out-of-range quantity typed into the field.
  const [quantityInvalid, setQuantityInvalid] = useState(false);
  const [priceSen, setPriceSen] = useState<number | null>(null);
  const [priceValid, setPriceValid] = useState(true);
  const [discountSen, setDiscountSen] = useState<number | null>(null);
  // FQ-066: invalid discount text must block Save (it used to save as "no discount")
  const [discountValid, setDiscountValid] = useState(true);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // FQ-072(b): the delete runs while `deleting` is true — the button is disabled.
  const [deleting, setDeleting] = useState(false);
  // FQ-072(c): daily-total sales are editable too (REQ-021) — the total only.
  const [dailyTotalSen, setDailyTotalSen] = useState<number | null>(null);
  const [dailyTotalValid, setDailyTotalValid] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const { ToastEl, showToast } = useToast();

  // REQ-042: warn before discarding typed edits.
  const formDirty = Boolean(
    sale &&
      (quantity !== (sale.quantity ?? 1) ||
        priceSen !== sale.unit_price_sen ||
        discountSen !== sale.discount_sen),
  );
  const guardedBack = useDiscardWarning(formDirty, () => navigate('/records'));

  // FQ-043: the header back arrow uses the same discard guard.
  const { setHeaderGuard } = useApp();
  useEffect(() => {
    setHeaderGuard(() => guardedBack); // FQ-044: store, never invoke
    return () => setHeaderGuard(null);
  }, [guardedBack, setHeaderGuard]);

  // External data fetch: results land in state from the async callback
  // (no synchronous setState inside the effect body).
  useEffect(() => {
    let cancelled = false;
    if (!id) return;
    getSale(id).then((r) => {
      if (cancelled) return;
      if (r.ok) {
        setSale(r.data);
        // FQ-016: a draft only applies if it was typed against THIS DB version.
        // Otherwise it is stale (edited elsewhere) → drop it and warn.
        const df = draftKey ? loadDraftFields(draftKey) : null;
        const draftFresh =
          df !== null && typeof df.version === 'number' && df.version === r.data.version;
        if (df !== null && !draftFresh && draftKey) {
          clearDraft(draftKey);
          setSaveError(t('msg.changedElsewhere'));
        }
        setQuantity(
          draftFresh && typeof df.quantity === 'number' ? df.quantity : (r.data.quantity ?? 1),
        );
        setPriceSen(
          draftFresh && typeof df.priceSen === 'number' ? df.priceSen : r.data.unit_price_sen,
        );
        setDiscountSen(
          draftFresh && typeof df.discountSen === 'number' ? df.discountSen : r.data.discount_sen,
        );
        // FQ-077: seed the daily-total input here (async callback) instead of
        // inside an effect — same value, no set-state-in-effect warning.
        if (r.data.kind === 'daily_total') setDailyTotalSen(r.data.total_sen);
        setError(false);
      } else setError(true);
    });
    return () => {
      cancelled = true;
    };
  }, [id, draftKey]);

  const load = useCallback(() => {
    if (!id) return;
    setSale(null);
    setError(false);
    void getSale(id).then((r) => {
      if (r.ok) setSale(r.data);
      else setError(true);
    });
  }, [id]);

  // FQ-016/REQ-043: keep typed edits in a draft, but only once the user has
  // CHANGED a field (not merely opened the sale), and always with the version.

  useEffect(() => {
    if (!draftKey || !sale) return;
    const dbValues = {
      quantity: sale.quantity ?? 1,
      priceSen: sale.unit_price_sen,
      discountSen: sale.discount_sen,
    };
    const changed =
      quantity !== dbValues.quantity ||
      priceSen !== dbValues.priceSen ||
      discountSen !== dbValues.discountSen;

    if (changed) {
      saveDraftFields(draftKey, { version: sale.version, quantity, priceSen, discountSen });
    } else {
      clearDraft(draftKey); // values are back to the DB's: no draft needed
    }
  }, [draftKey, sale, quantity, priceSen, discountSen]);


  async function save() {
    if (!sale) return;
    // FQ-072(c): the daily-total edit path
    if (sale.kind === 'daily_total') {
      setFieldError(null);
      setSaveError(null);
      if (!dailyTotalValid || dailyTotalSen === null || dailyTotalSen < 0) {
        setFieldError(t('err.money'));
        return;
      }
      setBusy(true);
      const r = await updateSale(sale.id, sale.version, {
        total_sen: dailyTotalSen,
      });
      setBusy(false);
      if (!r.ok) {
        setSaveError(t(r.error === 'CONFLICT' ? 'msg.changedElsewhere' : 'msg.notSaved'));
        if (r.error === 'CONFLICT') {
          const fresh = await getSale(sale.id);
          if (fresh.ok) setSale(fresh.data);
        }
        return;
      }
      setSale(r.data);
      showToast(t('msg.saleSaved'));
      return;
    }
    if (priceSen === null) return;
    setFieldError(null);
    setSaveError(null);
    if (!priceValid || !discountValid) {
      setFieldError(t('err.money'));
      return;
    }
    if (quantityInvalid || quantity < 1 || quantity > 999) {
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
    if (draftKey) clearDraft(draftKey);
    showToast(t('msg.saleSaved'));
    setTimeout(() => navigate('/records', { replace: true }), 500);
  }

  async function doDelete() {
    if (!sale || deleting) return;
    setConfirming(false);
    setDeleting(true);
    const r = await deleteSale(sale.id);
    setDeleting(false);
    if (!r.ok) {
      setSaveError(t('msg.notDeleted'));
      return;
    }
    if (draftKey) clearDraft(draftKey);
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
              onChange={(e) => {
                // FQ-066: whole numbers only — "1.5" must not silently truncate;
                // an invalid or out-of-range value is refused (err.quantity).
                const raw = e.target.value;
                const n = Number(raw);
                if (raw !== '' && (!Number.isInteger(n) || n < 1 || n > 999)) {
                  setQuantityInvalid(true);
                  return;
                }
                setQuantityInvalid(false);
                setQuantity(n);
              }}
            />
            {(quantityInvalid || fieldError === t('err.quantity')) && (
              <p className="error-text">{t('err.quantity')}</p>
            )}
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
            onChangeSen={(sen, valid) => {
              setDiscountSen(sen);
              setDiscountValid(valid);
            }}
            error={!discountValid || fieldError === t('err.discountTooHigh') || fieldError === t('err.money') ? fieldError ?? t('err.money') : null}
          />
        </>
      )}

      {sale && sale.kind === 'daily_total' && (
        <>
          <p className="hint">{sale.sale_date}</p>
          <MoneyInput
            label={t('label.dailyTotal')}
            sen={dailyTotalSen}
            onChangeSen={(sen, valid) => {
              setDailyTotalSen(sen);
              setDailyTotalValid(valid);
            }}
            error={!dailyTotalValid ? t('err.money') : null}
          />
        </>
      )}

      {saveError && <p className="error-text">{saveError}</p>}

      {sale && (
        <div className="row">
          <Button variant="primary" onClick={() => void save()} busy={busy}>
            {t('btn.save')}
          </Button>
          <Button variant="danger" onClick={() => setConfirming(true)} busy={busy || deleting} disabled={deleting}>
            {t('btn.delete')}
          </Button>
        </div>
      )}

      {sale && sale.kind === 'item' && (
        <Button onClick={() => navigate(`/sales/${sale.id}/resit`)}>{t('btn.makeResit')}</Button>
      )}

      <Button variant="linklike" onClick={guardedBack}>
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
