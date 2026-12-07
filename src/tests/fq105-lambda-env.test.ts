// FQ-105 · with SECRET_ID set, only ILMU_API_KEY and SUPABASE_SERVICE_ROLE_KEY
// are secret-only; every other setting (SUPABASE_URL, ALLOWED_ORIGINS, …) is
// read from the plain Lambda environment. Before the fix, every name missing
// from the secret was undefined ("supabaseUrl is required", 500 UPSTREAM and
// no CORS header on the live Lambda).

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let secretJson: Record<string, string> = {};

vi.mock('@aws-sdk/client-secrets-manager', () => ({
  SecretsManagerClient: class {
    async send() {
      return { SecretString: JSON.stringify(secretJson) };
    }
  },
  GetSecretValueCommand: class {
    input: unknown;
    constructor(input: unknown) {
      this.input = input;
    }
  },
}));

const envGet = (n: string) =>
  (globalThis as unknown as { envGet: (n: string) => string | undefined }).envGet(n);

/** Fresh handler module (empty secret cache) with the given secret JSON. */
async function loadHandler(secret: Record<string, string>) {
  secretJson = secret;
  vi.resetModules();
  const mod = await import('../../aws/read-receipt/handler');
  await mod.loadSecrets();
  return mod;
}

beforeEach(() => {
  vi.stubEnv('SECRET_ID', 'resitku/ai');
  vi.stubEnv('SUPABASE_URL', 'https://example.supabase.co');
  vi.stubEnv('SUPABASE_ANON_KEY', 'anon-from-env');
  vi.stubEnv('ALLOWED_ORIGINS', 'https://main.example.amplifyapp.com');
  vi.stubEnv('AI_ENABLED', 'true');
  vi.stubEnv('ILMU_MODEL', 'ilmu-vision-v1.3');
  // stale plain-env copies of the secret names must be ignored
  vi.stubEnv('ILMU_API_KEY', 'stale-env-ilmu');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'stale-env-sr');
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('FQ-105: Lambda settings in secret mode', () => {
  it('non-secret settings come from process.env when only the two keys are in the secret', async () => {
    await loadHandler({ ILMU_API_KEY: 'from-secret-ilmu', SUPABASE_SERVICE_ROLE_KEY: 'from-secret-sr' });
    expect(envGet('SUPABASE_URL')).toBe('https://example.supabase.co');
    expect(envGet('SUPABASE_ANON_KEY')).toBe('anon-from-env');
    expect(envGet('ALLOWED_ORIGINS')).toBe('https://main.example.amplifyapp.com');
    expect(envGet('AI_ENABLED')).toBe('true');
    expect(envGet('ILMU_MODEL')).toBe('ilmu-vision-v1.3');
  });

  it('secret names come from the secret, never from a stale env copy (FQ-069 kept)', async () => {
    await loadHandler({ ILMU_API_KEY: 'from-secret-ilmu', SUPABASE_SERVICE_ROLE_KEY: 'from-secret-sr' });
    expect(envGet('ILMU_API_KEY')).toBe('from-secret-ilmu');
    expect(envGet('SUPABASE_SERVICE_ROLE_KEY')).toBe('from-secret-sr');
  });

  it('a secret name missing from the secret is undefined, not the env value', async () => {
    await loadHandler({ SUPABASE_SERVICE_ROLE_KEY: 'from-secret-sr' });
    expect(envGet('ILMU_API_KEY')).toBeUndefined();
    expect(envGet('SUPABASE_URL')).toBe('https://example.supabase.co');
  });

  it('a non-secret value placed in the secret takes precedence over env', async () => {
    await loadHandler({
      ILMU_API_KEY: 'k',
      SUPABASE_SERVICE_ROLE_KEY: 's',
      ALLOWED_ORIGINS: 'https://from-secret.example',
    });
    expect(envGet('ALLOWED_ORIGINS')).toBe('https://from-secret.example');
  });

  it('without SECRET_ID every name comes from process.env (local runs)', async () => {
    vi.stubEnv('SECRET_ID', '');
    await loadHandler({});
    expect(envGet('ILMU_API_KEY')).toBe('stale-env-ilmu');
    expect(envGet('SUPABASE_URL')).toBe('https://example.supabase.co');
  });
});
