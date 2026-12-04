// FQ-070 (§8.8.13): compute the SHA-256 of a test image's BYTES and print the
// mock.ts KNOWN_IMAGE_FIXTURES entry for it. Usage:
//   node scripts/mock-fixture-hash.mjs <image.jpg> <fixtureIndex>
// Then paste the printed line into supabase/functions/_shared/mock.ts
// (KNOWN_IMAGE_FIXTURES) and record the same pair in ai-eval/fixtures.json.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const [file, fixtureIndex] = process.argv.slice(2);
if (!file) {
  console.error('usage: node scripts/mock-fixture-hash.mjs <image> [fixtureIndex]');
  process.exit(1);
}
const hash = createHash('sha256').update(readFileSync(file)).digest('hex');
console.log(`sha256: ${hash}`);
if (fixtureIndex !== undefined) {
  console.log(`mock.ts entry:  '${hash}': ${fixtureIndex},`);
  console.log(`fixtures.json:  { "sha256": "${hash}", "fixture": ${fixtureIndex} }`);
}
