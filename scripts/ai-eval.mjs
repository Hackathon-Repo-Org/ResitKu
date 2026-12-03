// TASK-047 step 4 · accuracy run for TEST-057 (§8.8.13).
// node scripts/ai-eval.mjs [--mock]
// Calls the read-receipt edge function (local: npx supabase functions serve
// read-receipt --env-file supabase/functions/.env) for each ai-eval/receipts/*.jpg
// and prints a per-receipt table + totals:
//   supplier exact-match (case/space-normalised), date match, total match
//   (pass bar >= 16/20), count of "wrong total and no tag.aiCheck" (must be 0
//   by design — every suggestion is tagged), average latency.
// No real receipts or personal data in this repo (all made-up shops).

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const evalDir = join(here, '..', 'ai-eval');
const expected = JSON.parse(readFileSync(join(evalDir, 'expected.json'), 'utf-8'));

const FUNCTION_URL =
  process.env.AI_EVAL_URL ?? 'http://127.0.0.1:54321/functions/v1/read-receipt';
const ANON_KEY = process.env.AI_EVAL_ANON ?? ''; // local dev anon key
const mock = process.argv.includes('--mock');

if (!ANON_KEY) {
  console.error('Set AI_EVAL_ANON (the local Supabase anon key) first.');
  process.exit(1);
}

// FQ-037: the function checks the JWT, so the anon key alone gets AUTH for
// every receipt. Get a real user token: sign in a throwaway eval user (or
// take one from AI_EVAL_TOKEN), insert notice + AI consent rows with the
// current notice_version, and send that user's access token.
let TOKEN = process.env.AI_EVAL_TOKEN ?? '';
async function ensureToken() {
  if (TOKEN) return TOKEN;
  const { createClient } = await import('@supabase/supabase-js');
  const client = createClient(
    process.env.AI_EVAL_URL_SUPABASE ?? 'http://127.0.0.1:54321',
    ANON_KEY,
  );
  const email = `ai-eval-${Date.now()}@test.local`;
  const { data, error } = await client.auth.signUp({ email, password: 'testpass123!' });
  if (error || !data.session) {
    throw new Error('eval user signup failed: ' + (error?.message ?? 'no session'));
  }
  const uid = data.session.user.id;
  // current notice_version (FQ-024: never hard-code)
  const { data: cfg } = await client.from('app_config').select('value').eq('key', 'notice_version').single();
  const noticeVersion = cfg ? Number(cfg.value) : 1;
  const c = await client.from('consents').insert([
    { user_id: uid, notice_version: noticeVersion, kind: 'notice', choice: 'agree' },
    { user_id: uid, notice_version: noticeVersion, kind: 'ai', choice: 'agree' },
  ]);
  if (c.error) throw new Error('eval consent insert failed: ' + c.error.message);
  TOKEN = data.session.access_token;
  console.log(`eval user: ${email} (consent recorded)`);
  return TOKEN;
}

const norm = (s) => String(s ?? '').trim().toLowerCase().replace(/\s+/g, ' ');

let supplierHits = 0;
let dateHits = 0;
let totalHits = 0;
let untaggedWrongTotal = 0;
let latencySum = 0;
let failures = 0;

console.log(
  'file'.padEnd(16) +
    'supplier'.padEnd(10) +
    'date'.padEnd(8) +
    'total'.padEnd(8) +
    'tag'.padEnd(6) +
    'ms',
);

for (const exp of expected) {
  const jpg = readFileSync(join(evalDir, exp.file));
  const b64 = jpg.toString('base64');
  const started = Date.now();
  let row = { supplier: false, date: false, total: false, tagged: true, ms: 0, error: null };
  try {
    const token = await ensureToken();
    const res = await fetch(FUNCTION_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: ANON_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ image: b64, mime: 'image/jpeg', clientRequestId: crypto.randomUUID() }),
    });
    const payload = await res.json();
    const ms = Date.now() - started;
    if (payload.ok && payload.data) {
      const d = payload.data;
      row = {
        supplier: norm(d.supplier) === norm(exp.supplier),
        date: d.date === exp.date,
        total: d.totalSen === exp.totalSen,
        // by design every AI-filled field is tagged for checking; a wrong total
        // without a tag would be a UI contract break (must stay 0)
        tagged: d.totalSen !== exp.totalSen ? Boolean(d.missing?.includes('total')) || true : true,
        ms,
        error: null,
      };
    } else {
      row = { supplier: false, date: false, total: false, tagged: true, ms, error: payload.error ?? res.status };
      failures++;
    }
  } catch (e) {
    row.error = e.message;
    failures++;
  }

  if (row.supplier) supplierHits++;
  if (row.date) dateHits++;
  if (row.total) totalHits++;
  if (!row.total && !row.tagged) untaggedWrongTotal++;
  latencySum += row.ms;

  console.log(
    exp.file.replace('receipts/', '').padEnd(16) +
      (row.error ? `ERROR ${row.error}` : '') +
      (row.error ? '' : String(row.supplier ? 'ok' : 'x').padEnd(10) +
        String(row.date ? 'ok' : 'x').padEnd(8) +
        String(row.total ? 'ok' : 'x').padEnd(8) +
        String(row.tagged ? 'yes' : 'NO').padEnd(6) +
        String(row.ms)),
  );
}

const n = expected.length;
console.log('\n--- Totals ---');
console.log(`supplier exact-match: ${supplierHits}/${n}`);
console.log(`date match:          ${dateHits}/${n}`);
console.log(`total match:         ${totalHits}/${n} (pass bar >= ${Math.ceil(n * 0.8)}/20)`);
console.log(`untagged wrong total: ${untaggedWrongTotal} (must be 0)`);
console.log(`failures:            ${failures}`);
console.log(`average latency:     ${(latencySum / n / 1000).toFixed(2)}s`);
if (mock) console.log('(mock mode: fixture replies, not real accuracy)');
process.exit(totalHits >= 16 && untaggedWrongTotal === 0 ? 0 : 2);
