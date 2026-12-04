// FQ-076 · shared helper for the local-stack test files: mint a service_role
// JWT from Supabase's documented LOCAL dev secret (the local stack always boots
// with it; not a production secret). Used for admin cleanup (deleteUser) so
// test runs leave no accounts behind.

const LOCAL_JWT_SECRET = 'super-secret-jwt-token-with-at-least-32-characters-long';

export function mintServiceRoleJwt(): string {
  const b64 = (d: string) => Buffer.from(d).toString('base64url');
  const header = b64(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = b64(
    JSON.stringify({
      role: 'service_role',
      iss: 'supabase-demo',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 3600,
    }),
  );
  const signed = require('node:crypto')
    .createHmac('sha256', LOCAL_JWT_SECRET)
    .update(`${header}.${payload}`)
    .digest('base64url');
  return `${header}.${payload}.${signed}`;
}
