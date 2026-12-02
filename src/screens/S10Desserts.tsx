// TASK-021 · S10 My desserts (FEAT-011, REQ-016, 018, 020) · FUNC-014, 015, 016.
// Name 1–60 unique per user; price ≥ 0. Edits/deletes never touch sales (DB copies).

import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { deleteDessert, listDesserts, saveDessert, type DessertRow } from '../api/desserts';
import { formatMoney } from '../lib/money';
import { t } from '../i18n';
import { Button } from '../components/Button';
import { MoneyInput } from '../components/MoneyInput';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ErrorState } from '../components/states';

export function S10Desserts() {
  const [rows, setRows] = useState<DessertRow[] | null>(null);
  const [error, setError] = useState(false);
  const [editing, setEditing] = useState<DessertRow | null>(null);
  const [name, setName] = useState('');
  const [priceSen, setPriceSen] = useState<number | null>(null);
  const [priceValid, setPriceValid] = useState(true);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState<DessertRow | null>(null);
  const navigate = useNavigate();

  const load = useCallback(async () => {
    setError(false);
    setRows(null);
    const r = await listDesserts();
    if (r.ok) setRows(r.data);
    else setError(true);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function startEdit(d: DessertRow) {
    setEditing(d);
    setName(d.name);
    setPriceSen(d.price_sen);
    setFieldError(null);
    setSaveError(null);
  }

  function startAdd() {
    setEditing({ id: '', name: '', price_sen: 0 } as unknown as DessertRow);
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
      id: editing && editing.id ? editing.id : undefined,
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
    setEditing(null);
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
        <>
          {rows.length === 0 && <p>{t('msg.noDesserts')}</p>}
          {rows.map((d) => (
            <div key={d.id} className="list-item">
              <div style={{ flex: 1 }}>
                <div>{d.name}</div>
                <div className="hint">{formatMoney(d.price_sen)}</div>
              </div>
              <Button onClick={() => startEdit(d)}>{t('btn.edit')}</Button>
              <Button variant="danger" onClick={() => setConfirming(d)}>
                {t('btn.delete')}
              </Button>
            </div>
          ))}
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
            <Button onClick={() => setEditing(null)} disabled={busy}>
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
