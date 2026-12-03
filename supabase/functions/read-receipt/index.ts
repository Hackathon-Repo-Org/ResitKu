// L4 · gateway — FUNC-033 handleReadReceipt (§8.8.5). Deno edge function.
// POST/OPTIONS only, CORS from ALLOWED_ORIGINS, JWT auth, size and magic-byte
// checks, policy gate, ILMU call (or mock), parse, normalise, usage log.
// Expected failures return HTTP 200 with { ok:false, error }; only unexpected
// crashes return 500. The raw model text never reaches the browser.

import { createClient } from '@supabase/supabase-js';
import { checkAiPolicy, logUsage } from '../_shared/policy.ts';
import { callIlmu } from '../_shared/ilmu.ts';
import { parseModelOutput } from '../_shared/parse.ts';
import { normaliseSuggestion } from '../_shared/normalise.ts';
import { PROMPT_VERSION } from '../_shared/prompt.ts';
import type { ReadReceiptResponse } from '../_shared/types.ts';

// Runtime-neutral env access: the Deno adapter at the bottom of this file (and
// the AWS adapter in aws/read-receipt/handler.ts) both install a global envGet.
const envGet = (name: string): string | undefined =>
  (globalThis as unknown as { envGet?: (n: string) => string | undefined }).envGet?.(name);

const MAX_BYTES = 600 * 1024; // 600 KB decoded

// FQ-025: echo the request's Origin when it is in ALLOWED_ORIGINS, so the
// production Vercel origin (and localhost) both work; '*' only as fallback.
function corsHeaders(req: Request): Record<string, string> {
  const allowed = (envGet('ALLOWED_ORIGINS') ?? 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  const origin = req.headers.get('Origin') ?? '';
  const allow = allowed.includes(origin) ? origin : (allowed[0] ?? '*');
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

function json(body: ReadReceiptResponse, req: Request, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req), 'Content-Type': 'application/json' },
  });
}

export async function handlerMain(req: Request): Promise<Response> {
  // 1) method + CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders(req) });
  }
  if (req.method !== 'POST') {
    return json({ ok: false, error: 'AUTH' }, req, 405);
  }

  const started = Date.now();
  const requestId = crypto.randomUUID();

  try {
    // 2) auth: Supabase client with the request's Authorization header
    const url = envGet('SUPABASE_URL') ?? '';
    const anonKey = envGet('SUPABASE_ANON_KEY') ?? '';
    const serviceRoleKey = envGet('SUPABASE_SERVICE_ROLE_KEY');
    const authHeader = req.headers.get('Authorization') ?? '';
    const authed = createClient(url, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await authed.auth.getUser();
    if (userErr || !userData?.user) {
      return json({ ok: false, error: 'AUTH' }, req);
    }
    const user = userData.user;
    const isAnonymous = user.is_anonymous ?? false;

    // 3) body checks
    let body: { image?: string; mime?: string; clientRequestId?: string };
    try {
      body = await req.json();
    } catch {
      return json({ ok: false, error: 'BAD_IMAGE' }, req);
    }
    const mime = body.mime ?? 'image/jpeg';
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime)) {
      return json({ ok: false, error: 'BAD_IMAGE' }, req);
    }
    const imageB64 = body.image ?? '';
    if (typeof imageB64 !== 'string' || imageB64 === '') {
      return json({ ok: false, error: 'BAD_IMAGE' }, req);
    }

    let bytes: Uint8Array;
    try {
      const bin = atob(imageB64);
      bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    } catch {
      return json({ ok: false, error: 'BAD_IMAGE' }, req);
    }
    if (bytes.length > MAX_BYTES) {
      return json({ ok: false, error: 'TOO_LARGE' }, req);
    }
    // magic bytes
    const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
    const isWebp =
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
    if (!isJpeg && !isPng && !isWebp) {
      return json({ ok: false, error: 'BAD_IMAGE' }, req);
    }

    // 4) policy: kill switch, consent, limits
    const policy = await checkAiPolicy({
      url,
      anonKey,
      userJwt: authHeader.replace('Bearer ', ''),
      userId: user.id,
      isAnonymous,
      aiEnabled: envGet('AI_ENABLED') === 'true',
      serviceRoleKey,
    });
    if (!policy.ok) {
      return json({ ok: false, error: policy.error }, req);
    }

    // 5) provider call (mock when ILMU_MOCK=1)
    const mock = envGet('ILMU_MOCK') === '1';
    const call = await callIlmu({
      imageB64,
      mime,
      apiKey: envGet('ILMU_API_KEY') ?? '',
      apiUrl: envGet('ILMU_API_URL') ?? '',
      model: envGet('ILMU_MODEL') ?? 'ilmu-vision-v1.3',
      timeoutMs: Number(envGet('ILMU_TIMEOUT_MS') ?? 20000),
      mock,
    });

    const ms = Date.now() - started;
    const model = envGet('ILMU_MODEL') ?? 'ilmu-vision-v1.3';

    // 6) parse + normalise
    if (!call.ok) {
      await usageRow(serviceRoleKey, url, user.id, false, call.error, ms, model);
      return json({ ok: false, error: call.error }, req);
    }

    const parsed = parseModelOutput(call.text);
    if (!parsed.ok) {
      await usageRow(serviceRoleKey, url, user.id, false, 'PARSE_FAILED', ms, model);
      return json({ ok: false, error: 'PARSE_FAILED' }, req);
    }

    // MYT today for date validation
    const myt = new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 10);
    const suggestion = normaliseSuggestion(parsed.data, myt);

    await usageRow(serviceRoleKey, url, user.id, true, null, ms, model);
    return json({ ok: true, data: suggestion }, req);
  } catch (e) {
    // unexpected crash → 500; never log image or reply content
    console.error(`read-receipt ${requestId} unexpected:`, e instanceof Error ? e.message : e);
    return json({ ok: false, error: 'UPSTREAM' }, req, 500);
  }

  async function usageRow(
    serviceKey: string | undefined,
    url: string,
    userId: string,
    ok: boolean,
    error: string | null,
    ms: number,
    model: string,
  ): Promise<void> {
    if (!serviceKey) return;
    const admin = createClient(url, serviceKey);
    await logUsage(admin, {
      userId,
      ok,
      error,
      ms,
      promptVersion: PROMPT_VERSION,
      model,
    });
  }
}

// Deno adapter: register envGet + start the server when running under Deno.
// (The AWS build never executes this branch; it imports handlerMain.)
// Declared loosely so TypeScript in Node (where `Deno` is unknown) still compiles.
const denoGlobal = (
  globalThis as unknown as {
    Deno?: { env: { get(n: string): string | undefined }; serve?: (h: (req: Request) => Promise<Response>) => void };
  }
).Deno;
if (denoGlobal?.serve) {
  (globalThis as unknown as { envGet: (n: string) => string | undefined }).envGet = (n) =>
    denoGlobal.env.get(n);
  denoGlobal.serve(async (req: Request) => handlerMain(req));
}
