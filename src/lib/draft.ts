// FUNC-029: draft persistence for REQ-043 (session expires mid-entry).
// Fields go to localStorage; the photo blob goes to IndexedDB via idb-keyval.
// Drafts are cleared on successful save, on sign-out (FUNC-002) and after restore.

import { get, set, del } from 'idb-keyval';

export type PhotoDraft = { full: Blob; thumb: Blob };

export function saveDraftFields(key: string, fields: Record<string, unknown>): void {
  localStorage.setItem(draftKey(key), JSON.stringify(fields));
}

export function loadDraftFields(key: string): Record<string, unknown> | null {
  const raw = localStorage.getItem(draftKey(key));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function saveDraftPhoto(key: string, photo: PhotoDraft): Promise<void> {
  await set(photoKey(key), photo);
}

export async function loadDraftPhoto(key: string): Promise<PhotoDraft | null> {
  return (await get(photoKey(key))) ?? null;
}

export function clearDraft(key: string): void {
  localStorage.removeItem(draftKey(key));
  // del() can throw synchronously (no IndexedDB) AND reject asynchronously —
  // catch both so a photo-draft cleanup never breaks the fields cleanup
  // (FQ-064 rework)
  try {
    del(photoKey(key)).catch(() => undefined);
  } catch {
    // ignore: the fields draft is removed regardless
  }
}

// FQ-064: signing out must wipe EVERY draft (fields + IndexedDB photos) —
// leftovers are a shared-phone risk (ISS-017). The sweep catches per-record
// keys like `sale-edit-<id>` that no fixed list would know.
export function clearAllDrafts(): void {
  const known = new Set(['receipt-new', 'sale-new']);
  const keys: string[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('resitku:draft:')) keys.push(k.slice('resitku:draft:'.length));
    }
  } catch {
    // storage unavailable — clear the known keys only
  }
  for (const key of new Set([...keys, ...known])) {
    localStorage.removeItem(draftKey(key));
    // photo drafts live in IndexedDB, which is unavailable in some contexts —
    // del() can throw synchronously AND reject asynchronously; catch both
    // so the sweep always completes (FQ-064 rework)
    try {
      del(photoKey(key)).catch(() => undefined);
    } catch {
      // ignore: the fields draft is removed regardless
    }
  }
}

const draftKey = (key: string) => `resitku:draft:${key}`;
const photoKey = (key: string) => `resitku:draftphoto:${key}`;
