// TASK-018 · S05 Receipt details and save (FEAT-005, FEAT-020, REQ-004–009, 011, 015,
// 022, 027–029) · FUNC-007, 009. Edit mode (TASK-020) uses FUNC-012 via edit prop.
// Duplicate check (TASK-026, FUNC-008) runs before saving when supplier + total present.
// Photo or total required; supplier/total may wait if photo (REQ-006). Keep-paper hint (REQ-011).

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { newId } from '../lib/ids';
import { formatMoney } from '../lib/money';
import { todayMYT } from '../lib/dates';
import { getPendingPhoto, clearPendingPhoto, type PendingPhoto } from '../lib/photoStore';
import { loadDraftFields, saveDraftFields, clearDraft, loadDraftPhoto, saveDraftPhoto } from '../lib/draft';
import {
  getReceipt,
  saveReceipt,
  updateReceipt,
  findDuplicateReceipt,
  listRecentSuppliers,
  type ReceiptRow,
} from '../api/receipts';
import { t } from '../i18n';
import { Button } from '../components/Button';
import { DateInput } from '../components/DateInput';
import { MoneyInput } from '../components/MoneyInput';
import { useDiscardWarning } from '../components/useDiscardWarning';
import { useToast } from '../components/useToast';
import { useApp } from '../AppContext';
import { Card } from '../components/Card';
import { Icon } from '../components/Icon';
import type { AiSuggestion } from '../api/ai';

