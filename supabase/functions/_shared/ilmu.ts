// L6 · provider adapter — FUNC-034 (§8.8.7). Runs in the edge function (Deno).
// ILMU_MOCK=1 short-circuits to a fixture (no key, no network).
// Never log the key, the image, or the full reply text: status and latency only.

import { PROMPT_V1 } from './prompt.ts';
import { fixtureForImageHash, fallbackHash } from './mock.ts';

export type IlmuCallInput = {
  imageB64: string;
  mime: string;
  apiKey: string;
  apiUrl: string;
  model: string;
  timeoutMs: number;
  mock: boolean;
};

export type IlmuCallResult =
  | { ok: true; text: string; status: number; ms: number; model: string; retried: boolean }
  | { ok: false; error: 'TIMEOUT' | 'UPSTREAM' | 'UPSTREAM_AUTH'; status?: number; ms: number; model: string; retried: boolean };

export async function callIlmu(input: IlmuCallInput): Promise<IlmuCallResult> {
  const started = Date.now();
  const model = input.model;

  // Mock mode: pick the fixture by the image hash, simulate ~1s latency.
  if (input.mock) {
    // FQ-070: hash the DECODED image bytes (base64 → binary) so the same photo
    // always maps to the same fixture regardless of its base64 encoding.
    let bytes: Uint8Array;
    try {
      const bin = atob(input.imageB64);
      bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    } catch {
      bytes = new Uint8Array(0);
    }
    const hashHex = await sha256Bytes(bytes).catch(() => fallbackHash(input.imageB64));
    await new Promise((r) => setTimeout(r, 1000));
    return {
      ok: true,
      text: fixtureForImageHash(hashHex).reply,
      status: 200,
      ms: Date.now() - started,
      model,
      retried: false,
    };
  }

  // FQ-039: ILMU_API_URL may be the full endpoint (…/v1/chat/completions, as
  // .env.example and §8.8.7 set it) or a base URL (…/v1). Never double-append.
  const base = input.apiUrl.replace(/\/$/, '');
  const url = base.endsWith('/chat/completions') ? base : `${base}/chat/completions`;
  const body = {
    model,
    temperature: 0,
    max_tokens: 400,
    // If the API supports response_format json_object, send it.
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: PROMPT_V1.system },
      {
        role: 'user',
        content: [
          { type: 'text', text: PROMPT_V1.user },
          { type: 'image_url', image_url: { url: `data:${input.mime};base64,${input.imageB64}` } },
        ],
      },
    ],
  };

  let attempt = 0;
  while (true) {
    attempt++;
    // FQ-060(b): each attempt gets only the REMAINING budget, so the total
    // (attempts + backoff) can never exceed input.timeoutMs — inside the 20 s
    // server budget and the 30 s Lambda limit.
    const remaining = input.timeoutMs - (Date.now() - started);
    const res = await fetchOnce(url, input, body, Math.max(1, remaining));
    const ms = Date.now() - started;

    if (res.ok) {
      // Read the reply text from choices[0].message.content.
      try {
        const json = (await res.json()) as { choices?: Array<{ message?: { content?: unknown } }> };
        const text = json?.choices?.[0]?.message?.content;
        if (typeof text === 'string') {
          return { ok: true, text, status: res.status, ms, model, retried: attempt > 1 };
        }
        return { ok: false, error: 'UPSTREAM', status: res.status, ms, model, retried: attempt > 1 };
      } catch {
        return { ok: false, error: 'UPSTREAM', status: res.status, ms, model, retried: attempt > 1 };
      }
    }

    // FQ-060(a): an aborted (timed-out) call is TIMEOUT and is NEVER retried —
    // the budget is spent; a retry would only exceed it (§8.8.7).
    if (res.timedOut) {
      console.log(`ilmu ${model} status=timeout ms=${ms} attempt=${attempt} TIMEOUT`);
      return { ok: false, error: 'TIMEOUT', status: 408, ms, model, retried: attempt > 1 };
    }

    // HTTP 401/403 from ILMU → UPSTREAM_AUTH. Status code only, never content.
    if (res.status === 401 || res.status === 403) {
      console.log(`ilmu ${model} status=${res.status} ms=${ms} attempt=${attempt} UPSTREAM_AUTH`);
      return { ok: false, error: 'UPSTREAM_AUTH', status: res.status, ms, model, retried: attempt > 1 };
    }

    // Retry once only on 429/5xx or network error, after 800ms, and only if
    // ≥ 6s of the budget remains. Never retry 400/401/403/422.
    const retriable = res.status === 429 || [500, 502, 503, 504].includes(res.status) || res.networkError === true;
    const budgetLeft = input.timeoutMs - ms > 6000;
    if (retriable && attempt === 1 && budgetLeft) {
      await new Promise((r) => setTimeout(r, 800));
      continue;
    }

    console.log(`ilmu ${model} status=${res.status} ms=${ms} attempt=${attempt} UPSTREAM`);
    return { ok: false, error: 'UPSTREAM', status: res.status, ms, model, retried: attempt > 1 };
  }
}

type OnceResult =
  | { ok: true; status: number; json: () => Promise<unknown> }
  | { ok: false; status: number; networkError?: boolean; timedOut?: boolean };

async function fetchOnce(url: string, input: IlmuCallInput, body: unknown, timeoutMs: number): Promise<OnceResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${input.apiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (res.ok) {
      return { ok: true, status: res.status, json: () => res.json() };
    }
    return { ok: false, status: res.status };
  } catch (e) {
    // abort → timedOut (surfaced as TIMEOUT, never retried); else network error
    const aborted = e instanceof Error && e.name === 'AbortError';
    return { ok: false, status: 0, timedOut: aborted, networkError: !aborted };
  } finally {
    clearTimeout(timer);
  }
}

async function sha256Bytes(bytes: Uint8Array): Promise<string> {
  const copy = new Uint8Array(bytes.length);
  copy.set(bytes);
  const digest = await crypto.subtle.digest('SHA-256', copy);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
