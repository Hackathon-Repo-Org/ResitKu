// L12 · mock mode (§8.8.13). Pure TypeScript.
// ILMU_MOCK=1 makes L6 return a fixture reply chosen by the image's SHA-256,
// or a default fixture. Local tests and review runs need no key and cost nothing.

export type Fixture = { reply: string };

export const FIXTURES: Fixture[] = [
  // clean JSON
  {
    reply:
      '{"supplier":"Kedai Bahan Contoh","date":"2026-11-28","total":"87.40","tax":null,"category":"bahan_mentah","items_sum":"87.40"}',
  },
  // JSON in code fences
  {
    reply:
      '```json\n{"supplier":"Pembekal Demo Sdn Bhd","date":"26/11/2026","total":"150.00","tax":"6.00","category":"bahan_mentah","items_sum":null}\n```',
  },
  // text before the JSON
  {
    reply:
      'Here is the extracted data:\n{"supplier":"Toko Pembungkusan Demo","date":"2026-11-25","total":"21.00","tax":null,"category":"pembungkusan","items_sum":"21.00"}',
  },
  // invalid JSON
  { reply: 'sorry, I cannot read that image' },
  // future date
  {
    reply:
      '{"supplier":"Kedai Masa Depan","date":"2027-01-01","total":"10.00","tax":null,"category":null,"items_sum":null}',
  },
  // DD/MM/YY date
  {
    reply:
      '{"supplier":"Kedai Tahun Pendek","date":"24/11/26","total":"12.50","tax":null,"category":"lain_lain","items_sum":null}',
  },
  // RM 1,234.50 (thousand separator)
  {
    reply:
      '{"supplier":"Pembekal Besar","date":"2026-11-20","total":"RM 1,234.50","tax":null,"category":"bahan_mentah","items_sum":"1,234.50"}',
  },
  // comma decimal
  {
    reply:
      '{"supplier":"Kedai Koma","date":"2026-11-22","total":"87,40","tax":null,"category":null,"items_sum":"87,40"}',
  },
  // tax > total
  {
    reply:
      '{"supplier":"Kedai Cukai","date":"2026-11-21","total":"5.00","tax":"7.50","category":null,"items_sum":null}',
  },
  // unknown category
  {
    reply:
      '{"supplier":"Kedai Kategori","date":"2026-11-19","total":"9.90","tax":null,"category":"makanan","items_sum":null}',
  },
  // items_sum mismatch
  {
    reply:
      '{"supplier":"Kedai Jumlah","date":"2026-11-18","total":"20.00","tax":null,"category":"bahan_mentah","items_sum":"19.20"}',
  },
  // all nulls
  {
    reply: '{"supplier":null,"date":null,"total":null,"tax":null,"category":null,"items_sum":null}',
  },
];

const DEFAULT_FIXTURE: Fixture = FIXTURES[0];

/** Pick the fixture for an image hash (stable: same image → same fixture). */
export function fixtureForHash(hashHex: string): Fixture {
  if (!hashHex) return DEFAULT_FIXTURE;
  const n = parseInt(hashHex.slice(-4), 16);
  return FIXTURES[n % FIXTURES.length] ?? DEFAULT_FIXTURE;
}

/** Stub SHA-256 for environments without WebCrypto: a simple FNV-1a hex. */
export function fallbackHash(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}
