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
  void del(photoKey(key));
}

const draftKey = (key: string) => `resitku:draft:${key}`;
const photoKey = (key: string) => `resitku:draftphoto:${key}`;
