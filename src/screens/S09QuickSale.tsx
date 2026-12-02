// TASK-022 · S09 Quick sale, item mode (FEAT-009, REQ-016–018, 020, 027–029) · FUNC-014, 017.
// saleId generated once per form, reused on retry, regenerated after success (REQ-029).
// No desserts → msg.noDesserts + add button (daily total is P3, not in v1).
// Quantity 1–999; discount ≤ qty × price; total shown live.

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listDesserts, type DessertRow } from '../api/desserts';
import { saveItemSale } from '../api/sales';
import { newId } from '../lib/ids';
import { formatMoney } from '../lib/money';
import { todayMYT } from '../lib/dates';
import { loadDraftFields, saveDraftFields, clearDraft } from '../lib/draft';
import { t } from '../i18n';
import { Button } from '../components/Button';
import { MoneyInput } from '../components/MoneyInput';
import { EmptyState } from '../components/states';
import { ErrorState } from '../components/states';
import { useToast } from '../components/Toast';

export function S09QuickSale() {
  const [desserts, setDesserts] = useState<DessertRow[] | null>(null);
  const [error, setError] = useState(false);
  const [selected, setSelected] = useState<DessertRow | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [priceSen, setPriceSen] = useState<number | null>(null);
  const [priceValid, setPriceValid] = useState(true);
  const [discountSen, setDiscountSen] = useState<number | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saleId, setSaleId] = useState(newId);
  const [nameDraft, setNameDraft] = useState('');
  const navigate = useNavigate();
  const { ToastEl, showToast } = useToast();

  const DRAFT_KEY = 'sale-new';

  // REQ-043: restore draft from an expired session (fields only; no photo in sales).
  useEffect(() => {
    const fields = loadDraftFields(DRAFT_KEY);
    if (fields) {
      if (typeof fields.id === 'string') setSaleId(fields.id);
      if (typeof fields.name === 'string') setNameDraft(fields.name);
      if (typeof fields.quantity === 'number') setQuantity(fields.quantity);
      if (typeof fields.priceSen === 'number') setPriceSen(fields.priceSen);
      if (typeof fields.discountSen === 'number') setDiscountSen(fields.discountSen);
    }
  }, []);

  // Keep the draft current while the form is filled.
  useEffect(() => {
    if (!selected) return;
    saveDraftFields(DRAFT_KEY, { id: saleId, name: selected.name, quantity, priceSen, discountSen });
  }, [selected, saleId, quantity, priceSen, discountSen]);

  const load = useCallback(async () => {
    setError(false);
    setDesserts(null);
    const r = await listDesserts();
    if (r.ok) setDesserts(r.data);
    else setError(true);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // REQ-043: re-select the drafted dessert once the list has loaded.
  useEffect(() => {
    if (desserts && nameDraft && !selected) {
      const match = desserts.find((d) => d.name === nameDraft);
      if (match) {
        setSelected(match);
        setNameDraft('');
      }
    }
  }, [desserts, nameDraft, selected]);

  const total = useMemo(() => {
    if (priceSen === null || quantity < 1) return null;
    return quantity * priceSen - (discountSen ?? 0);
  }, [priceSen, quantity, discountSen]);

  function pick(d: DessertRow) {
    setSelected(d);
    setQuantity(1);
    setPriceSen(d.price_sen);
    setDiscountSen(null);
    setFieldError(null);
    setSaveError(null);
  }

  async function save() {
    setFieldError(null);
    setSaveError(null);
    if (!selected) {
      setFieldError(t('err.required'));
      return;
    }
    if (quantity < 1 || quantity > 999) {
      setFieldError(t('err.quantity'));
      return;
    }
    if (!priceValid || priceSen === null) {
      setFieldError(t('err.money'));
      return;
    }
    const gross = quantity * priceSen;
    if ((discountSen ?? 0) > gross) {
      setFieldError(t('err.discountTooHigh'));
      return;
    }

    setBusy(true);
    const r = await saveItemSale({
      id: saleId,
      saleDate: todayMYT(),
      dessertId: selected.id,
      itemName: selected.name, // copy of the name at time of sale (REQ-018)
      unitPriceSen: priceSen,
      quantity,
      discountSen,
    });
    setBusy(false);
    if (!r.ok) {
      // Draft stays current; REQ-043 session-expiry path sends her to login.
      setSaveError(t(r.error === 'AUTH_EXPIRED' ? 'msg.sessionExpired' : 'msg.notSaved'));
      if (r.error === 'AUTH_EXPIRED') navigate('/login', { state: { from: '/sell' } });
      return; // same id reused on retry (BR-26), so no second sale
    }
    clearDraft(DRAFT_KEY);
    showToast(t('msg.saleSaved'));
    // Reset form and regenerate the id only after success (§19 note 3).
    setSelected(null);
    setQuantity(1);
    setPriceSen(null);
    setDiscountSen(null);
    setSaleId(newId());
  }

  return (
    <div className="stack">
      {ToastEl}
      <h1 className="screen-title">{t('title.sell')}</h1>

      {error && <ErrorState onRetry={() => void load()} />}
      {desserts === null && !error && <p className="hint">…</p>}

      {desserts !== null && desserts.length === 0 && (
        <>
          <EmptyState message={t('msg.noDesserts')} />
          <Button variant="primary" onClick={() => navigate('/desserts')}>
            {t('btn.addDessert')}
          </Button>
        </>
      )}

      {desserts !== null && desserts.length > 0 && !selected && (
        <div className="stack">
          <p className="hint" style={{ textAlign: 'center', margin: 0 }}>
            {t('hint.tapDessert')}
          </p>
          {desserts.map((d) => (
            <button key={d.id} className="list-item" onClick={() => pick(d)}>
              <div style={{ flex: 1, fontSize: '1.05rem' }}>{d.name}</div>
              <div style={{ fontWeight: 600 }}>{formatMoney(d.price_sen)}</div>
            </button>
          ))}
        </div>
      )}

      {selected && (
        <>
          <div className="list-item">
            <div style={{ flex: 1, fontWeight: 700 }}>{selected.name}</div>
            <button className="chip" onClick={() => setSelected(null)}>
              ✕
            </button>
          </div>

          <div>
            <label>{t('field.quantity')}</label>
            <div className="row">
              <Button onClick={() => setQuantity((q) => Math.max(1, q - 1))}>−</Button>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={999}
                value={quantity}
                onChange={(e) => setQuantity(Math.min(999, Math.max(0, Number(e.target.value) || 0)))}
                style={{ textAlign: 'center' }}
              />
              <Button onClick={() => setQuantity((q) => Math.min(999, q + 1))}>+</Button>
            </div>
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

          {total !== null && (
            <p style={{ textAlign: 'center', fontSize: '1.3rem', fontWeight: 700 }}>
              {formatMoney(total)}
            </p>
          )}

          {fieldError && fieldError !== t('err.quantity') && fieldError !== t('err.money') && fieldError !== t('err.discountTooHigh') && (
            <p className="error-text">{fieldError}</p>
          )}
          {saveError && <p className="error-text">{saveError}</p>}

          <Button variant="primary" onClick={() => void save()} busy={busy}>
            {t('btn.save')}
          </Button>
        </>
      )}

      <Button variant="linklike" onClick={() => navigate('/')}>
        {t('btn.back')}
      </Button>
    </div>
  );
}
