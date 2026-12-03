// L4 · gateway — FUNC-033 handleReadReceipt (§8.8.5). Deno edge function.
// POST/OPTIONS only, CORS from ALLOWED_ORIGINS, JWT auth, size and magic-byte
// checks, policy gate, ILMU call (or mock), parse, normalise, usage log.
// Expected failures return HTTP 200 with { ok:false, error }; only unexpected
// crashes return 500. The raw model text never reaches the browser.

import { createClient } from '@supabase/supabase-js';
import { checkAiPolicy, finaliseUsage } from '../_shared/policy.ts';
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

// FQ-061 / §8.9 check 1: echo the request's Origin ONLY when it is in
// ALLOWED_ORIGINS; any other origin gets NO Access-Control-Allow-Origin header
// (the browser blocks the response). `Vary: Origin` keeps caches correct.
function corsHeaders(req: Request): Record<string, string> {
  const allowed = (envGet('ALLOWED_ORIGINS') ?? 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  const origin = req.headers.get('Origin') ?? '';
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
  if (origin && allowed.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  return headers;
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
    // FQ-061: 405 with no error code — an AUTH body would imply the method was
    // fine and only the login failed.
    return new Response(JSON.stringify({ ok: false, error: 'METHOD_NOT_ALLOWED' }), {
      status: 405,
      headers: { ...corsHeaders(req), 'Content-Type': 'application/json' },
    });
  }

  const started = Date.now();
  const requestId = crypto.randomUUID();
  // FQ-049: one reservation row per request once past auth (§8.8.6 "every read
  // is logged"). Requests refused after auth (TOO_LARGE, BAD_IMAGE) also get a
  // row with their code. A crash finalises the row with error='CRASH'.
  let serviceRoleKey: string | undefined;
  let url = '';
  let userId = '';
  let reservationId: string | null = null;
  let model = '';

  // Finalise exactly once. Called in every exit path after the reservation and
  // in the catch below (CRASH), so a failure after a paid ILMU call still counts.
  // FQ-049 rework: returns the promise so every exit path can AWAIT it — a
  // fire-and-forget finalise can be dropped by a serverless runtime after the
  // response, losing the usage row (REQ-057 "every read is logged").
  const finaliseOnce = (ok: boolean, error: string | null): Promise<void> => {
    const id = reservationId;
    reservationId = null;
    if (!id || !serviceRoleKey) return Promise.resolve();
    const ms = Date.now() - started;
    const admin = createClient(url, serviceRoleKey);
    return finaliseUsage(admin, id, {
      ok,
      error,
      ms,
      promptVersion: PROMPT_VERSION,
      model,
    }).catch((e: unknown) => {
      console.error(
        `read-receipt ${requestId} usage finalise failed:`,
        e instanceof Error ? e.message : e,
      );
    });
  };

  try {
    // 2) auth: Supabase client with the request's Authorization header
    url = envGet('SUPABASE_URL') ?? '';
    const anonKey = envGet('SUPABASE_ANON_KEY') ?? '';
    serviceRoleKey = envGet('SUPABASE_SERVICE_ROLE_KEY');
    const authHeader = req.headers.get('Authorization') ?? '';
    const authed = createClient(url, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await authed.auth.getUser();
    if (userErr || !userData?.user) {
      return json({ ok: false, error: 'AUTH' }, req);
    }
    const user = userData.user;
    userId = user.id;
    const isAnonymous = user.is_anonymous ?? false;
    model = envGet('ILMU_MODEL') ?? 'ilmu-vision-v1.3';

    // FQ-049 rework: reserve BEFORE the image checks, so TOO_LARGE / BAD_IMAGE
    // also get a usage row (§8.8.6: all outcomes count). The policy stage then
    // only checks the kill switch and consent.
    if (serviceRoleKey) {
      const admin = createClient(url, serviceRoleKey);
      const { data: rid, error: reserveErr } = await admin.rpc('ai_reserve_call', {
        p_user: userId,
        p_is_anon: isAnonymous,
      });
      if (reserveErr) {
        // FQ-048: a broken DB fails closed.
        return json({ ok: false, error: 'DISABLED' }, req);
      }
      reservationId = rid ?? null;
    }

    // 3) body checks (refused after auth → their own usage row, FQ-049)
    let body: { image?: string; mime?: string; clientRequestId?: string };
    try {
      body = await req.json();
    } catch {
      await finaliseOnce(false, 'BAD_IMAGE');
      return json({ ok: false, error: 'BAD_IMAGE' }, req);
    }
    const mime = body.mime ?? 'image/jpeg';
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime)) {
      await finaliseOnce(false, 'BAD_IMAGE');
      return json({ ok: false, error: 'BAD_IMAGE' }, req);
    }
    const imageB64 = body.image ?? '';
    if (typeof imageB64 !== 'string' || imageB64 === '') {
      await finaliseOnce(false, 'BAD_IMAGE');
      return json({ ok: false, error: 'BAD_IMAGE' }, req);
    }

    let bytes: Uint8Array;
    try {
      const bin = atob(imageB64);
      bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    } catch {
      await finaliseOnce(false, 'BAD_IMAGE');
      return json({ ok: false, error: 'BAD_IMAGE' }, req);
    }
    if (bytes.length > MAX_BYTES) {
      await finaliseOnce(false, 'TOO_LARGE');
      return json({ ok: false, error: 'TOO_LARGE' }, req);
    }
    // magic bytes
    const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
    const isWebp =
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
    if (!isJpeg && !isPng && !isWebp) {
      await finaliseOnce(false, 'BAD_IMAGE');
      return json({ ok: false, error: 'BAD_IMAGE' }, req);
    }

    // 4) policy: kill switch, consent, race-safe reservation (FQ-048/049).
    //    NO_AI_CONSENT and LIMIT get their own reservation row inside the policy
    //    (reserve happens before the limit decision); a refused request here has
    //    already consumed a row when the DB said so, so nothing extra to log.
    const policy = await checkAiPolicy({
      url,
      anonKey,
      userJwt: authHeader.replace('Bearer ', ''),
      userId,
      isAnonymous,
      aiEnabled: envGet('AI_ENABLED') === 'true',
      serviceRoleKey,
      alreadyReserved: reservationId !== null, // FQ-049 rework: reserved above
    });
    if (!policy.ok) {
      // NO_AI_CONSENT: the reservation row from step 2.5 is finalised with the code.
      if (policy.error === 'NO_AI_CONSENT') {
        await finaliseOnce(false, 'NO_AI_CONSENT');
      } else if (policy.error === 'LIMIT') {
        await finaliseOnce(false, 'LIMIT');
      }
      return json({ ok: false, error: policy.error }, req);
    }
    // FQ-049 rework: only adopt a reservation id the policy CREATED itself
    // (unreserved path). Never overwrite the gateway's own reservation id.
    if (policy.reservationId && reservationId === null) {
      reservationId = policy.reservationId;
    }

    // 5) provider call (mock when ILMU_MOCK=1)
    const mock = envGet('ILMU_MOCK') === '1';
    const call = await callIlmu({
      imageB64,
      mime,
      apiKey: envGet('ILMU_API_KEY') ?? '',
      apiUrl: envGet('ILMU_API_URL') ?? '',
      model,
      timeoutMs: Number(envGet('ILMU_TIMEOUT_MS') ?? 20000),
      mock,
    });

    const ms = Date.now() - started;

    // 6) parse + normalise
    if (!call.ok) {
      await finaliseOnce(false, call.error);
      return json({ ok: false, error: call.error }, req);
    }

    const parsed = parseModelOutput(call.text);
    if (!parsed.ok) {
      await finaliseOnce(false, 'PARSE_FAILED');
      return json({ ok: false, error: 'PARSE_FAILED' }, req);
    }

    // MYT today for date validation
    const myt = new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 10);
    const suggestion = normaliseSuggestion(parsed.data, myt);

    await finaliseOnce(true, null);
    return json({ ok: true, data: suggestion }, req);
  } catch (e) {
    // unexpected crash → 500; never log image or reply content.
    // FQ-049: the reservation row is finalised as CRASH (a crash after a paid
    // ILMU call still counts).
    console.error(`read-receipt ${requestId} unexpected:`, e instanceof Error ? e.message : e);
    if (reservationId) await finaliseOnce(false, 'CRASH');
    return json({ ok: false, error: 'UPSTREAM' }, req, 500);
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
