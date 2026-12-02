// L7 · PROMPT_V1 (§8.8.8). Versioned so accuracy runs can be compared after
// prompt changes; the version string travels in the response and usage log.
// No customer, buyer, IC or bank fields (BR-19).

export const PROMPT_VERSION = 'v1';

export const PROMPT_V1 = {
  system:
    'You read Malaysian supplier receipts for a small home business. ' +
    'Reply with JSON only, no other text. ' +
    'Copy text exactly as printed; do not translate, correct or guess. ' +
    'If a value is not clearly visible, use null.',

  user: [
    'Extract: supplier (the shop or company name at the top), date (the receipt date), ' +
      'total (the final amount paid), tax (SST or service tax amount if printed), ' +
      'category (one of bahan_mentah, pembungkusan, lain_lain, or null), ' +
      'items_sum (sum of the item line amounts if you can read them all, else null).',
    'Dates on Malaysian receipts are usually DD/MM/YYYY or DD-MM-YY; return YYYY-MM-DD.',
    "Money is in RM; return numbers as strings with 2 decimals, without 'RM'.",
    'Output schema:',
    '{ "supplier": null, "date": null, "total": null, "tax": null, "category": null, "items_sum": null }',
  ].join('\n'),
} as const;
