// L8 · parse the model reply (FUNC-035, §8.8.9). Pure TypeScript.
// Strip code fences, take the first { ... } block, JSON.parse, keep only the
// six known keys; numbers become strings; anything else → null.

import type { RawSuggestion } from './types.ts';

const KNOWN_KEYS = ['supplier', 'date', 'total', 'tax', 'category', 'items_sum'] as const;

export type ParseResult =
  | { ok: true; data: RawSuggestion }
  | { ok: false; error: 'PARSE_FAILED' };

export function parseModelOutput(text: string): ParseResult {
  if (typeof text !== 'string' || text.trim() === '') {
    return { ok: false, error: 'PARSE_FAILED' };
  }

  // Strip code fences (```json ... ```), then find the first balanced { … }.
  const stripped = text.replace(/```[a-zA-Z]*\s*/g, '').replace(/```/g, '');
  const start = stripped.indexOf('{');
  if (start === -1) return { ok: false, error: 'PARSE_FAILED' };

  let depth = 0;
  let end = -1;
  let inString = false;
  let escaped = false;
  for (let i = start; i < stripped.length; i++) {
    const ch = stripped[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\') {
      if (inString) escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;
    if (ch === '{') depth++;
    if (ch === '}') {
      depth--;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  if (end === -1) return { ok: false, error: 'PARSE_FAILED' };

  let parsed: unknown;
  try {
    parsed = JSON.parse(stripped.slice(start, end + 1));
  } catch {
    return { ok: false, error: 'PARSE_FAILED' };
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'PARSE_FAILED' };
  }

  const obj = parsed as Record<string, unknown>;
  const data: RawSuggestion = {
    supplier: null,
    date: null,
    total: null,
    tax: null,
    category: null,
    items_sum: null,
  };
  for (const key of KNOWN_KEYS) {
    const v = obj[key];
    if (v === null || v === undefined) continue;
    if (typeof v === 'string') {
      (data as Record<string, unknown>)[key] = v;
    } else if (typeof v === 'number' && Number.isFinite(v)) {
      // numbers are converted to strings (§8.8.9)
      (data as Record<string, unknown>)[key] = String(v);
    }
    // anything else (objects, arrays, booleans) → stays null
  }
  return { ok: true, data };
}
