# AWS Lambda · read-receipt (TASK-051/FQ-036)

The AI receipt-reading gateway as an AWS Lambda. The logic is shared with the
Supabase Edge Function (`supabase/functions/read-receipt/index.ts`); this
directory only holds the Lambda adapter and its build.

> **Not deployed yet.** This code was written and unit-tested (payload v2,
> mocked gateway); the deploy is Ming Yau's step (see HANDOVER.md §10).

## Build

```bash
npm run build:lambda
```

Bundles `handler.ts` + the shared layers into `aws/read-receipt/index.cjs`
(CommonJS, Node 18+ target). The `.cjs` extension is deliberate: the app
package.json has `"type": "module"`, so a plain `index.js` CommonJS file would
be misread as ESM on AWS. The bundle is generated — do not edit or commit it
(it is git-ignored).

## Package and deploy (when ready)

1. `npm run build:lambda`
2. Zip **only the bundle file** — the zip must contain a single entry:
   `index.cjs` (not the folder):

   ```bash
   cd aws/read-receipt
   # Windows PowerShell: Compress-Archive -Path index.cjs -DestinationPath lambda.zip -Force
   # Git Bash:            zip lambda.zip index.cjs
   ```

   Do **not** zip the whole `app/` directory — the parent `package.json` has
   `"type": "module"` and would break the CommonJS bundle.

3. AWS Console → Lambda → Create function:
   - Runtime: **Node.js 22** (or 18+)
   - Handler: **`index.handler`** (file `index.cjs`, export `handler`)
   - Upload the zip from step 2.
4. Environment variables (Configuration → Environment variables):
   - `SUPABASE_URL`, `SUPABASE_ANON_KEY` — the hosted Supabase project
   - `AI_ENABLED=true` — kill switch
   - `ILMU_API_URL=https://api.ilmu.ai/v1/chat/completions` — full endpoint
   - `ILMU_MODEL=ilmu-vision-v1.3`, `ILMU_TIMEOUT_MS=20000`
   - `ALLOWED_ORIGINS=https://<amplify-app>.amplifyapp.com` (comma-separated)
   - `ILMU_MOCK=0` (real ILMU calls in production)
   - `SECRET_ID=resitku/ai` (required in production — see below)

   **Which settings live where (FQ-105):** with `SECRET_ID` set, only
   `ILMU_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are read from the secret,
   and never from plain env vars (FQ-069). Every other setting above is read
   from the Lambda environment variables. If the secret JSON also contains a
   non-secret name (e.g. `ALLOWED_ORIGINS`), the secret's value wins, so keep
   each setting in one place.
5. Secrets Manager (recommended, FQ-035):
   - Create secret `resitku/ai` with JSON keys
     `ILMU_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY`.
   - Set `SECRET_ID=resitku/ai` (done in step 4). The Lambda loads it once
     per cold start; plain env vars are then unnecessary for those two keys.
   - The execution role needs `secretsmanager:GetSecretValue` on the secret.
6. Function URL (Configuration → Function URL):
   - Auth type: NONE (the gateway checks the Supabase JWT itself).
   - **CORS: OFF in the Function URL settings** — the gateway emits its own
     `Access-Control-Allow-Origin` (echo of allowed origins) and answers the
     OPTIONS preflight itself.
7. Lambda configuration per §8.9 (user_preview.md):
   - Architecture: **arm64**; Memory: **512 MB**; Timeout: **30 s**
   - Reserved concurrency: **5** (AI cost cap, ISS-043 relies on it)
   - Log retention: **7 days** (CloudWatch log group setting)
   - IAM execution role: limited to `secretsmanager:GetSecretValue` on the
     `resitku/ai` secret ARN (and the basic Lambda execution policy)
   - AWS Budgets alert on the account (Ming Yau)
8. To switch the app to the Lambda: set `VITE_AI_URL=<function-url>` in the
   Amplify env vars and redeploy (`src/api/ai.ts` routes to it when set).

## Logging

One content-free line per request: `read-receipt id=<uuid> status=<code>
error=<code|-> ms=<n>` — no image, no reply text, no secrets. A secret-load
failure answers JSON 500 with CORS headers (`error: 'DISABLED'`).

## Local test

The handler is unit-tested in `src/tests/lambda-handler.test.ts` (payload
format 2.0 OPTIONS/POST with a mocked gateway). No AWS account needed.
