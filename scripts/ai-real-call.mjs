// FQ-029: one real ILMU call to confirm the request format.
// Key stays in the git-ignored supabase/functions/.env — nothing printed.
// Usage: node scripts/ai-real-call.mjs [base64|url]
import { readFileSync } from 'node:fs';

const env = readFileSync('supabase/functions/.env', 'utf-8');
const get = (k) => env.match(new RegExp(`^${k}=(.*)$`, 'm'))?.[1]?.trim() ?? '';

const apiKey = get('ILMU_API_KEY');
const apiUrl = (get('ILMU_API_URL') || 'https://api.ilmu.ai/v1').replace(/\/$/, '');
const model = get('ILMU_MODEL') || 'ilmu-vision-v1.3';
const mode = process.argv[2] ?? 'base64';

if (!apiKey) {
  console.log('NO_KEY');
  process.exit(0);
}

// one small made-up receipt image, compressed like FUNC-006 would
const jpg = readFileSync('ai-eval/receipts/r01.jpg');
const b64 = jpg.toString('base64');

const body = {
  model,
  temperature: 0,
  max_tokens: 400,
  messages: [
    { role: 'system', content: 'You read Malaysian supplier receipts. Reply with JSON only.' },
    {
      role: 'user',
      content: [
        { type: 'text', text: 'Extract: supplier, date (YYYY-MM-DD), total, tax, category (bahan_mentah|pembungkusan|lain_lain|null), items_sum. Reply as JSON.' },
        { type: 'image_url', image_url: { url: mode === 'url' ? `${get('TEST_SIGNED_URL')}` : `data:image/jpeg;base64,${b64}` } },
      ],
    },
  ],
};

const started = Date.now();
try {
  const res = await fetch(`${apiUrl}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(25000),
  });
  const ms = Date.now() - started;
  console.log(`mode=${mode} status=${res.status} ms=${ms}`);
  if (res.ok) {
    const json = await res.json();
    const text = json?.choices?.[0]?.message?.content;
    console.log('reply:', typeof text === 'string' ? text.slice(0, 300) : JSON.stringify(json).slice(0, 300));
  } else {
    const errText = await res.text();
    console.log('error body:', errText.slice(0, 300));
  }
} catch (e) {
  console.log(`mode=${mode} FAILED: ${e.message}`);
}
