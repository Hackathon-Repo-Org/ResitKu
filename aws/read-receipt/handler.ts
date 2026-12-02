// TASK-051 · AWS Lambda adapter for the read-receipt gateway (L4).
// Code only — NOT deployed. The shared gateway lives in
// supabase/functions/read-receipt/index.ts as handlerMain(); this file:
//   1. installs a global envGet backed by process.env,
//   2. exports a Lambda-compatible handler (API Gateway proxy event),
//   3. keeps CORS identical (the gateway already echoes allowed Origins).
// The bundler (scripts/build-lambda.mjs) resolves '@supabase/supabase-js'
// from node_modules and bundles everything into aws/read-receipt/index.js.

import type { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from 'aws-lambda';

// Install envGet BEFORE importing the gateway (which reads it lazily).
(globalThis as unknown as { envGet: (n: string) => string | undefined }).envGet = (n) =>
  process.env[n];

// Lazy import so the envGet installation happens before the gateway module
// reads any env value (no top-level await: CJS output).
let gateway: { handlerMain: (req: Request) => Promise<Response> } | null = null;
async function getGateway() {
  if (!gateway) {
    gateway = await import('../../supabase/functions/read-receipt/index.ts');
  }
  return gateway;
}

export async function handler(
  event: APIGatewayProxyEvent,
  _context: Context,
): Promise<APIGatewayProxyResult> {
  // OPTIONS preflight
  if (event.httpMethod === 'OPTIONS') {
    const { handlerMain } = await getGateway();
    const res = await handlerMain(new Request('http://lambda/options', { method: 'OPTIONS' }));
    return toResult(res);
  }

  // Reconstruct the Request: API Gateway gives us the body as a base64-or-text string.
  const isBase64 = event.isBase64Encoded ?? false;
  const bodyBuffer = event.body
    ? Buffer.from(event.body, isBase64 ? 'base64' : 'utf-8')
    : Buffer.alloc(0);

  const url = new URL(
    event.path ?? '/read-receipt',
    `https://${event.headers?.['host'] ?? 'lambda.internal'}`,
  );
  const req = new Request(url.toString(), {
    method: event.httpMethod,
    headers: Object.entries(event.headers ?? {})
      // API Gateway headers are lowercase; drop undefined/empty values
      .filter(([, v]) => typeof v === 'string')
      .map(([k, v]) => [k, v as string] as [string, string]),
    body: ['POST', 'PUT', 'PATCH'].includes(event.httpMethod) ? bodyBuffer : undefined,
  });

  const { handlerMain } = await getGateway();
  const res = await handlerMain(req);
  return toResult(res);
}

async function toResult(res: Response): Promise<APIGatewayProxyResult> {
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
