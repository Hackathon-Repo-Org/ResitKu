# ResitKu — Handover (TASK-054)

Welcome! This document gets you productive on ResitKu without asking anyone.
Plain language, no secrets, no personal emails. Last updated: 3 Dec 2026.

## 1. What ResitKu is

ResitKu is a mobile-first web app for one real user: a home dessert seller in
Malaysia who keeps business records on paper. She photographs supplier
receipts, records sales by tapping saved desserts, and sees today's and this
week's totals — honestly, with "saved" only shown after the server confirms.
An optional AI feature (ILMU by YTL AI Labs) reads receipt photos and suggests
the supplier, date and total; she checks everything before saving. It is built
for the Ilmucode Jom Bina Hackathon (submission planned 8 Dec 2026, live until
14 Dec).

## 2. Status at hand-off

**Done and verified locally:** the full v1 — login, versioned privacy notice,
receipt capture (photo + EXIF strip + compression), manual entry, duplicate
warning, find/edit/delete, quick sale by item, daily-total mode, dessert list,
records (today/week/month), sales resit (R-0001 numbering), judge demo
(isolated, resettable), BM/EN language switch, in-app deletion request, the
whole AI pipeline (edge function + Lambda variant, mock mode + one confirmed
real ILMU call with base64 images). AI accuracy on the 20-receipt eval set:
supplier 19/20, date 20/20, total 20/20.

