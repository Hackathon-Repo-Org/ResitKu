// TASK-017 (working_list): pass processed photo blobs between screens via a module
// store, not via URLs (TASK-017 instruction). Cleared on save success or manual entry.

export type PendingPhoto = { full: Blob; thumb: Blob; objectUrl: string };

let pending: PendingPhoto | null = null;

export function setPendingPhoto(photo: { full: Blob; thumb: Blob }): PendingPhoto {
  clearPendingPhoto();
  const objectUrl = URL.createObjectURL(photo.full);
  pending = { ...photo, objectUrl };
  return pending;
}

export function getPendingPhoto(): PendingPhoto | null {
  return pending;
}

export function clearPendingPhoto(): void {
  if (pending) URL.revokeObjectURL(pending.objectUrl);
  pending = null;
}
