// TASK-021 · S10 My desserts (FEAT-011, REQ-016, 018, 020) · FUNC-014, 015, 016.
// Name 1–60 unique per user; price ≥ 0. Edits/deletes never touch sales (DB copies).
// TASK-028/REQ-043: the add/edit form keeps a draft (fields in localStorage) so a
// session expiry mid-entry does not lose typed values.

import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { deleteDessert, listDesserts, saveDessert, type DessertRow } from '../api/desserts';
import { newId } from '../lib/ids';
import { loadDraftFields, saveDraftFields, clearDraft } from '../lib/draft';
import { formatMoney } from '../lib/money';
import { t } from '../i18n';
import { Button } from '../components/Button';
import { MoneyInput } from '../components/MoneyInput';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useDiscardWarning } from '../components/useDiscardWarning';
import { useApp } from '../AppContext';
import { ErrorState } from '../components/states';
import { Icon } from '../components/Icon';

export function S10Desserts() {
  const DRAFT_KEY = 'dessert-form';
  const draftFields = loadDraftFields(DRAFT_KEY);

  const [rows, setRows] = useState<DessertRow[] | null>(null);
  const [error, setError] = useState(false);
  const [editing, setEditing] = useState<DessertRow | null>(null);
  // FQ-072(e) rework: the id for a NEW dessert is created ONCE per form and
  // reused on every retry (like S09's saleId) — a late retry after a lost reply
  // upserts the same id instead of tripping the unique-name index.
  const [newDessertId, setNewDessertId] = useState<string>(() => newId());
  const [name, setName] = useState<string>(
    (draftFields && typeof draftFields.name === 'string' && draftFields.name) || '',
  );
  const [priceSen, setPriceSen] = useState<number | null>(
    draftFields && typeof draftFields.priceSen === 'number' ? draftFields.priceSen : null,
  );
  const [priceValid, setPriceValid] = useState(true);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState<DessertRow | null>(null);
  const navigate = useNavigate();

  // REQ-042: warn before discarding entered dessert details.
  const formDirty = Boolean(editing && (name.trim() || priceSen !== null));
  const guardedCancel = useDiscardWarning(formDirty, () => setEditing(null));

  // FQ-043: the header back arrow guards the editing form too.
  const { setHeaderGuard } = useApp();
  useEffect(() => {
    setHeaderGuard(() => guardedCancel); // FQ-044: store, never invoke
    return () => setHeaderGuard(null);
  }, [guardedCancel, setHeaderGuard]);

  // External data fetch: results land in state from the async callback
  // (no synchronous setState inside the effect body).
  useEffect(() => {
    let cancelled = false;
    listDesserts().then((r) => {
      if (cancelled) return;
      if (r.ok) {
        setRows(r.data);
        setError(false);
      } else setError(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const load = useCallback(() => {
    setRows(null);
    setError(false);
    void listDesserts().then((r) => {
      if (r.ok) setRows(r.data);
      else setError(true);
    });
  }, []);

  // Draft stays current while the add/edit form is open (REQ-043).
  useEffect(() => {
    if (!editing) {
      clearDraft(DRAFT_KEY);
      return;
    }
    saveDraftFields(DRAFT_KEY, { name, priceSen });
  }, [editing, name, priceSen]);

  function startEdit(d: DessertRow) {
    setEditing(d);
    setName(d.name);
    setPriceSen(d.price_sen);
    setFieldError(null);
    setSaveError(null);
  }

  function startAdd() {
    // FQ-072(e) rework 2: the "new" form uses a sentinel editing row with an
    // EMPTY id (truthy `editing`, falsy `editing.id`). A fresh client id is
    // created here and reused across retries of THIS form.
    setEditing({ id: '', name: '', price_sen: 0 } as unknown as DessertRow);
    setNewDessertId(newId());
    setName('');
    setPriceSen(null);
    setFieldError(null);
    setSaveError(null);
  }

  async function save() {
    setFieldError(null);
    setSaveError(null);
    if (!name.trim() || name.trim().length > 60) {
      setFieldError(name.trim() ? t('err.tooLong') : t('err.required'));
      return;
    }
    if (!priceValid || priceSen === null) {
      setFieldError(t('err.money'));
      return;
    }
    setBusy(true);
    const r = await saveDessert({
      // FQ-072(e) rework 2: clientId only when CREATING (editing.id is '' for a
      // new dessert — truthy editing would otherwise send no clientId and the
      // upsert would refuse with VALIDATION, shown as err.dessertExists).
      id: editing && editing.id ? editing.id : undefined,
      clientId: editing && editing.id ? undefined : newDessertId,
      name: name.trim(),
      priceSen,
    });
    setBusy(false);
    if (!r.ok) {
      setSaveError(
        t(
          r.error === 'VALIDATION'
            ? name.trim() && t('err.dessertExists')
              ? 'err.dessertExists'
              : 'msg.notSaved'
            : 'msg.notSaved',
        ),
      );
      return;
    }
    // FQ-072(e) rework 2: a fresh client id for the NEXT new-dessert form.
    setNewDessertId(newId());
    setEditing(null);
    clearDraft(DRAFT_KEY);
    void load();
  }

  async function doDelete() {
    if (!confirming) return;
    const target = confirming;
    setConfirming(null);
    const r = await deleteDessert(target.id);
    if (!r.ok) setSaveError(t('msg.notDeleted'));
    else void load();
  }

  return (
    <div className="stack">
      <h1 className="screen-title">{t('title.desserts')}</h1>

      {error && <ErrorState onRetry={() => void load()} />}
      {rows === null && !error && <p className="hint">…</p>}

      {rows !== null && !editing && (
        // Responsive: 2-col list on desktop (spec §3), single column on mobile.
        <>
          {rows.length === 0 && <p>{t('msg.noDesserts')}</p>}
          <div className="desserts-grid stack">
          {rows.map((d) => (
            <div key={d.id} className="list-item">
              <span className="initial-circle" style={{ background: '#1F7A5A' }}>
                {d.name.charAt(0).toUpperCase()}
              </span>
              <div className="item-body">
                <div className="item-title">{d.name}</div>
                <div className="item-sub money">{formatMoney(d.price_sen)}</div>
              </div>
              <Button onClick={() => startEdit(d)} aria-label={t('btn.edit')}>
                <Icon name="edit" size={18} />
              </Button>
              <Button variant="danger" onClick={() => setConfirming(d)} aria-label={t('btn.delete')}>
                <Icon name="trash" size={18} />
              </Button>
            </div>
          ))}
          </div>
          <Button variant="primary" onClick={startAdd}>
            {t('btn.add')}
          </Button>
        </>
      )}

      {editing && (
        <>
          <div>
            <label>{t('field.dessertName')}</label>
            <input
              placeholder={t('placeholder.dessertName')}
              value={name}
              maxLength={60}
              onChange={(e) => setName(e.target.value)}
            />
            {fieldError === t('err.required') && <p className="error-text">{fieldError}</p>}
            {fieldError === t('err.tooLong') && <p className="error-text">{fieldError}</p>}
          </div>
          <MoneyInput
            label={t('field.usualPrice')}
            sen={priceSen}
            onChangeSen={(sen, valid) => {
              setPriceSen(sen);
              setPriceValid(valid);
            }}
            error={fieldError === t('err.money') ? fieldError : null}
          />
          {saveError && <p className="error-text">{saveError}</p>}
          <div className="row">
            <Button variant="primary" onClick={() => void save()} busy={busy}>
              {t('btn.save')}
            </Button>
            <Button onClick={guardedCancel} disabled={busy}>
              {t('btn.cancel')}
            </Button>
          </div>
        </>
      )}

      <Button variant="linklike" onClick={() => navigate('/')}>
        {t('btn.back')}
      </Button>

      {confirming && (
        <ConfirmDialog
          message={t('msg.confirmDeleteDessert')}
          onConfirm={() => void doDelete()}
          onCancel={() => setConfirming(null)}
        />
      )}
    </div>
  );
}
