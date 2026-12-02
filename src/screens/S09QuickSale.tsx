// TASK-022 · S09 Quick sale, item mode (FEAT-009, REQ-016–018, 020, 027–029) · FUNC-014, 017.
// TASK-038 · daily total mode (FEAT-010, REQ-019, REQ-036) · FUNC-018: a tab with one
// amount for the day. MIXED_SALES_METHOD from the DB → err.mixedHasItems / mixedHasDaily.
// saleId generated once per form, reused on retry, regenerated after success (REQ-029).
// Quantity 1–999; discount ≤ qty × price; total shown live. No discount on a daily total.

import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listDesserts, type DessertRow } from '../api/desserts';
import { saveItemSale, saveDailyTotal } from '../api/sales';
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

type Mode = 'item' | 'daily';

export function S09QuickSale() {
  // REQ-043: a draft saved on session expiry is restored via lazy initialisers
  // (no effect, no cascading render — same pattern as S05, FQ-009).
  const DRAFT_KEY = 'sale-new';
  const draftFields = loadDraftFields(DRAFT_KEY);

  const [mode, setMode] = useState<Mode>(
    draftFields && draftFields.mode === 'daily' ? 'daily' : 'item',
  );
  const [dailySen, setDailySen] = useState<number | null>(
    draftFields && typeof draftFields.dailySen === 'number' ? draftFields.dailySen : null,
  );
  const [dailyValid, setDailyValid] = useState(true);
  const [dailySaleId, setDailySaleId] = useState<string>(
    (draftFields && typeof draftFields.dailyId === 'string' && draftFields.dailyId) || newId(),
  );
  const [desserts, setDesserts] = useState<DessertRow[] | null>(null);
  const [error, setError] = useState(false);
  const [selected, setSelected] = useState<DessertRow | null>(null);
  const [quantity, setQuantity] = useState<number>(
    (draftFields && typeof draftFields.quantity === 'number' && draftFields.quantity) || 1,
  );
  const [priceSen, setPriceSen] = useState<number | null>(
    draftFields && typeof draftFields.priceSen === 'number' ? draftFields.priceSen : null,
  );
  const [priceValid, setPriceValid] = useState(true);
  const [discountSen, setDiscountSen] = useState<number | null>(
    draftFields && typeof draftFields.discountSen === 'number' ? draftFields.discountSen : null,
  );
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [lastSavedSaleId, setLastSavedSaleId] = useState<string | null>(null);
  const [lastSavedKind, setLastSavedKind] = useState<'item' | 'daily_total' | null>(null);
  const [saleId, setSaleId] = useState<string>(
    (draftFields && typeof draftFields.id === 'string' && draftFields.id) || newId(),
  );
  const [nameDraft] = useState<string>(
    (draftFields && typeof draftFields.name === 'string' && draftFields.name) || '',
  );
  const navigate = useNavigate();
  const { ToastEl, showToast } = useToast();

  // Keep the draft current while the form is filled.
  useEffect(() => {
    if (mode === 'daily') {
      saveDraftFields(DRAFT_KEY, { mode, dailyId: dailySaleId, dailySen });
    } else if (selected) {
      saveDraftFields(DRAFT_KEY, {
        mode,
        id: saleId,
        name: selected.name,
        quantity,
        priceSen,
        discountSen,
      });
    }
  }, [mode, selected, saleId, quantity, priceSen, discountSen, dailySaleId, dailySen]);

  // Dessert list is external data: one fetch on mount, results land in state
  // from the async callback (not synchronously inside the effect body).
  useEffect(() => {
    let cancelled = false;
    listDesserts().then((r) => {
      if (cancelled) return;
      if (r.ok) {
        setDesserts(r.data);
        setError(false);
      } else {
        setError(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // REQ-043: re-select the drafted dessert by deriving it during render —
  // the draft matches at most one dessert in the loaded list.
  const draftedDessert =
    nameDraft && desserts && !selected ? desserts.find((d) => d.name === nameDraft) ?? null : null;
  const effectiveSelected = selected ?? draftedDessert;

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

  // FUNC-018: one amount for the day. The DB refuses mixing methods
  // (REQ-019/BR-16) with MIXED_SALES_METHOD; map it to the clear messages.
  async function saveDaily() {
    setFieldError(null);
    setSaveError(null);
    if (!dailyValid || dailySen === null) {
      setFieldError(t('err.money'));
      return;
    }

    setBusy(true);
    const r = await saveDailyTotal({ id: dailySaleId, saleDate: todayMYT(), totalSen: dailySen });
    setBusy(false);
    if (!r.ok) {
      if (r.error === 'MIXED_SALES_METHOD') {
        // She already recorded item sales today → err.mixedHasItems (UC-009 alt).
        setFieldError(t('err.mixedHasItems'));
        return;
      }
      setSaveError(t(r.error === 'AUTH_EXPIRED' ? 'msg.sessionExpired' : 'msg.notSaved'));
      if (r.error === 'AUTH_EXPIRED') navigate('/login', { state: { from: '/sell' } });
      return; // same id reused on retry (BR-26), so no second record
    }
    clearDraft(DRAFT_KEY);
    showToast(t('msg.saleSaved'));
    setLastSavedSaleId(r.data.id);
    setLastSavedKind(r.data.kind);
    setDailySen(null);
    setDailySaleId(newId());
  }

  async function save() {
    setFieldError(null);
    setSaveError(null);
    if (!effectiveSelected) {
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
      dessertId: effectiveSelected.id,
      itemName: effectiveSelected.name, // copy of the name at time of sale (REQ-018)
      unitPriceSen: priceSen,
      quantity,
      discountSen,
    });
    setBusy(false);
    if (!r.ok) {
      // Draft stays current; REQ-043 session-expiry path sends her to login.
      if (r.error === 'MIXED_SALES_METHOD') {
        // Today already has a daily total → err.mixedHasDaily (UC-009 alt / TEST-027).
        setFieldError(t('err.mixedHasDaily'));
        return;
      }
      setSaveError(t(r.error === 'AUTH_EXPIRED' ? 'msg.sessionExpired' : 'msg.notSaved'));
      if (r.error === 'AUTH_EXPIRED') navigate('/login', { state: { from: '/sell' } });
      return; // same id reused on retry (BR-26), so no second sale
    }
    clearDraft(DRAFT_KEY);
    showToast(t('msg.saleSaved'));
    // FEAT-017: after a saved sale, offer the resit (UC-008 alternative).
    setLastSavedSaleId(r.data.id);
    setLastSavedKind(r.data.kind);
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

      <div className="row">
        <button
          className={`chip ${mode === 'item' ? 'active' : ''}`}
          onClick={() => setMode('item')}
        >
          {t('tab.item')}
        </button>
        <button
          className={`chip ${mode === 'daily' ? 'active' : ''}`}
          onClick={() => setMode('daily')}
        >
          {t('label.dailyTotal')}
        </button>
      </div>

      {error && <ErrorState onRetry={() => window.location.reload()} />}
      {desserts === null && !error && mode === 'item' && <p className="hint">…</p>}

      {mode === 'daily' && (
        <>
          <MoneyInput
            label={t('field.dailyTotalAmount')}
            sen={dailySen}
            onChangeSen={(sen, valid) => {
              setDailySen(sen);
              setDailyValid(valid);
            }}
            error={fieldError === t('err.money') ? fieldError : null}
          />
          {fieldError === t('err.mixedHasItems') && <p className="error-text">{fieldError}</p>}
          {saveError && <p className="error-text">{saveError}</p>}
          <Button variant="primary" onClick={() => void saveDaily()} busy={busy}>
            {t('btn.save')}
          </Button>
        </>
      )}

      {mode === 'item' && desserts !== null && desserts.length === 0 && (
        <>
          <EmptyState message={t('msg.noDesserts')} />
          <Button variant="primary" onClick={() => navigate('/desserts')}>
            {t('btn.addDessert')}
          </Button>
        </>
      )}

      {mode === 'item' && desserts !== null && desserts.length > 0 && !effectiveSelected && (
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

      {mode === 'item' && effectiveSelected && (
        <>
          <div className="list-item">
            <div style={{ flex: 1, fontWeight: 700 }}>{effectiveSelected.name}</div>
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
          {fieldError === t('err.mixedHasDaily') && <p className="error-text">{fieldError}</p>}
          {saveError && <p className="error-text">{saveError}</p>}

          <Button variant="primary" onClick={() => void save()} busy={busy}>
            {t('btn.save')}
          </Button>
        </>
      )}

      {lastSavedSaleId && lastSavedKind === 'item' && (
        <Button onClick={() => navigate(`/sales/${lastSavedSaleId}/resit`)}>
          {t('btn.makeResit')}
        </Button>
      )}

      <Button variant="linklike" onClick={() => navigate('/')}>
        {t('btn.back')}
      </Button>
    </div>
  );
}