export function S05ReceiptDetails({ edit = false }: { edit?: boolean }) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const routerState = location.state as
    | { photo?: boolean; aiFailed?: boolean; suggestion?: AiSuggestion | null }
    | null;
  const cameWithPhoto = routerState?.photo === true;
  const aiFailed = routerState?.aiFailed === true;
  const suggestion = routerState?.suggestion ?? null;

  // One id per form, reused on every retry (REQ-029, §19 note 3).
  const receiptId = useMemo(() => (edit && id ? id : newId()), [edit, id]);

  // REQ-043/FQ-020: a draft is restored ONLY if it was left by a session expiry
  // (the save path marks it reason='expiry'). A draft from an abandoned form
  // (no marker) is cleared instead of silently prefilled.
  const DRAFT_KEY = 'receipt-new';
  const rawDraft = edit ? null : loadDraftFields(DRAFT_KEY);
  const draftFields =
    rawDraft && rawDraft.reason === 'expiry' ? rawDraft : null;
  const draftWasRestored = Boolean(draftFields);
  if (rawDraft && rawDraft.reason !== 'expiry') {
    clearDraft(DRAFT_KEY);
  }

  const [photo, setPhoto] = useState<PendingPhoto | null>(
    cameWithPhoto ? getPendingPhoto() : null,
  );
  // AI suggestion prefills (REQ-033: the date suggestion replaces today's default
  // only when not null; missing fields stay empty).
  const [date, setDate] = useState<string>(
    (suggestion && suggestion.date) ||
      (draftFields && typeof draftFields.date === 'string' && draftFields.date) ||
      todayMYT(),
  );
  const [dateValid, setDateValid] = useState(true);
  const [supplier, setSupplier] = useState<string>(
    (suggestion && suggestion.supplier) ||
      (draftFields && typeof draftFields.supplier === 'string' && draftFields.supplier) ||
      '',
  );
  const [totalSen, setTotalSen] = useState<number | null>(
    suggestion && suggestion.totalSen !== null
      ? suggestion.totalSen
      : draftFields && typeof draftFields.totalSen === 'number'
        ? draftFields.totalSen
        : null,
  );
  const [totalValid, setTotalValid] = useState(true);
  const [taxValid, setTaxValid] = useState(true);
  const [taxSen, setTaxSen] = useState<number | null>(
    suggestion && suggestion.taxSen !== null
      ? suggestion.taxSen
      : draftFields && typeof draftFields.taxSen === 'number'
        ? draftFields.taxSen
        : null,
  );
  const [category, setCategory] = useState<string>(
    (suggestion && suggestion.category) ||
      (draftFields && typeof draftFields.category === 'string' && draftFields.category) ||
      '',
  );
  // §8.8.4: fields filled by AI carry source='ai' → tag.aiCheck until she edits them.
  // FQ-055: tax and category are tracked too — an AI-suggested tax must be SEEN
  // (the "Lagi" section opens automatically) before she can save (REQ-032).
  const [aiSource, setAiSource] = useState<Record<string, boolean>>({
    supplier: suggestion?.supplier != null,
    date: suggestion?.date != null,
    total: suggestion?.totalSen != null,
    tax: suggestion?.taxSen != null,
    category: suggestion?.category != null,
  });
  // FQ-055: when AI filled tax or category, open "Lagi" automatically so the
  // tagged fields are visible without her hunting for them.
  const [showMore, setShowMore] = useState(
    Boolean(suggestion && (suggestion.taxSen != null || suggestion.category != null)),
  );
  const [recent, setRecent] = useState<string[]>([]);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(1);
  const [duplicate, setDuplicate] = useState<ReceiptRow | null>(null);
  // FQ-065: in edit mode, Save stays disabled until the record has loaded —
  // a failed load must show the error card, never a saveable blank form
  // (version=1 + today's date would overwrite a never-edited receipt).
  const [editLoaded, setEditLoaded] = useState(!edit);
  const { showToast, ToastEl } = useToast();

  // REQ-043: the drafted photo blob lives in IndexedDB (async), so it is the one
  // part that genuinely needs an effect to load from external storage.
  useEffect(() => {
    if (edit || cameWithPhoto || !draftWasRestored) return;
    let cancelled = false;
    void loadDraftPhoto(DRAFT_KEY).then((p) => {
      if (p && !cancelled) {
        setPhoto({ full: p.full, thumb: p.thumb, objectUrl: URL.createObjectURL(p.full) });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [edit, cameWithPhoto, draftWasRestored]);

  useEffect(() => {
    void listRecentSuppliers().then((r) => {
      if (r.ok) setRecent(r.data);
    });
  }, []);

  // Keep the draft current while the form is filled. FQ-020: no 'reason' marker
  // here — plain typing must NOT auto-restore later; only the AUTH_EXPIRED path
  // rewrites the draft with reason='expiry' (see doSave).
  useEffect(() => {
    if (edit) return;
    saveDraftFields(DRAFT_KEY, { date, supplier, totalSen, taxSen, category, id: receiptId });
  }, [edit, date, supplier, totalSen, taxSen, category, receiptId]);

  // FQ-079 rework: whenever a photo is set in NEW mode, ALSO save it to the
  // draft slot — a session expiry between photo and Save must not lose it.
  useEffect(() => {
    if (edit || !photo || photo.full.size === 0) return;
    void saveDraftPhoto(DRAFT_KEY, { full: photo.full, thumb: photo.thumb });
  }, [edit, photo]);

  useEffect(() => {
    if (!edit || !id) return;
    void getReceipt(id).then((r) => {
      if (!r.ok) {
        setEditLoaded(false);
        setSaveError(t('msg.couldNotLoad'));
        return;
      }
      setEditLoaded(true);
      setDate(r.data.receipt_date);
      setSupplier(r.data.supplier_name ?? '');
      setTotalSen(r.data.total_sen);
      setTaxSen(r.data.tax_sen);
      setCategory(r.data.category ?? '');
      setVersion(r.data.version);
      if (r.data.photo_path) setPhoto({ full: new Blob(), thumb: new Blob(), objectUrl: r.data.photoUrl ?? '' });
    });
  }, [edit, id]);

  const dirty = Boolean(photo || supplier || totalSen !== null || taxSen !== null || category);
  // FQ-020: confirming discard (or plain Kembali on a clean form) clears the
  // draft so the next new receipt starts fresh.
  const guardedBack = useDiscardWarning(dirty, () => {
    if (!edit) clearDraft(DRAFT_KEY);
    navigate(-1);
  });

  // FQ-043: the header back arrow uses the same discard guard.
  const { setHeaderGuard } = useApp();
  useEffect(() => {
    setHeaderGuard(() => guardedBack); // FQ-044: store, never invoke
    return () => setHeaderGuard(null);
  }, [guardedBack, setHeaderGuard]);

  const doSave = useCallback(
    async (mode: 'new' | 'saveAnyway') => {
      setFieldError(null);
      setSaveError(null);

      if (edit && !editLoaded) return; // FQ-065: never save a not-yet-loaded edit form
      if (!dateValid) {
        setFieldError(t('err.dateFuture'));
        return;
      }
      if (!totalValid || !taxValid) {
        setFieldError(t('err.money'));
        return;
      }
      if (supplier.length > 80) {
        setFieldError(t('err.tooLong'));
        return;
      }
      // REQ-004: photo or total required.
      if (!photo && totalSen === null) {
        setFieldError(t('err.totalRequired'));
        return;
      }

      setBusy(true);
      try {
        if (!edit && mode === 'new' && supplier.trim() && totalSen !== null) {
          // FUNC-008 duplicate check (TASK-026, REQ-010).
          const dup = await findDuplicateReceipt(supplier.trim(), date, totalSen, receiptId); // FQ-067: exclude the current id always
          if (dup.ok && dup.data) {
            setDuplicate(dup.data);
            setBusy(false);
            return;
          }
        }

        if (edit) {
          const r = await updateReceipt(
            receiptId,
            version,
            {
              receipt_date: date,
              supplier_name: supplier.trim() || null,
              category: category || null,
              total_sen: totalSen,
              tax_sen: taxSen,
            },
            photo && photo.full.size > 0 ? { full: photo.full, thumb: photo.thumb } : undefined,
          );
          if (!r.ok) {
            setSaveError(t(r.error === 'CONFLICT' ? 'msg.changedElsewhere' : 'msg.notSaved'));
            if (r.error === 'CONFLICT') {
              const fresh = await getReceipt(receiptId);
              if (fresh.ok) setVersion(fresh.data.version); // no silent overwrite (REQ-013)
            }
            return;
          }
        } else {
          const r = await saveReceipt({
            id: receiptId,
            receiptDate: date,
            supplier: supplier.trim() || null,
            category: category || null,
            totalSen,
            taxSen,
            photo: photo ? { full: photo.full, thumb: photo.thumb } : undefined,
          });
          if (!r.ok) {
            setSaveError(t(r.error === 'AUTH_EXPIRED' ? 'msg.sessionExpired' : 'msg.notSaved'));
            if (r.error === 'AUTH_EXPIRED') {
              // FQ-020: mark this draft as expiry-left so it (and only it) restores.
              // FQ-064: the photo is part of the draft (REQ-043) — save it too,
              // so the restored form shows her photo, not a blank.
              const df = loadDraftFields(DRAFT_KEY);
              saveDraftFields(DRAFT_KEY, { ...df, reason: 'expiry' });
              if (photo) await saveDraftPhoto(DRAFT_KEY, { full: photo.full, thumb: photo.thumb });
              navigate('/login', { state: { from: '/receipt/new/details' } });
            }
            return;
          }
        }

        // Success: only now show "Resit disimpan" (REQ-027) and clean up.
        clearPendingPhoto();
        clearDraft(DRAFT_KEY);
        showToast(t('msg.receiptSaved'));
        setTimeout(() => navigate('/', { replace: true }), 600);
      } finally {
        setBusy(false);
      }
    },
    [date, dateValid, edit, editLoaded, photo, receiptId, supplier, totalSen, totalValid, taxValid, taxSen, category, version, navigate, showToast],
  );

  if (duplicate) {
    // S06 duplicate warning (FEAT-006): Buka opens the existing one; Simpan juga saves anyway.
    return (
      <div className="dialog-backdrop">
        <div className="dialog" role="alertdialog">
          <p>{t('msg.possibleDuplicate')}</p>
          <div className="list-item">
            <div>
              <div>{duplicate.supplier_name ?? t('label.noSupplier')}</div>
              <div className="hint">
                {duplicate.receipt_date} ·{' '}
                {duplicate.total_sen === null ? t('label.noTotal') : formatMoney(duplicate.total_sen)}
              </div>
            </div>
          </div>
          <div className="row">
            <Button onClick={() => navigate(`/receipt/${duplicate.id}`)}>{t('btn.open')}</Button>
            <Button
              variant="primary"
              onClick={() => {
                setDuplicate(null);
                void doSave('saveAnyway');
              }}
            >
              {t('btn.saveAnyway')}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    // Responsive split view (spec §4.2): photo left / form right on desktop,
    // stacked on mobile. `.split-view` is column direction below 1024px.
    <div className="split-view">
      <div className="split-photo stack">
        {ToastEl}
        {draftWasRestored && !edit && <div className="callout">{t('msg.draftRestored')}</div>}
        {aiFailed && !edit && (
          <div className="callout">
            <Icon name="alert" size={18} />
            {t('msg.aiFailed')}
          </div>
        )}

        {photo && (
          <div className="photo-frame">
            <img src={photo.objectUrl} alt={t('title.receipt')} />
          </div>
        )}
      </div>

      <div className="split-form stack">
      <h1 className="screen-title">{t('title.receiptDetails')}</h1>

      <Card title={t('field.receiptDate')}>
        {aiSource.date && <span className="tag" style={{ marginBottom: 4 }}>{t('tag.aiCheck')}</span>}
        <DateInput
          label=""
          value={date}
          onChange={(v, valid) => {
            if (v) setDate(v);
            setDateValid(valid);
            setAiSource((prev) => (prev.date ? { ...prev, date: false } : prev));
          }}
          error={fieldError === t('err.dateFuture') ? fieldError : null}
        />
      </Card>

      <Card title={t('field.supplier')}>
      {aiSource.supplier && <span className="tag" style={{ marginBottom: 4 }}>{t('tag.aiCheck')}</span>}
      {suggestion && suggestion.supplier == null && !supplier && (
        <p className="hint" style={{ margin: 0 }}>{t('hint.aiMissing')}</p>
      )}
      <div>
        {recent.length > 0 && !edit && (
          <div className="stack" style={{ marginBottom: 8 }}>
            <p className="hint" style={{ margin: 0 }}>{t('label.recent')}</p>
            <div className="row" style={{ flexWrap: 'wrap' }}>
              {recent.map((name) => (
                <button key={name} className="chip" onClick={() => setSupplier(name)}>
                  {name}
                </button>
              ))}
            </div>
          </div>
        )}
        <input
          placeholder={t('placeholder.supplier')}
          value={supplier}
          onChange={(e) => {
            setSupplier(e.target.value);
            setAiSource((prev) => (prev.supplier ? { ...prev, supplier: false } : prev));
          }}
          maxLength={80}
        />
        {fieldError === t('err.tooLong') && <p className="error-text">{fieldError}</p>}
      </div>
      </Card>

      <Card title={t('field.total')}>
      {suggestion?.mismatch && (
        <div className="callout" style={{ marginBottom: 8 }}>
          <Icon name="alert" size={18} />
          {t('warn.aiTotalMismatch')}
        </div>
      )}
      {aiSource.total && <span className="tag" style={{ marginBottom: 4 }}>{t('tag.aiCheck')}</span>}
      <MoneyInput
        label=""
        sen={totalSen}
        onChangeSen={(sen, valid) => {
          setTotalSen(sen);
          setTotalValid(valid);
          setAiSource((prev) => (prev.total ? { ...prev, total: false } : prev));
        }}
        error={fieldError === t('err.totalRequired') || fieldError === t('err.money') ? fieldError : null}
      />
      {suggestion && suggestion.totalSen == null && totalSen === null && (
        <p className="hint" style={{ margin: 0 }}>{t('hint.aiMissing')}</p>
      )}
      </Card>

      <Button variant="linklike" onClick={() => setShowMore((s) => !s)}>
        <Icon name={showMore ? 'back' : 'plus'} size={18} />
        {showMore ? t('btn.less') : t('btn.more')}
      </Button>
      {showMore && (
        <>
          <div>
            {aiSource.tax && <span className="tag" style={{ marginBottom: 4 }}>{t('tag.aiCheck')}</span>}
            <MoneyInput
              label={t('field.tax')}
              sen={taxSen}
              onChangeSen={(sen, valid) => {
                setTaxSen(sen);
                setTaxValid(valid);
                setAiSource((s) => ({ ...s, tax: false }));
              }}
              error={!taxValid ? t('err.money') : null}
            />
          </div>
          <div>
            {aiSource.category && <span className="tag" style={{ marginBottom: 4 }}>{t('tag.aiCheck')}</span>}
            <label>{t('field.category')}</label>
            <select value={category} onChange={(e) => {
              setCategory(e.target.value);
              setAiSource((s) => ({ ...s, category: false }));
            }}>
              <option value="">{t('cat.none')}</option>
              <option value="bahan_mentah">{t('cat.bahan_mentah')}</option>
              <option value="pembungkusan">{t('cat.pembungkusan')}</option>
              <option value="lain_lain">{t('cat.lain_lain')}</option>
            </select>
          </div>
        </>
      )}

      {saveError && <p className="error-text">{saveError}</p>}

      <div className="sticky-bar">
        <div className="row">
          <Button variant="primary" onClick={() => void doSave('new')} busy={busy} disabled={edit && !editLoaded}>
            {t('btn.save')}
          </Button>
          <Button onClick={guardedBack} disabled={busy}>
            {t('btn.back')}
          </Button>
        </div>
      </div>
      </div>

    </div>
  );
}
