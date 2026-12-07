// TASK-051 · AWS Lambda adapter for the read-receipt gateway (L4).
// Code only — NOT deployed. The shared gateway lives in
// supabase/functions/read-receipt/index.ts as handlerMain(); this file:
//   1. installs a global envGet backed by process.env (and, when SECRET_ID is
//      set, AWS Secrets Manager — see FQ-035),
//   2. exports a Lambda-compatible handler for Function URLs, which send
//      payload format 2.0 (FQ-034): method in requestContext.http, path in
//      rawPath, and the Origin header must survive the OPTIONS preflight,
//   3. keeps CORS identical (the gateway echoes allowed Origins).
// The bundler (scripts/build-lambda.mjs) resolves '@supabase/supabase-js'
// from node_modules and bundles everything into aws/read-receipt/index.js.

import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2, Context } from 'aws-lambda';
import { GetSecretValueCommand, SecretsManagerClient } from '@aws-sdk/client-secrets-manager';
import * as crypto from 'node:crypto';

// envGet must be installed BEFORE the gateway is imported (it reads lazily).
// FQ-035: with SECRET_ID set, the ILMU key and service-role key come from
// Secrets Manager (secret `resitku/ai`, JSON keys: ILMU_API_KEY,
// SUPABASE_SERVICE_ROLE_KEY), read once per cold start and cached.
// Without SECRET_ID (local runs), plain process.env is used.
const secretsCache = new Map<string, string>();
// FQ-069: remember whether SECRET_ID is set — with it set, the SECRET names
// below are NOT read from plain process.env (a stale/missing key must not
// silently fall back).
let secretMode = false;

// FQ-105: only these two names are secret-only. Every other setting
// (SUPABASE_URL, SUPABASE_ANON_KEY, ALLOWED_ORIGINS, AI_ENABLED, ILMU_API_URL,
// ILMU_MODEL, ILMU_TIMEOUT_MS, ILMU_MOCK) is a plain Lambda environment
// variable; a value present in the secret JSON still takes precedence.
export const SECRET_ONLY_NAMES: ReadonlySet<string> = new Set(['ILMU_API_KEY', 'SUPABASE_SERVICE_ROLE_KEY']);

export function loadFromEnv(n: string): string | undefined {
  const cached = secretsCache.get(n);
  if (cached !== undefined) return cached;
  // FQ-069: in secret mode the secret names come from Secrets Manager only.
  if (secretMode && SECRET_ONLY_NAMES.has(n)) return undefined;
  return process.env[n];
}

(globalThis as unknown as { envGet: (n: string) => string | undefined }).envGet = (n) =>
  loadFromEnv(n);

/** Cold start: fetch the secret JSON once and merge it into the env view. */
export async function loadSecrets(): Promise<void> {
  const secretId = process.env.SECRET_ID;
  if (!secretId) return;
  secretMode = true;
  if (secretsCache.size > 0) return;
  try {
    const client = new SecretsManagerClient({});
    const res = await client.send(new GetSecretValueCommand({ SecretId: secretId }));
    if (res.SecretString) {
      const parsed = JSON.parse(res.SecretString) as Record<string, string>;
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === 'string') secretsCache.set(k, v);
      }
    }
  } catch (e) {
    // Never log secret content — id and error name only.
    console.log(`secrets-manager ${secretId} load failed: ${e instanceof Error ? e.name : 'error'}`);
    throw e;
  }
}

// Lazy import so the envGet installation happens before the gateway module
// reads any env value (no top-level await: CJS output).
let gateway: { handlerMain: (req: Request) => Promise<Response> } | null = null;
async function getGateway() {
  if (!gateway) {
    gateway = await import('../../supabase/functions/read-receipt/index.ts');
  }
  return gateway;
}

/** Function URL payload v2: method, path and headers. */
function methodOf(event: APIGatewayProxyEventV2): string {
  return event.requestContext?.http?.method ?? 'GET';
}

function pathOf(event: APIGatewayProxyEventV2): string {
  return event.rawPath ?? '/read-receipt';
}

function headersOf(event: APIGatewayProxyEventV2): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(event.headers ?? {})) {
    if (typeof v === 'string') out[k.toLowerCase()] = v;
  }
  return out;
}

export async function handler(
  event: APIGatewayProxyEventV2,
  _context: Context,
): Promise<APIGatewayProxyResultV2> {
  const method = methodOf(event);
  const headers = headersOf(event);
  const origin = `https://${headers['host'] ?? 'lambda.internal'}`;
  try {
    await loadSecrets(); // FQ-035: no-op unless SECRET_ID is set
  } catch {
    // FQ-069: a secret-load failure must answer as JSON 500 WITH CORS headers,
    // not escape as a bare 502 from the Function URL.
    console.log('read-receipt secret load failed (details suppressed)');
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        Vary: 'Origin',
      },
      body: JSON.stringify({ ok: false, error: 'DISABLED' }),
    };
  }

  // OPTIONS preflight: pass the REAL headers (incl. Origin) so the gateway's
  // CORS echo works (FQ-034 — the old adapter dropped them).
  if (method === 'OPTIONS') {
    const { handlerMain } = await getGateway();
    const res = await handlerMain(
      new Request(new URL(pathOf(event), origin).toString(), {
        method: 'OPTIONS',
        headers,
      }),
    );
    return toResult(res);
  }

  // Body: v2 events carry a base64-or-text string like v1.
  const isBase64 = event.isBase64Encoded ?? false;
  const bodyBuffer = event.body
    ? Buffer.from(event.body, isBase64 ? 'base64' : 'utf-8')
    : undefined;

  const req = new Request(new URL(pathOf(event), origin).toString(), {
    method,
    headers,
    body: ['POST', 'PUT', 'PATCH'].includes(method) ? bodyBuffer : undefined,
  });

  const { handlerMain } = await getGateway();
  const started = Date.now();
  const res = await handlerMain(req);
  const result: APIGatewayProxyResultV2 = await toResult(res);
  // FQ-069: one content-free log line per request (id, status, error code, ms).
  let errorCode = '-';
  const flat = result as FlatResult;
  try {
    const parsed = JSON.parse(flat.body) as { error?: string };
    if (parsed?.error) errorCode = parsed.error;
  } catch {
    // non-JSON body (OPTIONS 'ok') — leave '-'
  }
  console.log(
    `read-receipt id=${requestIdOf(event)} status=${flat.statusCode} error=${errorCode} ms=${Date.now() - started}`,
  );
  return result;
}

// The gateway does not echo a request id back; derive one per invocation for
// correlation with CloudWatch (content-free).
function requestIdOf(_event: APIGatewayProxyEventV2): string {
  return crypto.randomUUID();
}

type FlatResult = {
  statusCode: number;
  headers: Record<string, string>;
  isBase64Encoded: boolean;
  body: string;
};

async function toResult(res: Response): Promise<FlatResult> {
  const headers: Record<string, string> = {};
  res.headers.forEach((value, key) => {
    headers[key] = value;
  });
  const body = await res.text();
  return {
    statusCode: res.status,
    headers,
    isBase64Encoded: false,
    body,
  };
}