**Team round (FQ-076–094, merged via PRs #2–#4):** account page S16,
best sellers, spending by category, period navigation and CSV export on S11,
search filters/sort on S07, forgot/reset password (S17/S18), public sign-up
(S19, FEAT-029/030).

**Responsive UI (5 Dec, 13 commits on main):** breakpoints, desktop Sidebar,
useIsDesktop, split view on S05, grids on S03/S07/S10, sale summary on S09,
one LangSwitch everywhere; see docs/ui-responsive-spec.md.

**Intro and guide (6 Dec, FEAT-031/032):** welcome screen S20 (/welcome) for
logged-out visitors — first screen from "/" and after logout, never shown
logged-in; user guide S21 (/guide, 8 sections) reachable from the Home
header and the Sidebar; first-run tour on Home (once per user, dismissible).

Tests: 280 Vitest (unit + mocked + local integration), 45 pgTAP, 0 oxlint
warnings, app + lambda builds pass.

**Open items** (details in `progress_log.md` §4a — check it before starting
any work):

| ID | What |
|---|---|
| FQ-011 | Per-TEST browser evidence for the screen tasks (Testing owner) |
| TASK-028 | Manual TEST-035 verification (draft kept on session expiry, by hand) |
| TASK-030 | Real-phone testing (TEST-005/039: camera, keyboard, layout — needs her phone) |
| GATE-B | Safety tests on the production project before any real data (BR-27) |

**Open team tasks:** TASK-005 (hosted Supabase project — the single blocker
for the live link), TASK-006 (deploy — AWS Amplify Hosting for the web app), TASK-002 (her answers), TASK-003
(read the competition Terms), TASK-033–036 (GATE-B safety tests on production,
core tests, demo tests, her test session), TASK-042–044 (demo video, final
audit, keep live until 14 Dec).

**Known limitations:** AI is off by default (`VITE_AI_ENABLED=false`); the
demo seed's no-total receipt points at a sample image that the demo start
uploads.

## 3. Architecture

- **Frontend:** React 18 + TypeScript + Vite SPA, React Router, plain CSS.
  Mobile-first, single column, max 480px.
- **Supabase** (local Docker or hosted, region ap-southeast-1): Auth
  (email+password for her, anonymous for the judge demo), Postgres with
  row-level security on every table, private photo storage with signed URLs.
- **AI pipeline layers (L1–L12, spec §8.8):**
  S20 welcome (logged-out intro) and S21 guide + first-run tour; 
L1 capture/compress in the browser (`src/lib/image.ts`) → L2 AI client
  (`src/api/ai.ts`) → L4 gateway (edge function `supabase/functions/read-receipt/`
  for local + hosted; Lambda `aws/read-receipt/` for the AWS route) → L5
  policy (kill switch, AI consent, 5/50 limits) → L6 ILMU adapter (base64
  confirmed working) → L7 prompt (PROMPT_V1) → L8 parse → L9 normalise →
  L10 response contract → L11 usage log (`ai_usage`, no images, no replies) →
  L12 mock + evaluation (`ai-eval/`).

## 4. Folder map

| Folder | What lives there |
|---|---|
| `src/screens/` | One file per screen, named S01…S21 |
| `src/components/` | Shared UI: Button, AppHeader, Card, Icon, Toast, NoticeMarkdown, … |
| `src/api/` | Data functions (FUNC-…): auth, consent, receipts, sales, desserts, records, demo, resit, ai, dataRequests |
| `src/lib/` | Pure helpers: money (integer sen), dates (MYT), image, draft, saveGuard, supplier, ids |
| `src/i18n/` | `ms.ts`, `en.ts` — every user-visible string |
| `src/tests/` | Vitest: unit, mocked, integration (skip without Docker), EXIF, Lambda handler |
| `supabase/migrations/` | SQL 0001–0008, applied in order |
| `supabase/functions/` | `read-receipt` edge function + `_shared` pure layers |
| `aws/read-receipt/` | Lambda adapter (code only, not deployed) + README |
| `ai-eval/` | 20 made-up receipts + `expected.json` for the accuracy run |
| `docs/` | SETUP-local.md, production-setup.md |
| `scripts/` | ai-eval.mjs, build-lambda.mjs, ai-real-call.mjs |

## 5. Run locally

Follow `docs/SETUP-local.md` (Docker + local Supabase, ~15 minutes the first
time). A normal day is five commands:

```bash
npx supabase start                                        # 1. backend
npx supabase functions serve read-receipt --env-file supabase/functions/.env   # 2. AI function (keep ILMU_MOCK=1 locally unless running an accuracy test)
npm run dev                                               # 3. app → http://localhost:5173
npm test                                                  # 4. tests
npx supabase stop                                         # 5. done for the day
```

## 6. Tests

| Kind | Command | Notes |
|---|---|---|
| Unit + mocked + integration | `npm test` | integration auto-skips without the local stack |
| Database (pgTAP) | `npx supabase test db` | needs the local stack running |
| Type check + build | `npm run build` | must compile clean |
| Lint | `npx oxlint` | 0 warnings expected |
| AI accuracy (mock) | `node scripts/ai-eval.mjs --mock` | pass bar ≥ 16/20 totals |
| Lambda bundle | `npm run build:lambda` | emits `aws/read-receipt/index.cjs` |

**Before every push:** `npm test`, `npm run build`, `npx oxlint` all green,
and `git status` clean. Review re-runs the browser walk after each push.

## 7. Rules that must not break

1. "Resit disimpan" / "Dipadam" only **after** the server confirms (never
   from an optimistic update).
2. Record ids are generated **in the browser** once per form and reused on
   retry — that is what makes retries safe.
3. Money is **integer sen** everywhere; no floats in storage or sums.
4. Every user-visible string goes through `t()` in `src/i18n` — BM and EN
   both, key sets identical.
5. **Never** add fields for IC, TIN, address, bank or buyer details; never
   use the words "untung" or "profit".
6. RLS on every table; the anon key is the only key in the client.
7. **Keys never in the repo, docs or chat** — `.env` is git-ignored; real keys
   only in Supabase secrets / AWS Secrets Manager.
8. AI only **suggests**; it never saves, deletes or guesses. Photos go to AI
   only with her explicit consent, re-checked on the server.

## 8. Guide for the functional teammate (new features)

- **New screen:** add `src/screens/SxxName.tsx`, register the route + title in
  `src/AppShell.tsx` (outside `Guarded` for session-less screens like
  /welcome, /login, /signup), put all text in `src/i18n/ms.ts` + `en.ts`.
- **New API function:** follow `src/api/*.ts` — return
  `{ ok: true, data } | { ok: false, error }`, never throw to the UI; map
  errors via `src/api/errors.ts`.
- **New migration:** the next number is **0009**. Never edit an applied
  migration; always add a new one. Apply locally with
  `npx supabase db reset`.
- **New i18n keys:** add to both `ms.ts` and `en.ts` (a unit test enforces
  identical key sets).
- **Tests:** add `src/tests/*.test.ts`; integration tests use the local stack
  and skip without Docker.
- **IDs for new work:** propose a TASK/FEAT/REQ ID in `progress_log.md` §10
  (change requests) first; do not invent conflicting numbers.

## 9. Guide for the UI/UX teammate

- Design tokens (colours, radius, spacing) are at the top of `src/index.css`.
- Shared components: Button (variants incl. outline/danger-solid, spreads
  `aria-label`), AppHeader, Card, Tile, StatCard, Tag, EmptyState, Toast,
  Icon (inline SVG, no icon library).
- Screen layouts follow `user_preview.md` §8.7 (warm cream / pandan green /
  gula melaka orange; radius 14; card shadow; 4/8/12/16/24 spacing).
- **Change look only** — never behaviour, data calls or text keys.
- Keep tap targets ≥ 48 px and text contrast ≥ 4.5:1, and check **both BM
  and EN** (switch on S03/S13; BM strings run ~20% longer).

## 10. Cloud and phone testing (Ming Yau)

**Forgot password (FEAT-029)**: password-reset emails need Supabase Auth
setup on the hosted project (Site URL, the `/reset-password` redirect, a
custom SMTP sender, rate limits) — steps in `docs/production-setup.md`
"Forgot password". Until then the team resets passwords by hand.

- **Hosted Supabase:** step-by-step in `docs/production-setup.md` — create the
  project in ap-southeast-1, apply migrations 0001–0008 in order, auth
  settings (email+password, confirmations off, anonymous on), the ISS-028
  check, storage verification, first-run smoke test, and the `data_requests`
  daily check (7-day deletion promise).
- **Web hosting — AWS Amplify Hosting (TASK-006):** per `user_preview.md` §8.9,
  Amplify is connected to the GitHub repo (region ap-southeast-1, app root
  `app/`, build `npm ci && npm run build`, output `dist`). The SPA rewrite
  rule and the env vars (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`,
  `VITE_AI_ENABLED`, `VITE_AI_URL`) are in §8.9's Amplify row. The live
  hackathon URL is the Amplify domain.
- **AWS Lambda (AI for production):** `aws/read-receipt/README.md` — build,
  zip only `index.cjs`, handler `index.handler`, Node 22, env vars, secret
  `resitku/ai` in Secrets Manager, Function URL (auth NONE; the function
  checks the Supabase JWT itself) with its own CORS setting **off** (the code
  emits the headers), then set `VITE_AI_URL` as an Amplify env var to switch
  the app to it. Not deployed yet.
- **Secrets:** ILMU key and service-role key only in Supabase secrets / AWS
  Secrets Manager. Never in the repo, docs or chat (TEST-056 greps for them).
- **Her real phone (after GATE-B):** TEST-005 (photo capture, camera + gallery),
  TEST-039 (same flows as laptop), numeric keypad on money fields, layout at
  480px, login persistence across app restarts.

## 11. Where the project documents are

| Document | What it holds |
|---|---|
| `docs/project/user_preview.md` | The full spec: REQ/FEAT/FUNC/TEST IDs, §8.7 visual design, §8.8 AI pipeline, §13.4 notice text |
| `docs/project/working_list.md` | The task list and the Current assignment |
| `docs/project/progress_log.md` | Status, the Fix queue (§4a — read before every task), test results (§6), decisions |

**Golden rule:** when unsure, stop and log an ISS in `progress_log.md` rather
than guessing. The team's review process will pick it up.
