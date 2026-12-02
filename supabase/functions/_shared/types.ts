// L10 · response contract (§8.8.11). Pure TypeScript: no Deno or browser APIs,
// so Vitest can import it directly (§8.8 rule for _shared/).

export type Category = 'bahan_mentah' | 'pembungkusan' | 'lain_lain';

export type AiField = 'supplier' | 'date' | 'total';

/** The parsed model output before normalisation (L8 → L9 input). */
export type RawSuggestion = {
  supplier: string | null;
  date: string | null;
  total: string | null;
  tax: string | null;
  category: string | null;
  items_sum: string | null;
};

/** The normalised suggestion returned to the browser (L9 output). */
export type NormalisedSuggestion = {
  supplier: string | null;
  date: string | null;
  totalSen: number | null;
  taxSen: number | null;
  category: Category | null;
  mismatch: boolean;
  missing: AiField[];
  promptVersion: string;
};

/** One response shape for success and failure (§8.8.11). */
export type ReadReceiptResponse =
  | { ok: true; data: NormalisedSuggestion }
  | { ok: false; error: ReadReceiptError };

export type ReadReceiptError =
  | 'AUTH'
  | 'TOO_LARGE'
  | 'BAD_IMAGE'
  | 'DISABLED'
  | 'NO_AI_CONSENT'
  | 'LIMIT'
  | 'TIMEOUT'
  | 'UPSTREAM'
  | 'UPSTREAM_AUTH'
  | 'PARSE_FAILED';

/** The request body the browser sends (L4). */
export type ReadReceiptRequest = {
  image: string; // base64, no data: prefix
  mime: 'image/jpeg' | 'image/png' | 'image/webp';
  clientRequestId: string;
};
