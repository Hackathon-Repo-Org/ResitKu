// Throwaway mock Supabase (GoTrue + PostgREST) for visual layout checks only.
import http from 'node:http';

const USER = {
  id: 'u-demo-1',
  aud: 'authenticated',
  role: 'authenticated',
  email: '',
  is_anonymous: true,
  app_metadata: { provider: 'email' },
  user_metadata: {},
  created_at: '2026-12-05T00:00:00Z',
};

const session = () => ({
  access_token: 'mock-access-token',
  token_type: 'bearer',
  expires_in: 3600 * 24 * 365,
  expires_at: Math.floor(Date.now() / 1000) + 3600 * 24 * 365,
  refresh_token: 'mock-refresh-token',
  user: USER,
});

const json = (res, code, body, extra = {}) => {
  const payload = typeof body === 'string' ? body : JSON.stringify(body);
  res.writeHead(code, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': '*',
    'Access-Control-Allow-Methods': '*',
    'Content-Profile': 'public',
    ...extra,
  });
  res.end(payload);
};

http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  const p = u.pathname;
  if (req.method === 'OPTIONS') return json(res, 200, {});
  if (p.endsWith('/auth/v1/signup') || p.endsWith('/auth/v1/token'))
    return json(res, 200, { ...session(), command: 'mock' });
  if (p.includes('/auth/v1/')) return json(res, 200, session());
  if (p.startsWith('/rest/v1/app_config'))
    return json(res, 200, [{ key: 'notice_version', value: '2' }]);
  if (p.startsWith('/rest/v1/consents')) {
    if (req.method === 'POST') return json(res, 201, []);
    return json(res, 200, [{ choice: 'agree', created_at: new Date().toISOString() }]);
  }
  if (p.startsWith('/rest/v1/receipts') || p.startsWith('/rest/v1/sales') ||
      p.startsWith('/rest/v1/desserts') || p.startsWith('/rest/v1/profiles') ||
      p.startsWith('/rest/v1/data_requests') || p.startsWith('/rest/v1/ai_usage'))
    return json(res, 200, [], { 'Content-Range': '*/0' });
  if (p.startsWith('/rest/v1/rpc/')) return json(res, 200, 'OK');
  if (p.startsWith('/rest/v1/')) return json(res, 200, []);
  return json(res, 404, { message: 'not mocked' });
}).listen(54321, () => console.log('mock supabase on :54321'));
