# ResitKu: Local development setup

This guide sets up ResitKu on your own computer, with a **local Supabase** (login, database, photo storage) running in Docker. You don't need any cloud account or real API key to develop and test. The live hackathon version runs on AWS; see `user_preview.md` §8.9.

> **Never commit or share keys.** `.env` files are ignored by Git. If you need the real ILMU key for an accuracy test, ask Ming Yau directly; don't put it in chat or in any file other than your own git-ignored `supabase/functions/.env`.

---

## 1. Install these first

| Tool | Version | Check |
|---|---|---|
| Git | any recent | `git --version` |
| Node.js | 22 or newer (team uses 24) | `node -v` |
| Docker Desktop | running (whale icon steady) | `docker info` |
| A code editor | e.g. VS Code | — |

Windows: use Git Bash or PowerShell. Docker Desktop must be **started** before step 4.

## 2. Get the code

```bash
git clone <repo URL from Ming Yau>
cd <repo>/app
npm ci
```

## 3. Create your local env files

```bash
cp .env.example .env
cp supabase/functions/.env.example supabase/functions/.env
```

Leave them as they are for now; step 5 fills in the local values.

## 4. Start the local Supabase

```bash
npx supabase start
```

The first run downloads Docker images and takes a few minutes. When it finishes, it prints the local URLs and keys. Then load the database:

```bash
npx supabase db reset
```

This applies every file in `supabase/migrations/` in order. It should end with `Finished supabase db reset`.

Useful local pages:
- Supabase Studio (browse tables, users, storage): http://127.0.0.1:54323
- Mail catcher (local emails): http://127.0.0.1:54324

## 5. Point the app at the local Supabase

Show the local keys:

```bash
npx supabase status -o env
```

Edit **`app/.env`**:

```
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_ANON_KEY=<ANON_KEY from the status output>
VITE_AI_ENABLED=true
# Leave VITE_AI_URL empty locally; the app then uses the local Supabase function.
VITE_AI_URL=
```

Edit **`app/supabase/functions/.env`**:

```
# SUPABASE_URL / SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY: leave empty.
# `supabase functions serve` provides them automatically for the local stack.
AI_ENABLED=true
ILMU_MOCK=1
ILMU_API_URL=https://api.ilmu.ai/v1/chat/completions
ILMU_MODEL=ilmu-vision-v1.3
ILMU_TIMEOUT_MS=20000
ILMU_API_KEY=
ALLOWED_ORIGINS=http://localhost:5173
```

`ILMU_MOCK=1` makes the AI return sample answers, so you need no key and nothing is charged. These local keys are Supabase's public development defaults, not real secrets, but still don't commit the files.

## 6. Run the AI function (local)

Use a second terminal:

```bash
npx supabase functions serve read-receipt --env-file supabase/functions/.env
```

Keep it running.

## 7. Run the app

Use a third terminal:

```bash
npm run dev
```

Open http://localhost:5173.

**Create a test login:** Supabase Studio → Authentication → Users → *Add user* → email + password, with "Auto confirm" ticked. Or tap **Cuba demo** on the login screen to use made-up demo data.

## 8. Run the tests

| What | Command | Needs |
|---|---|---|
| Unit tests (+ integration tests when the local stack is up) | `npm test` | Local Supabase for integration; otherwise they are skipped |
| Database tests (pgTAP) | `npx supabase test db` | Local Supabase |
| Type check + production build | `npm run build` | — |
| Code checker | `npx oxlint` | — |
| Lambda bundle (once TASK-051 is in) | `npm run build:lambda` | — |

Everything should pass before you push.

## 9. Daily start and stop

```bash
# start
npx supabase start
npx supabase functions serve read-receipt --env-file supabase/functions/.env   # terminal 2
npm run dev                                                                    # terminal 3

# stop (keeps your local data)
npx supabase stop

# wipe local data and reload migrations
npx supabase db reset
```

## 10. Working rules (from `working_list.md`)

- Pick work from `working_list.md` → **Current assignment**, in order.
- Check `progress_log.md` §4a **Fix queue** before each task and each commit.
- One commit per item, starting with its ID, e.g. `FQ-030: privacy notice v2 text`.
- After each commit, add one line to `progress_log.md` §5.
- Never add fields for IC, TIN, address, bank or buyer details. Never use the words "untung" or "profit". All UI text goes through `src/i18n`.

## 11. Common problems

| Symptom | Fix |
|---|---|
| `supabase start` fails | Start Docker Desktop and wait until it is running, then retry |
| Port 54321/54322 in use | `npx supabase stop`, or close another Supabase project, then start again |
| App shows "Tidak dapat dimuatkan" everywhere | `app/.env` URL or anon key is wrong, or the local stack is stopped |
| AI always falls back to manual | The function isn't running (step 6), `AI_ENABLED` isn't `true`, or you haven't allowed AI in the app yet |
| Login works but you're sent to the privacy notice again | Expected after a notice change: tap Setuju again |
| `npm test` shows 8 skipped | Normal when the local stack is stopped; start it to run the integration tests |
| Integration test failures after pulling | Run `npx supabase db reset` to apply new migrations |

## 12. Mock Supabase for layout checks (local only)

`scripts/mock-supabase.mjs` is a throwaway mock of GoTrue + PostgREST for
**visual layout checks only** — no real data, no RLS, no security. Run it
only when you need to check layouts without Docker:

```bash
node scripts/mock-supabase.mjs   # listens on :54321, accepts everything
```

It sets `Access-Control-Allow-Origin: *` and returns fake data for every
endpoint. **Never use it in a build, test run or deploy** — stop it before
running the real local stack or the integration tests (both use port 54321).

## 13. Deploying (not part of local setup)

The live version is set up by Ming Yau on AWS (Amplify + Lambda + Secrets Manager) with a hosted Supabase project. See `user_preview.md` §8.9 and `docs/production-setup.md`.
