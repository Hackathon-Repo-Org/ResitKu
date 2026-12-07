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
import { EmptyState, ErrorState } from '../components/states';
import { useToast } from '../components/useToast';
import { useDiscardWarning } from '../components/useDiscardWarning';
import { useApp } from '../AppContext';
import { Icon } from '../components/Icon';
import { useIsDesktop } from '../components/useIsDesktop';

type Mode = 'item' | 'daily';

export function S09QuickSale() {
  // REQ-043: a draft saved on session expiry is restored via lazy initialisers
  // (no effect, no cascading render — same pattern as S05, FQ-009).
  const DRAFT_KEY = 'sale-new';
  // FQ-064 (S09 gets the S05 FQ-020 rule): a draft restores ONLY after the
  // session-expired path marked it reason='expiry'. An abandoned sale's draft
  // is cleared, never silently poured into the next sale (and its saleId is
  // not reused).
  const rawDraft = loadDraftFields(DRAFT_KEY);
  const draftFields = rawDraft && rawDraft.reason === 'expiry' ? rawDraft : null;
  if (rawDraft && rawDraft.reason !== 'expiry') {
    clearDraft(DRAFT_KEY);
  }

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
  // FQ-066: tracks a non-whole / out-of-range quantity typed into the field.
  const [quantityInvalid, setQuantityInvalid] = useState(false);
  const [priceSen, setPriceSen] = useState<number | null>(
    draftFields && typeof draftFields.priceSen === 'number' ? draftFields.priceSen : null,
  );
  const [priceValid, setPriceValid] = useState(true);
  // FQ-066: invalid discount text must block Save (it used to save as "no discount")
  const [discountValid, setDiscountValid] = useState(true);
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
  // FEAT-036: product search (name contains, case-insensitive).
  const isDesktop = useIsDesktop();
  const [query, setQuery] = useState('');
  const visibleDesserts = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!desserts) return [];
    return q ? desserts.filter((d) => d.name.toLowerCase().includes(q)) : desserts;
  }, [desserts, query]);

  // FQ-043: discard guard for the header back arrow (in-page back is a link).
  const formDirty = Boolean(effectiveSelected) || dailySen !== null;
  // FQ-064: confirming the discard must clear the draft too, so nothing is
  // restored later without notice.
  const guardedBack = useDiscardWarning(formDirty, () => {
    clearDraft(DRAFT_KEY);
    navigate('/');
  });
  const { setHeaderGuard } = useApp();
  useEffect(() => {
    setHeaderGuard(() => guardedBack); // FQ-044: store, never invoke
    return () => setHeaderGuard(null);
  }, [guardedBack, setHeaderGuard]);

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
      if (r.error === 'AUTH_EXPIRED') {
        // FQ-064: mark the draft as expiry-left so the next login restores it.
        const df = loadDraftFields(DRAFT_KEY);
        saveDraftFields(DRAFT_KEY, { ...df, reason: 'expiry' });
        navigate('/login', { state: { from: '/sell' } });
      }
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
    if (quantityInvalid || quantity < 1 || quantity > 999) {
      setFieldError(t('err.quantity'));
      return;
    }
    if (!priceValid || !discountValid || priceSen === null) {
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
      if (r.error === 'AUTH_EXPIRED') {
        // FQ-064: mark the draft as expiry-left so the next login restores it.
        const df = loadDraftFields(DRAFT_KEY);
        saveDraftFields(DRAFT_KEY, { ...df, reason: 'expiry' });
        navigate('/login', { state: { from: '/sell' } });
      }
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
          <div className="sticky-bar">
            <Button variant="primary" onClick={() => void saveDaily()} busy={busy}>
              {t('btn.save')}
            </Button>
          </div>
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

      {mode === 'item' && desserts !== null && desserts.length > 0 && (
        // FEAT-036: products on the side. Desktop: a searchable product panel stays
        // beside the selected item's form (POS-style). Mobile: the grid shows until
        // a product is picked, as before, now with a search box for long lists.
        <div className={isDesktop ? 'split-view sell-layout' : 'stack'}>
          {(isDesktop || !effectiveSelected) && (
            <aside
              className={isDesktop ? 'split-side product-panel stack' : 'stack'}
              aria-label={t('label.products')}
            >
              {isDesktop && <h2 className="panel-title">{t('label.products')}</h2>}
              {desserts.length > 3 && (
                <input
                  type="search"
                  className="product-search"
                  placeholder={t('field.searchProduct')}
                  aria-label={t('field.searchProduct')}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              )}
              {!isDesktop && (
                <p className="hint" style={{ textAlign: 'center', margin: 0 }}>
                  {t('hint.tapDessert')}
                </p>
              )}
              {visibleDesserts.length === 0 ? (
                <p className="hint" style={{ textAlign: 'center' }}>{t('msg.noMatch')}</p>
              ) : (
                <div className="dessert-grid">
                  {visibleDesserts.map((d) => (
                    <button
                      key={d.id}
                      className={`dessert-tile ${effectiveSelected?.id === d.id ? 'selected' : ''}`}
                      aria-pressed={effectiveSelected?.id === d.id}
                      onClick={() => pick(d)}
                    >
                      <span className="initial-circle" style={{ background: initialColor(d.name) }}>
                        {d.name.charAt(0).toUpperCase()}
                      </span>
                      <span style={{ fontWeight: 700 }}>{d.name}</span>
                      <span className="price">{formatMoney(d.price_sen)}</span>
                    </button>
                  ))}
                </div>
              )}
            </aside>
          )}

          {effectiveSelected ? (
            <div className={isDesktop ? 'split-main' : undefined}>
              <div className="sale-summary stack">
                <div className="list-item">
                  <div style={{ flex: 1, fontWeight: 700 }}>{effectiveSelected.name}</div>
                  <button className="chip" onClick={() => setSelected(null)}>
                    ✕
                  </button>
                </div>

                <div>
                  <label>{t('field.quantity')}</label>
                  <div className="stepper">
                    <Button onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="minus">−</Button>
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
                    <Button onClick={() => setQuantity((q) => Math.min(999, q + 1))} aria-label="plus">+</Button>
                  </div>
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
                  error={
                    !discountValid || fieldError === t('err.discountTooHigh') || fieldError === t('err.money')
                      ? fieldError ?? t('err.money')
                      : null
                  }
                />

                {fieldError && fieldError !== t('err.quantity') && fieldError !== t('err.money') && fieldError !== t('err.discountTooHigh') && (
                  <p className="error-text">{fieldError}</p>
                )}
                {fieldError === t('err.mixedHasDaily') && <p className="error-text">{fieldError}</p>}
                {saveError && <p className="error-text">{saveError}</p>}

                <div className="sticky-bar">
                  <div
                    className="money"
                    style={{ fontSize: '1.3rem', textAlign: 'center', marginBottom: 8 }}
                  >
                    {total !== null ? formatMoney(total) : ''}
                  </div>
                  <Button variant="primary" onClick={() => void save()} busy={busy}>
                    {t('btn.save')}
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            isDesktop && (
              <div className="split-main">
                <div className="panel-placeholder">
                  <Icon name="cart" size={32} />
                  <p style={{ margin: 0 }}>{t('hint.pickProduct')}</p>
                </div>
              </div>
            )
          )}
        </div>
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

// Fixed 6-colour palette for dessert initial circles, chosen by name (§8.7).
const PALETTE = ['#1F7A5A', '#E07A3F', '#B42318', '#6B5E52', '#2B6CB0', '#8B5CF6'];
function initialColor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length];
}
