// FUNC-028: supplier normalisation — for search and duplicate matching ONLY.
// The stored/displayed name is kept exactly as typed (REQ-009, BR-06).

/** Same rule as the Postgres generated column supplier_norm: trim, lowercase, collapse whitespace. */
export function normalizeSupplier(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, ' ');
}
