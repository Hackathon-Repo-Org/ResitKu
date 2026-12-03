// FQ-034 · the Lambda handler must accept Function URL payload format 2.0
// (method in requestContext.http, path in rawPath, real headers for OPTIONS).
// Calls handler() with a v2 OPTIONS and a v2 POST event. The gateway mock
// records the Request it received so we can assert method, path and Origin.

import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock the gateway BEFORE the handler lazily imports it.
vi.mock('../../supabase/functions/read-receipt/index.ts', () => ({
  handlerMain: vi.fn(async (req: Request) => {
    captured = req;
    return new Response(JSON.stringify({ ok: false, error: 'AUTH' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': 'http://localhost:5173' },
    });
  }),
}));

let captured: Request | null = null;

import { handler } from '../../aws/read-receipt/handler';

type JsonResult = { statusCode: number; headers?: Record<string, string>; body?: string };
const asJson = (r: unknown): JsonResult => r as JsonResult;

const context = { callbackWaitsForEmptyEventLoop: false } as never;

function v2Event(overrides: Record<string, unknown>): Record<string, unknown> {
  return {
    version: '2.0',
    routeKey: 'ANY /read-receipt',
    rawPath: '/read-receipt',
    rawQueryString: '',
    headers: { 'content-type': 'application/json', host: 'abc.lambda-url.ap-southeast-1.on.aws' },
    requestContext: {
      http: { method: 'POST', path: '/read-receipt', protocol: 'HTTP/1.1' },
      domainName: 'abc.lambda-url.ap-southeast-1.on.aws',
    },
    body: '',
    isBase64Encoded: false,
    ...overrides,
  };
}

beforeEach(() => {
  captured = null;
});

describe('FQ-034: Lambda handler accepts Function URL payload v2', () => {
  it('v2 OPTIONS: gateway sees method OPTIONS and the real Origin header', async () => {
    const event = v2Event({
      requestContext: { http: { method: 'OPTIONS', path: '/read-receipt' } },
      headers: { origin: 'http://localhost:5173', host: 'abc.lambda-url.ap-southeast-1.on.aws' },
      rawPath: '/read-receipt',
    });
    const res = asJson(await handler(event as never, context));
    expect(res.statusCode).toBe(200);
    expect(captured).not.toBeNull();
    expect(captured!.method).toBe('OPTIONS');
    expect(captured!.headers.get('origin')).toBe('http://localhost:5173');
    // CORS headers pass through to the Lambda result
    expect(res.headers?.['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  it('v2 POST: gateway sees method POST, rawPath, body and auth header', async () => {
    const event = v2Event({
      requestContext: { http: { method: 'POST', path: '/read-receipt' } },
      headers: {
        'content-type': 'application/json',
        authorization: 'Bearer test-token',
        host: 'abc.lambda-url.ap-southeast-1.on.aws',
      },
      body: JSON.stringify({ image: 'aGk=', mime: 'image/jpeg', clientRequestId: 'c1' }),
      isBase64Encoded: false,
    });
    const res = asJson(await handler(event as never, context));
    expect(res.statusCode).toBe(200);
    expect(captured).not.toBeNull();
    expect(captured!.method).toBe('POST');
    expect(captured!.url).toContain('/read-receipt');
    expect(captured!.headers.get('authorization')).toBe('Bearer test-token');
    const body = await captured!.text();
    expect(body).toContain('clientRequestId');
    // result body is the gateway's JSON
    expect(String(res.body)).toContain('"error":"AUTH"');
  });

  it('v2 POST with base64 body: decoded before the gateway sees it', async () => {
    const event = v2Event({
      body: Buffer.from('{"image":"aGk="}').toString('base64'),
      isBase64Encoded: true,
    });
    await handler(event as never, context);
    expect(captured).not.toBeNull();
    const body = await captured!.text();
    expect(body).toContain('aGk=');
  });
});
