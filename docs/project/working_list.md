# ResitKu (W2): Working List

> **Document:** `working_list.md` (implementation tasks)
> **Version:** 1.1, 3 Dec 2026 (gap round 1 assigned; see `progress_log.md` CL-021)
> **Spec:** `user_preview.md` (all REQ / MOD / FEAT / FUNC / TEST IDs are defined there)
> **Status and evidence:** `progress_log.md`
> **Deadline:** plan for 8 Dec 2026, 11:59am MYT [Unverified, ISS-002]

---

## 0. Working rules

1. **Work only on tasks whose status is `Ready`.** A task becomes `Ready` when all its dependencies are `Done`.
2. **GATE-A passed on 2 Dec 2026** (TASK-001 `Done`). Build tasks open in dependency order.
3. Do one task at a time unless the task says it can run in parallel.
4. Follow the IDs. Name files, commits and test notes with them (e.g. commit `TASK-018: receipt save (FUNC-007)`).
5. When a task is finished, set it to `Review` and add a task report. It becomes `Done` after review of the code and test evidence.
6. Anything outside the task (new feature, changed rule, library not listed) → raise a change request in `progress_log.md` first.
7. If the spec is unclear or wrong, log an ISS and wait for a decision before implementing that part.
8. **Continuous mode.** Keep implementing tasks in order without waiting for each review. Reviews run in the background and post problems to `progress_log.md` §4a **Fix queue**.
9. **Check the Fix queue before starting each new task and before each commit.** Fix every `Open` item marked **High** first, then the item's other fixes, then continue. When an item is fixed, set its status to `Fixed (<commit>)`. Only a review sets `Closed`.
10. **Order of work:** backend and functionality first, visual design (TASK-046) last.
11. **Commit author (owner decision, 4 Dec 2026).** Every commit made by Development uses `git commit --author="Ilmu Code <ilmucode@users.noreply.github.com>"`; the committer stays the owner's own git identity, so GitHub shows "ilmucode authored and <owner> committed". Never add Claude (or the PM review) as author, co-author or credit line. Commits already pushed are not rewritten.
12. **Split of work (updated 2 Dec):** *Development* implements every task in the Current assignment **without stopping to test**. Keep `npm run build` compiling; writing or running tests is not required. *Review* runs the full analysis and all tests (unit, local Supabase, browser TEST cases), records results in `progress_log.md` §6, and writes each problem into the Fix queue (§4a) with the exact file and function. Development then debugs and fixes those items.

**Status values:** `Blocked` · `Ready` · `In progress` · `Review` · `Done` (after review) · `Rework` · `Dropped` · `Deferred`
**Priority:** P0 gate · P1 must have · P2 next if time · P3 conditional on a decision

### Task report template (add to `progress_log.md` §5 when moving to Review)

```
### REPORT TASK-0xx — <title> — <date>
- Files changed: …
- Commit(s): …
- IDs implemented: REQ-…, FEAT-…, FUNC-…
- Tests run: TEST-… → Pass/Fail (device, browser, evidence: screenshot/log path)
- Deviations from user_preview.md: none / … (with reason)
- New issues found: none / … (proposed ISS)
- Known limitations: …
```

---

## Current assignment: Development (Ilmu Code), enhancement round 2 (set 4 Dec 2026, TASK-057)

Enhancement round 1 is merged (PR #3; `main` = 0b3fd7f). The owner approved six items on 4 Dec (CL-023): E3, E4, E5, E6, E7, E9. Later the same day the owner added sign-up and more space under the Login button (CL-024). Full problem, required fix and test for each: `progress_log.md` §4a FQ-086 – FQ-093; spec: `user_preview.md` FEAT-024 – FEAT-030, §13.3 (round 2 keys).

**Rules for this round**
1. Work on branch `chore/after-pr3` (already created from `origin/main` 0b3fd7f). Never touch `main`.
2. Order: **FQ-088** (earlier periods; the Records items build on `rangeFor(kind, offset)`), then **FQ-086**, **FQ-087**, **FQ-089**, then **FQ-090**, then **FQ-091**, then **FQ-092** (sign-up, added by the owner 4 Dec, CL-024) and **FQ-093** (Login button spacing).
3. One commit per FQ, message starting with its ID, always with `--author="Ilmu Code <ilmucode@users.noreply.github.com>"` (rule 11). Set the row to `Fixed (<commit>)` and add one line per commit in §5. Only review sets `Closed`. Never overwrite a PM `Rework` status yourself.
4. Each fix ships with the tests named in its row. Update existing tests that a change breaks; do not delete their other checks.
5. **No database change and no new dependency.** If you think one is needed, log an ISS and stop that item. The only config change allowed is FQ-091 (e): the two local redirect URLs in `supabase/config.jsonc`.
6. All text through `t()`, both languages, keys and wording exactly as `user_preview.md` §13.3. Existing CSS classes and tokens only; do not restyle other screens (a teammate does the design pass). Money stays integer sen until display (rule 7).
7. FQ-091 (f) is a **document** for the teammate who sets up hosted Supabase: placeholders only, never a real email, URL with a key, or secret.
8. Continuous mode with PM review as in gap round 1 rule 8: re-read §4a before each FQ and each commit; `Open` / `Rework` items first. Never push, open a PR, merge, rebase, force, reset commits or `git stash`.
9. **Done means:** FQ-086 – 093 `Fixed`; `npm test`, `npm run build`, `npx oxlint` (0 warnings) and `npx supabase test db` all pass; a `### REPORT — enhancement round 2` in §5 with commits and test output. Then stop and wait.

**Not in this round:** E8 add-to-home-screen and E10 repeat last sale (owner said no), any audit or visual design work, TASK-005 / TASK-052 (the hosted Supabase setup itself stays with the teammate; this round only writes the note).

## Previous assignment: Development (Ilmu Code), enhancement round 1 (set 4 Dec 2026, TASK-056; done 4 Dec, merged as PR #3)

Gap round 1 is merged (PR #1, PR #2; `main` = 147b605). The owner approved five items on 4 Dec (CL-022). Full problem, required fix and test for each: `progress_log.md` §4a FQ-081 – FQ-085; spec: `user_preview.md` FEAT-023, §13.3, §13.4.

**Rules for this round**
1. Create branch `feat/account-page` from `chore/after-pr2` (it holds the PR #2 review note). Never touch `main`.
2. Work in this order: **FQ-084** (Account page S16 + `BusinessNameField` + header button; the other items build on it), then **FQ-081**, **FQ-082**, **FQ-083**, **FQ-085**.
3. One commit per FQ, message starting with its ID, always with `--author="Ilmu Code <ilmucode@users.noreply.github.com>"` (rule 11). Set the row to `Fixed (<commit>)` and add one line per commit in §5. Only review sets `Closed`.
4. Each fix ships with the test named in its row. Update existing tests that the move breaks; do not delete their other checks.
5. No database change is needed. If you think one is, log an ISS and stop that item. No new dependencies.
6. All text through `t()`, both languages, keys and wording exactly as `user_preview.md` §13.3 / §13.4. Look: existing CSS classes and tokens only; do not restyle other screens (a teammate does the design pass).
7. Continuous mode with PM review as in gap round 1 rule 8: re-read §4a before each FQ and each commit; `Open` / `Rework` items first. Never push, open a PR, merge, rebase, force, reset commits or `git stash`.
8. **Done means:** FQ-081 – 085 `Fixed`; `npm test`, `npm run build`, `npx oxlint` (0 warnings) and `npx supabase test db` all pass; a `### REPORT — enhancement round 1` in §5 with commits and test output. Then stop and wait.

**Not in this round:** E3 – E10 from the PM list (records extras, CSV export, Find filters, add-to-home-screen, forgot password, repeat last sale), any audit or visual design work, TASK-005 / TASK-052.

## Previous assignment: Development (Ilmu Code), gap round 1 (set 3 Dec 2026, under TASK-037; done 4 Dec, merged as PR #1 and PR #2)

The base is pushed (4e6fb3f). A PM gap audit against `user_preview.md` v1.1 found the items below (full problem and required fix for each: `progress_log.md` §4a; report: §5 "REVIEW — PM gap audit"). **Visual design is out of scope for this round.** Do not change screens' look; change only behaviour, data calls and tests.

**Rules for this round**
1. Work on a branch `fix/gap-round-1`, open a pull request into `main`; `main` must stay green (`npm test`, `npm run build`, `npx oxlint`, `npx supabase test db`).
2. All database changes go in **one new migration** `supabase/migrations/0008_gap_fixes.sql`. Never edit 0001 – 0007. Apply with `npx supabase db reset`.
3. One commit per FQ item, message starting with its ID (e.g. `FQ-050: delete confirm treats a select error as failure`). Set the item to `Fixed (<commit>)` in §4a and add one line per commit in §5. Only review sets `Closed`.
4. Each fix ships with the test named in its row (unit, mocked, pgTAP or integration). A fix without its test stays `Open`.
5. Items marked **verify first** (FQ-074, FQ-075): reproduce before changing anything; if not reproducible, write the evidence in §4a and stop.
6. If a required fix conflicts with the spec or is unclear, log an ISS and skip to the next item; do not guess.
7. Keep every rule in `HANDOVER.md` §7 (truthful messages, client ids, integer sen, `t()` for all text, no IC/TIN/bank fields, RLS everywhere, no keys in the repo).
8. **Continuous mode with PM review (from 3 Dec, after rows 1–2).** Development works through rows 3 – 10 in order without waiting. The PM review checks the branch about every 15 minutes and talks to Development only through `progress_log.md`: a `### REVIEW` entry in §5 and new or reopened rows in §4a. **Re-read §4a before starting each FQ and before each commit;** an `Open` or `Rework` item there comes first. Development reports only in §5 (one line per commit, plus a `### REPORT` when the round ends). `npx supabase db reset` is allowed for applying 0008 (local only). Still never: push, PR, merge, rebase, force, reset of commits, `git stash`, new dependencies, edits to 0001 – 0007.

### A. Order of work

| # | IDs | What | Why this order |
|---|---|---|---|
| 1 | FQ-050, FQ-051 | Delete confirm treats errors as failure; one 20 s timeout for every network action, mapped to `TIMEOUT` | Stops false "Dipadam" and endless spinners (REQ-014, 027, 051) |
| 2 | FQ-052, FQ-053 | Photo-edit retry must never delete the saved photo; expired token + no signal → `NETWORK`, not session-expired | Data loss and the core weak-signal scenario |
| 3 | FQ-047, FQ-056, FQ-057, FQ-058, FQ-059, FQ-071 | Migration 0008: `assign_resit_no` hardening + grants, storage/profiles consent, demo photo path, data_requests policy, server-set `created_at`, DB hardening | All database changes in one migration; security first |
| 4 | FQ-048, FQ-049 | AI usage reservation `ai_reserve_call` (in 0008) + fail closed | AI cost control before the live demo |
| 5 | FQ-054, FQ-055 | AI permission toggle confirmed by server; correct notice_version and `kind` filters; AI tax/category tagged and shown | REQ-032 "she checks every field", TEST-044 |
| 6 | FQ-060, FQ-061, FQ-062 | Adapter timeout/retry budget, CORS for unlisted origins, cancel on the Edge path | §8.8.5 – 8.8.7, §8.9 check 1 |
| 7 | FQ-064, FQ-065, FQ-066, FQ-067, FQ-068 | Drafts (photo, signOut, S09), edit-mode load, invalid money text, duplicate self-match, Records totals | P1 logic; FQ-064 unblocks TASK-028 |
| 8 | FQ-073 | Tests under RLS for the GATE-B cases + TEST-060 – 064; AI policy/adapter/S14 tests | GATE-B needs real assertions |
| 9 | FQ-074, FQ-075 | Verify first, then fix if confirmed | Suspected only |
| 10 | FQ-069, FQ-063, FQ-070, FQ-072 | Lambda bundle/README/logging, AI size re-encode, mock fixtures, small logic items | Lower risk |

**Done means:** every item above `Fixed` with its test; full local round green; a §5 report listing commits and test output. Review then re-runs everything and the browser walk.

**Not in this round (team):** TASK-005 hosted Supabase and TASK-052 AWS (Ming Yau); the ISS-043 decision (demo AI spend cap); TASK-002/003. When TASK-005 exists, apply 0001 – 0008 in order.

### TASK-054 · HANDOVER.md (repo root of `app/`)
Must let a new teammate work without asking. Sections:
1. **What ResitKu is**: one paragraph; who it is for; hackathon context.
2. **Status at hand-off**: what is done, what is open (copy the open Fix-queue items and open tasks with IDs), known limitations.
3. **Architecture**: React + Vite SPA; Supabase (Auth, Postgres + RLS, Storage); AI pipeline (Edge Function locally, Lambda for live); diagram or short list of layers L1–L12.
4. **Folder map**: what lives where (`src/screens`, `src/components`, `src/api`, `src/lib`, `src/i18n`, `supabase/migrations`, `supabase/functions`, `aws/`, `ai-eval/`, `docs/`).
5. **Run locally**: point to `docs/SETUP-local.md`; the 5 commands for a normal day.
6. **Tests**: how to run unit, integration, pgTAP and the browser walk; what must pass before a push.
7. **Rules that must not break**: truthful "saved/deleted" only after server confirm; client-generated ids for retries; money in integer sen; all text through `t()` (BM + EN); no IC, TIN, address, bank or buyer fields; never "untung"/"profit"; RLS on every table; keys never in the repo; AI only suggests.
8. **Guide for the functional teammate**: where to add a screen, API function, migration (next number 0008), i18n keys, tests; how to raise an ID for new work.
9. **Guide for the UI/UX teammate**: design tokens in `src/index.css`, shared components, screen layouts (`user_preview.md` §8.7); change look only, not behaviour, text keys or data calls; keep tap targets ≥ 48 px and contrast ≥ 4.5:1; check BM and EN.
10. **Cloud and phone testing (Ming Yau)**: hosted Supabase steps (`docs/production-setup.md`), AWS steps (`user_preview.md` §8.9), secrets, real-phone checklist (TEST-005, 039, camera, keyboard, layout).
11. **Where the project documents are**: `user_preview.md` (spec), `working_list.md` (tasks), `progress_log.md` (status, Fix queue, test results).
Plain language; no secrets; no personal emails.

---

## Hand-off and ownership (after the base round)

| Owner | Scope | Works in | Rules |
|---|---|---|---|
| **Teammate A: functional additions** | New features and logic changes | `src/api`, `src/screens`, `supabase/migrations` (from 0008), `src/i18n`, tests | New work gets a TASK / FEAT / REQ ID in `progress_log.md` §10 first; keep all "Rules that must not break" |
| **Teammate B: UI/UX enhancement** | Look and feel only | `src/index.css`, `src/components`, screen markup and layout | No change to behaviour, data calls or text keys; BM + EN checked; ≥ 48 px targets; contrast ≥ 4.5:1 |
| **Ming Yau: cloud + phone testing** | Hosted Supabase (TASK-005, 031), AWS (TASK-052), real-phone tests (TASK-030), demo and submission | Supabase dashboard, AWS console, her phone | Keys only in Supabase secrets / AWS Secrets Manager; GATE-B before her real data |
| **Review** | Checks every push: tests, browser walk, Fix queue | `progress_log.md` §4a, §6 | Problems go to the Fix queue with exact file and fix |

Branching: each teammate works on a branch (`feat/…`, `ui/…`) and opens a pull request into `main`; `main` must always pass `npm test`, `npm run build`, `npx oxlint`.

---

## Summary board

| Phase | Tasks | Owner |
|---|---|---|
| 1 Foundation and setup | TASK-001 – TASK-006 | Team (001–003), Development (004–006) |
| 2 Core architecture | TASK-007 – TASK-013 | Development |
| 3 Main functionality | TASK-014 – TASK-028 | Development |
| 4 Integration | TASK-029 – TASK-031 | Development + team |
| 5 Testing | TASK-032 – TASK-036, TASK-045 | Development + team + user |
| 6 Refinement and final validation | TASK-037 – TASK-044 | All |

Critical path: 001 → 004/005 → 007 → 008 → 010–013 → 014 → 015 → 017 → 018 → 019 → 020 → 022 → 024 → 029 → 033 → 036 → 042 → 043.

---

## PHASE 1: Foundation and environment setup

### TASK-001 · Human approval gate (GATE-A) and key decisions
- **Description:** Le, Ming Yau and Re Yao approve the original blueprint, this technical design, and set the provisional decisions.
- **REQ:** all · **MOD:** all · **FEAT:** — · **FUNC:** — · **ISS:** 001, 003, 004, 006, 007, 008, 014, 019, 020, 021, 022, 025, 027
- **Depends on:** — · **Priority:** P0 · **Owner:** humans
- **Instructions:** Decide each item and record the answer in `progress_log.md` §7: (1) approve blueprint + choose A/B/C (#204); (2) approve stack §8 (Supabase + Vercel + React); (3) login = email + password?; (4) AI out of v1?; (5) week = Mon–Sun?; (6) RM0.00 allowed, future dates refused, 20MB file limit?; (7) decline-consent screen; (8) data deletion by contacting the team; (9) privacy notice text §13.4; (10) default language; (11) app name; (12) who reviews tasks in `Review`.
- **Expected output:** "GATE-A PASSED" entry with date and names in `progress_log.md`.
- **Acceptance:** all three names recorded; every item answered or explicitly left provisional.
- **Status:** `Done` (3 Dec; 11 sections; FQ-045 one-line update)

### TASK-002 · Ask the user (via Ming Yau)
- **Description:** Get answers that decide scope. Answers only; no names, figures or letters posted.
- **REQ:** 019, 036, 037, 038, 039, 044 · **ISS:** 003, 004, 005, 006, 007, 009, 017
- **Depends on:** — (parallel with 001) · **Priority:** P0 · **Owner:** Ming Yau
- **Instructions:** Ask: sales by item or one daily total? Which phone and browser? Which language? When can you try it? Do receipts fade, get lost, or both? Of the last 10 buyers, how many wanted a resit? Need a monthly view now? Do you know the supplier name without reading the receipt? Do you share your phone?
- **Expected output:** answers in `progress_log.md` §7.
- **Acceptance:** at least sales mode, phone/browser, language and test date answered.
- **Status:** `Not started`

### TASK-003 · Read the competition Terms (GATE-C)
- **Description:** Confirm deadline, video rules, repo, proof of use, scoring, live period.
- **REQ:** 053 · **ISS:** 002 · **Depends on:** — · **Priority:** P0 · **Owner:** a human
- **Instructions:** Compare with `user_preview.md` §15 and REQ-053. Record differences.
- **Expected output:** confirmed rules in `progress_log.md` §7.
- **Acceptance:** each [Unverified] rule marked confirmed or corrected.
- **Status:** `Not started`

### TASK-004 · Repository and frontend scaffold
- **Description:** Create the project skeleton.
- **REQ:** 044, 045, 047, 053 · **MOD:** 009 · **FEAT:** — · **FUNC:** —
- **Depends on:** TASK-001 · **Priority:** P1
- **Instructions:** GitHub repo; Vite + React 18 + TypeScript; `react-router-dom`, `@supabase/supabase-js@2`, `idb-keyval`, `vitest`; folder structure exactly as `user_preview.md` §8.3; ESLint + Prettier defaults; `.gitignore` includes `.env`; commit `.env.example` with `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`; README with purpose line, setup steps, and a "Built with" credits section (ILMUcode + others). Record the CSS choice (plain CSS or Tailwind) in the report.
- **Expected output:** repo that runs `npm run dev`, `npm run build`, `npm test`.
- **Acceptance:** build passes; folders match §8.3; no secrets committed.
- **Status:** `Done` (2 Dec; commits f1bcc84, ba171f6)

### TASK-005 · Supabase project and auth configuration
- **Description:** Backend project setup.
- **REQ:** 001, 002, 031, 047 · **MOD:** 001, 010 · **FUNC:** 001, 003, 023
- **Depends on:** TASK-001 · **Priority:** P1 · Parallel with TASK-004
- **Instructions:** Create project in region ap-southeast-1. Enable email + password; disable email confirmation for the manually created user. Enable anonymous sign-ins. Test whether turning off public sign-ups blocks anonymous sign-ins; record the result (ISS-028). Do not create the real user's account yet (TASK-031). Store keys only in local `.env`, Amplify env vars (anon key only) and AWS Secrets Manager (§8.9). If anonymous sign-ins still work with email sign-ups turned off, turn email sign-ups off (ISS-028; anyone could otherwise create an account through the API). Apply migrations 0001 – 0008 in order.
- **Expected output:** project URL + anon key available to the team privately.
- **Acceptance:** anonymous sign-in works from a test page; ISS-028 result logged.
- **Status:** `Ready` (team: create Supabase project)

### TASK-006 · Deployment pipeline
- **Description:** Live HTTPS link from the start.
- **REQ:** 044, 047, 053 · **MOD:** 009
- **Depends on:** TASK-004, TASK-005 · **Priority:** P1
- **Instructions:** Connect the repo to **AWS Amplify Hosting** per `user_preview.md` §8.9 (changed from Vercel on 2 Dec, CL-018); set env vars; SPA rewrite so deep links (e.g. `/receipts/123`) load `index.html`. Done together with TASK-052.
- **Expected output:** live URL showing the scaffold.
- **Acceptance:** URL loads on a phone over HTTPS; refresh on a deep link works.
- **Status:** `Blocked (TASK-005)`: Vercel prep (31573c5) was removed in FQ-045; Amplify steps are in §8.9 and `docs/production-setup.md`

---

## PHASE 2: Core architecture

### TASK-007 · Database schema
- **Description:** Tables, constraints, triggers per `user_preview.md` §8.4.
- **REQ:** 004, 006, 009, 013, 018, 019, 020, 022, 049 · **MOD:** 010 · **FUNC:** 007, 012, 017, 018, 019
- **Depends on:** TASK-005 · **Priority:** P1
- **Instructions:** `supabase/migrations/0001_init.sql`: `profiles`, `app_config` (seed `notice_version='1'`), `consents`, `receipts` (generated `supplier_norm`, check photo-or-total, category check, money ≥ 0), `desserts` (unique lower(name) per user), `sales` (item/daily checks, partial unique daily index, `enforce_one_method_per_day` trigger raising `MIXED_SALES_METHOD`). `updated_at` trigger and `version` increment on update for receipts and sales. Indexes: receipts (user_id, receipt_date), (user_id, supplier_norm); sales (user_id, sale_date). No suppliers table.
- **Expected output:** migration file applied to the project.
- **Acceptance:** SQL test inserts show: receipt with neither photo nor total rejected; negative money rejected; item sale with discount > qty×price rejected; daily + item on same date rejected with `MIXED_SALES_METHOD`. Paste the test SQL and results in the report.
- **Status:** `Done` (2 Dec; 4418804, verified on local stack)

### TASK-008 · Row Level Security, consent function, photo storage
- **Description:** Owner-only access and consent enforced in the database.
- **REQ:** 001, 003, 014, 047 · **MOD:** 010, 002 · **FUNC:** 004, 005, 011, 013 · **TEST:** 032, 049
- **Depends on:** TASK-007 · **Priority:** P1
- **Instructions:** `0002_rls.sql`: enable RLS on all tables; owner policies; `has_current_consent()` security-definer function; receipts/sales/desserts insert+update require it; consents insert allowed for owner; app_config read-only for authenticated. `0003_storage.sql`: private bucket `receipt-photos`; policies using `(storage.foldername(name))[1] = auth.uid()::text`.
- **Expected output:** migrations applied.
- **Acceptance:** with two test users, TEST-032 and TEST-049 pass via direct API calls (record the calls).
- **Status:** `Done` (2 Dec; 4418804, TEST-032/049 verified on local stack)

### TASK-009 · Demo SQL functions
- **Description:** Seed and reset for judge demo.
- **REQ:** 031 · **MOD:** 008, 010 · **FUNC:** 023, 024 · **TEST:** 046, 047, 052
- **Depends on:** TASK-008 · **Priority:** P1
- **Instructions:** `0004_demo.sql`: `seed_demo_data()` and `reset_demo_data()` as in §8.6; both refuse to run unless the caller is anonymous (`auth.jwt()->>'is_anonymous' = 'true'`); act only on `auth.uid()`. Made-up names only (e.g. "Kedai Bahan Contoh", "Pembekal Demo Sdn Bhd"; desserts "Kek Lapis", "Puding Roti", "Seri Muka", "Brownies").
- **Expected output:** migration applied.
- **Acceptance:** a non-anonymous user calling either function gets an error; anonymous user gets seeded data; reset restores it.
- **Status:** `Done` (2 Dec; c7fc90e, demo checks verified on local stack)

### TASK-010 · Shared utility library + unit tests
- **Description:** Pure helpers used everywhere.
- **REQ:** 029, 049, 050, 051 · **MOD:** 009 · **FUNC:** 006, 026, 027, 028, 029, 030 · **TEST:** 053
- **Depends on:** TASK-004 · **Priority:** P1 · Parallel with TASK-007–009
- **Instructions:** Implement in `src/lib/` per §11: `money.ts` (FUNC-026), `dates.ts` (FUNC-027, Asia/Kuala_Lumpur, Mon–Sun), `supplier.ts` (FUNC-028), `ids.ts` (`crypto.randomUUID`), `saveGuard.ts` (FUNC-030, 20s), `image.ts` (FUNC-006), `draft.ts` (FUNC-029).
- **Expected output:** modules + `src/tests/*.test.ts`.
- **Acceptance:** Vitest covers: "87.4"→8740, "1,234.50"→123450, "-1"/"abc"/"1.234" rejected, 8740→"RM87.40"; week range for a Sunday and a Monday; MYT date at 23:30 UTC; normalisation of "  Kedai   ALI "; timeout returns `TIMEOUT`. All green.
- **Status:** `Done` (2 Dec; d9f37ae)

### TASK-011 · i18n dictionary
- **Description:** All UI text in one place.
- **REQ:** 030, 039, 052 · **MOD:** 009 · **FUNC:** 025
- **Depends on:** TASK-004 · **Priority:** P1 · Parallel
- **Instructions:** `src/i18n/ms.ts` and `en.ts` with every key in §13.3 exactly; `index.ts` with `t(key, vars)` and current language (default `ms`, provisional ISS-003). Category labels: Bahan mentah / Pembungkusan / Lain-lain.
- **Expected output:** dictionary files.
- **Acceptance:** both files have identical key sets (add a unit test); no "untung"/"profit" anywhere.
- **Status:** `Done` (2 Dec; f8186bf, 983ac5e)

### TASK-012 · Supabase client and API layer
- **Description:** Data functions with uniform results.
- **REQ:** 027, 029, 047 · **MOD:** 010, all · **FUNC:** 001–005, 007–024
- **Depends on:** TASK-008, TASK-010 · **Priority:** P1
- **Instructions:** `src/lib/supabase.ts` (persistSession true). `src/api/*.ts` implementing every FUNC in §11 with the `{ok, data | error}` contract and `ErrorCode` mapping (Postgres `MIXED_SALES_METHOD` → that code; RLS denial → `NO_CONSENT` when consent missing; fetch failure → `NETWORK`). Follow the exact step order for FUNC-007, 013, 017.
- **Expected output:** API modules.
- **Acceptance:** a scripted check (or small test page) shows FUNC-007 called twice with the same id creates one row; FUNC-013 leaves no row and no storage object; FUNC-012 with an old version returns `CONFLICT`.
- **Status:** `Done` (2 Dec; fe8a894, integration + mocked tests verified)

### TASK-013 · App shell, routing, guards, shared components
- **Description:** Layout and navigation framework.
- **REQ:** 003, 042, 045, 052 · **MOD:** 009 · **FUNC:** 003, 004
- **Depends on:** TASK-011, TASK-012 · **Priority:** P1
- **Instructions:** Routes: `/login` S01, `/consent` S02, `/` S03, `/receipt/new` S04→S05, `/receipt/:id` S08, `/receipt/:id/edit` S05, `/receipts` S07, `/sell` S09, `/sales/:id` FEAT-019, `/desserts` S10, `/records` S11, `/privacy` S13. Auth guard → `/login`; consent guard → `/consent`. Single column, max 480px, tap ≥ 48px. Components: Button (busy state), MoneyInput, DateInput, PhotoZoom, ConfirmDialog, Toast, DemoBanner, ErrorState (with retry), EmptyState. `useDiscardWarning` hook (REQ-042: in-app back + `beforeunload`). Home link on every screen.
- **Expected output:** navigable empty screens.
- **Acceptance:** unauthenticated visit to `/records` goes to `/login`; every screen has a Home link.
- **Status:** `Done` (3 Dec; FQ-041, 043, 044 verified)

---

## PHASE 3: Main functionality

### TASK-014 · S01 Login
- **REQ:** 001, 002 · **MOD:** 001 · **FEAT:** 001 · **FUNC:** 001, 003 · **TEST:** 001, 002, 004
- **Depends on:** TASK-013 · **Priority:** P1
- **Instructions:** Per FEAT-001. "Cuba demo" button present but may call a stub until TASK-025.
- **Expected output:** working login with a test account.
- **Acceptance:** TEST-001, 002, 004 pass on a test account.
- **Status:** `Done` (2 Dec; TEST-001/002/004 pass)

### TASK-015 · S02 Privacy notice and consent
- **REQ:** 003, 030 · **MOD:** 002 · **FEAT:** 002 · **FUNC:** 004, 005 · **TEST:** 003, 049
- **Depends on:** TASK-014; notice text approved in TASK-001 · **Priority:** P1
- **Instructions:** Per FEAT-002 and §13.4. Declined screen per FEAT-002.
- **Acceptance:** TEST-003 passes; bumping `notice_version` to 2 shows the notice again.
- **Status:** `Done` (2 Dec; browser walk + DB tests re-run)

### TASK-016 · S03 Home
- **REQ:** 026, 041, 045 · **MOD:** 007, 009 · **FEAT:** 003 · **FUNC:** 022
- **Depends on:** TASK-015 · **Priority:** P1
- **Instructions:** Per FEAT-003. Counts by `created_at` today MYT.
- **Acceptance:** empty account shows "Belum rekod hari ini"; network error shows error state, not 0; TEST-054.
- **Status:** `Done` (3 Dec; section B browser tests)

### TASK-017 · S04 Photo and readable check
- **REQ:** 033, 034, 050 · **MOD:** 003 · **FEAT:** 004 · **FUNC:** 006 · **TEST:** 010, 014
- **Depends on:** TASK-016 · **Priority:** P1
- **Instructions:** Per FEAT-004. Pass photo blobs to S05 via router state or a small store, not via URL.
- **Acceptance:** TEST-010, 014 pass; compressed file ≤ ~500KB for a 12MP phone photo (log size).
- **Status:** `Done` (3 Dec; section B browser tests)

### TASK-018 · S05 Receipt details and save (+ recent suppliers)
- **REQ:** 004–009, 011, 015, 022, 027, 028, 029 · **MOD:** 003 · **FEAT:** 005, 020 · **FUNC:** 007, 009, 026, 027, 030 · **TEST:** 005–009, 012, 013, 036, 037, 051
- **Depends on:** TASK-017 · **Priority:** P1
- **Instructions:** Per FEAT-005 and FEAT-020. Generate id once per form. Duplicate check hook point left for TASK-026 (call FUNC-008 only when TASK-026 is done). Edit mode added in TASK-020.
- **Acceptance:** listed TESTs pass; retry after airplane-mode failure yields exactly one row (show DB evidence).
- **Status:** `Done` (3 Dec; FQ-042 fixed in d49dc63, offline TEST re-run pass)

### TASK-019 · S07 Find receipts
- **REQ:** 012, 025, 026 · **MOD:** 004 · **FEAT:** 007 · **FUNC:** 010 · **TEST:** 015, 016, 017, 055
- **Depends on:** TASK-018 · **Priority:** P1
- **Instructions:** Per FEAT-007, including the "Belum lengkap" chip and default latest-20 list.
- **Acceptance:** listed TESTs pass.
- **Status:** `Done` (3 Dec; section B browser tests)

### TASK-020 · S08 Receipt view, edit, delete
- **REQ:** 013, 014, 027, 035 · **MOD:** 004 · **FEAT:** 008, 005 (edit mode) · **FUNC:** 011, 012, 013 · **TEST:** 018–021, 038
- **Depends on:** TASK-019 · **Priority:** P1
- **Instructions:** Per FEAT-008. Edit reuses S05 with FUNC-012.
- **Acceptance:** listed TESTs pass; after delete, a previously copied signed URL returns an error.
- **Status:** `Done` (3 Dec; section B browser tests)

### TASK-021 · S10 My desserts
- **REQ:** 016, 018, 020 · **MOD:** 006 · **FEAT:** 011 · **FUNC:** 014, 015, 016 · **TEST:** 023, 033
- **Depends on:** TASK-016 · **Priority:** P1 · Can run parallel with TASK-017–020
- **Acceptance:** add/edit/delete work; duplicate name refused; TEST-023, 033 pass after TASK-022.
- **Status:** `Done` (3 Dec; section B browser tests)

### TASK-022 · S09 Quick sale, item mode
- **REQ:** 016, 017, 018, 020, 027, 028, 029 · **MOD:** 005 · **FEAT:** 009 · **FUNC:** 014, 017, 026, 030 · **TEST:** 022, 024, 025, 028, 029
- **Depends on:** TASK-021 · **Priority:** P1
- **Instructions:** Per FEAT-009. Large dessert tiles; quantity stepper with +/−; total shown live.
- **Acceptance:** listed TESTs pass; a familiar sale takes ≤ 15s for a team tester (time it).
- **Status:** `Done` (3 Dec; FQ-042 fixed in d49dc63, offline TEST re-run pass)

### TASK-023 · Edit and delete a sale
- **REQ:** 021, 013 · **MOD:** 005 · **FEAT:** 019 · **FUNC:** 019, 020
- **Depends on:** TASK-022 · **Priority:** P1
- **Acceptance:** edit updates totals; delete confirms and removes; version conflict shows `msg.changedElsewhere`.
- **Status:** `Done` (3 Dec; section B browser tests)

### TASK-024 · S11 Records (today / this week)
- **REQ:** 007, 023, 024, 025, 026 · **MOD:** 007 · **FEAT:** 012 · **FUNC:** 021, 027 · **TEST:** 006, 007, 030, 031, 053
- **Depends on:** TASK-020, TASK-023 · **Priority:** P1
- **Acceptance:** listed TESTs pass; tapping an item opens S08 or the sale edit view.
- **Status:** `Done` (3 Dec; section B browser tests)

### TASK-025 · S15 Judge demo
- **REQ:** 031 · **MOD:** 008 · **FEAT:** 015 · **FUNC:** 023, 024 · **TEST:** 046, 047, 052
- **Depends on:** TASK-009, TASK-024 · **Priority:** P1
- **Instructions:** Per §8.6. Create a made-up `public/demo/sample-receipt.jpg` (fictional shop, no real names or numbers). Banner on every screen in demo. Reset button on S03 and S13 in demo only.
- **Acceptance:** listed TESTs pass.
- **Status:** `Done` (2 Dec; demo checks 8/8, TEST-046/047/052 pass)

### TASK-026 · S06 Duplicate warning
- **REQ:** 010 · **MOD:** 003 · **FEAT:** 006 · **FUNC:** 008, 028 · **TEST:** 011, 050
- **Depends on:** TASK-020 · **Priority:** P2
- **Acceptance:** TEST-011, 050 pass; existing receipt never modified.
- **Status:** `Done` (3 Dec; section B browser tests)

### TASK-027 · S13 Privacy page
- **REQ:** 040 · **MOD:** 002 · **FEAT:** 014 · **FUNC:** 002, 004
- **Depends on:** TASK-015 · **Priority:** P2
- **Acceptance:** notice, consent date and logout shown; delete-all text per ISS-022.
- **Status:** `Done` (3 Dec; section B browser tests)

### TASK-028 · Draft kept on session expiry
- **REQ:** 043 · **MOD:** 003, 005 · **FUNC:** 029 · **TEST:** 035
- **Depends on:** TASK-018, TASK-022 · **Priority:** P2
- **Instructions:** On `AUTH_EXPIRED` during save: save draft (fields + photo) → `msg.sessionExpired` → login → restore form.
- **Acceptance:** TEST-035 passes. Simulate a real expiry (stored session expired with an invalid refresh token), not "Log keluar" in another tab: since FQ-064 an explicit sign-out clears every draft on purpose (shared phone).
- **Status:** `Done` (4 Dec, PM browser check after FQ-079: expired session → `msg.sessionExpired` → login reopens the form with the fields restored)

---

## PHASE 4: Integration

### TASK-029 · End-to-end flow integration
- **REQ:** 042, 052, all P1 · **MOD:** all · **FEAT:** 001–015, 019, 020
- **Depends on:** TASK-014 – TASK-025 · **Priority:** P1
- **Instructions:** Walk every path in the original blueprint §5.2 and journey §5.3. Check discard warnings, Home links, toasts, counts refreshing after saves, and that no screen hard-codes text.
- **Expected output:** checklist of flows with pass/fail in the report.
- **Acceptance:** every arrow in §5.2 (except AI and resit) works; `grep` finds no hard-coded UI strings outside `src/i18n`.
- **Status:** `Done` (3 Dec; section B browser tests)

### TASK-030 · Real-device integration
- **REQ:** 044, 045, 050, 054 · **TEST:** 039
- **Depends on:** TASK-029; her phone model from TASK-002 · **Priority:** P1
- **Instructions:** Test on Android Chrome, iOS Safari (if available), laptop Chrome. Camera, gallery, zoom, keyboard types (numeric keypad for money: `inputmode="decimal"`).
- **Acceptance:** TEST-039 passes on at least her phone type + one laptop.
- **Status:** `Review` (1b38b8e; real-device check pending)

### TASK-031 · Production setup and real account
- **REQ:** 047, 053 · **MOD:** 001, 010
- **Depends on:** TASK-030 · **Priority:** P1
- **Instructions:** Confirm production env vars; README live link; create her account in the Supabase dashboard (email from Ming Yau, never committed); do **not** let her enter data until GATE-B (TASK-033) passes.
- **Acceptance:** she can log in; consent screen appears; no data entered yet.
- **Status:** `Blocked (TASK-030, TASK-005)`: prep done in a2f9650 (docs/production-setup.md)

---

## PHASE 5: Testing

### TASK-032 · Unit test run
- **TEST:** TASK-010/011 unit tests · **Depends on:** TASK-029 · **Priority:** P1
- **Acceptance:** `npm test` all green; output pasted in report.
- **Status:** `Done` (2 Dec; 84023be: 55/55 tests, build, oxlint 0 warnings)

### TASK-033 · Safety tests (GATE-B)
- **REQ:** 001, 003, 014, 027–029, 047 · **TEST:** 003, 004, 005, 012, 013, 014, 019, 020, 028, 029, 032, 049
- **Depends on:** TASK-031 · **Priority:** P0
- **Instructions:** Run on production with test accounts. Record device, steps, evidence.
- **Expected output:** "GATE-B PASSED" in `progress_log.md` with test evidence.
- **Acceptance:** all listed tests pass. Any failure → TASK-037 and re-run.
- **Status:** `Blocked` · **Owner:** Review

### TASK-034 · Core functional tests
- **TEST:** 001, 002, 006–011, 015–018, 021–025, 030, 031, 033, 034, 036–038, 045, 050, 051, 053–055
- **Depends on:** TASK-033 · **Priority:** P1
- **Acceptance:** all pass or failures logged with ISS and fix tasks.
- **Status:** `Blocked` · **Owner:** Review

### TASK-035 · Judge demo tests
- **TEST:** 046, 047, 052 · **Depends on:** TASK-025, TASK-033 · **Priority:** P1
- **Acceptance:** all pass on a laptop and a phone.
- **Status:** `Blocked` · **Owner:** Review

### TASK-036 · User test session with her
- **REQ:** OBJ-1 – OBJ-5 · **Depends on:** TASK-033 (GATE-B) · **Priority:** P1 · **Owner:** Ming Yau + team
- **Instructions:** On her phone: save a real receipt (time it), record a familiar sale (time it), find an older receipt without help. Ask the original §12 questions ("Apa langkah paling lambat atau susah?" …). Collect proof of use with sensitive details hidden and her permission.
- **Expected output:** timings and answers (no personal details) in `progress_log.md`.
- **Acceptance:** session done; findings logged as ISS where needed.
- **Status:** `Blocked`

---

### TASK-045 · Local Supabase test environment and data tests
- **Description:** Run the full database and API behaviour locally before the hosted project exists, so tasks in `Review` can be verified now.
- **REQ:** 001, 003, 004, 010, 013, 014, 019, 027, 029, 047 · **MOD:** 010, all · **FUNC:** 004–024 · **ISS:** 040
- **Depends on:** TASK-007 – 012 (code written) · **Priority:** P1 · Can run before TASK-005
- **Instructions:**
  1. In `app/`, run `npx supabase start` (Docker). Commit `supabase/config.toml` or `config.jsonc` only, never keys.
  2. Apply `0001`–`0004` with `npx supabase db reset`. Any error → log an ISS and stop.
  3. Write `supabase/tests/acceptance.sql` covering the TASK-007 acceptance cases (photo-or-total, negative money, discount cap, mixed sales methods, MYT future-date trigger, dessert unique name) and TASK-008/009 (TEST-032 and TEST-049 with two users; demo functions refuse non-anonymous callers). Run it with `npx supabase test db` or psql. Expected failures must raise the expected error.
  4. Point a local `.env.local` at the local stack and run integration tests (Vitest, `src/tests/integration/*.test.ts`) against it for FUNC-007 (double save = one row), FUNC-012/019 (stale version → `CONFLICT`), FUNC-013 (no row and no object after delete), FUNC-017/018 (`MIXED_SALES_METHOD`), and FUNC-021 (totals with a no-total receipt; RM0.10 + RM0.20 = RM0.30).
  5. Add the two unit tests still required by TASK-012 (mocked client: `CONFLICT` mapping; delete stops on remove error).
  6. Walk the main screens in a browser against the local stack: TEST-001–003, 005–011, 015–019, 021–025, 030, 031, 033, 036–038, 046, 047, 050–055. Record results in `progress_log.md` §6 with the commit hash and browser.
- **Expected output:** SQL test file, integration tests, filled §6 test table, report in §5.
- **Acceptance:** migrations apply cleanly; all SQL and integration tests pass; failures logged as ISS with a fix task. `npm test` stays green without Docker (integration tests skipped when the local stack is not running).
- **Status:** `Done` (2 Dec; fe8a894). Remaining browser TESTs tracked as FQ-011

---

### TASK-046 · Visual design pass
- **Description:** Apply the visual design in `user_preview.md` §8.7 to all screens. The current UI is functional but too plain.
- **REQ:** 045, 052, 055 · **MOD:** 009, all screens · **FEAT:** 001–015, 019, 020
- **Depends on:** all P1 functional/backend tasks `Done` · **Priority:** P2 (after functions)
- **Instructions:** (1) Replace the colour tokens and type scale in `src/index.css`. (2) Build `AppHeader`, `Icon` (inline SVG), `Card`, `Tile`, `StatCard`, `Tag`, `EmptyState`, and update `Toast`. (3) Apply the screen layouts in §8.7, one commit per screen group (`TASK-046: Home + Login`, `TASK-046: receipts S04–S08`, `TASK-046: sales S09–S10`, `TASK-046: records S11 + privacy`). (4) Change no behaviour, text keys or data calls; this is visual only.
- **Expected output:** styled screens; screenshots of S01, S03, S05, S07, S09, S11 at 390×844 saved in `app/docs/screens/` and linked in the report.
- **Acceptance:** every screen has a header and a title; Home shows the hero button + 2×2 tiles; Records shows 3 stat cards; empty states use `EmptyState`; no new dependencies; contrast ≥ 4.5:1 (checked for the token pairs); `npm test` and build still pass.
- **Status:** `Done` (3 Dec; visual design checked in browser screenshots, `docs/test-evidence/`; FQ-007, FQ-017 closed)

---

### TASK-047 · AI data model, consent and Edge Function
- **Description:** Server side of AI receipt reading.
- **REQ:** 003, 032, 056, 057 · **MOD:** 010, 012 · **FEAT:** 018, 021 · **FUNC:** 031, 032 · **ISS:** 041
- **Depends on:** ILMU API details from the team (step 1) · **Priority:** P1
- **Instructions:** Build layers L4 – L12 exactly as `user_preview.md` §8.8, in the build order of §8.8.16. (1) Record the ILMU endpoint, request format, service name and terms in `progress_log.md` §7.4; if the format is not OpenAI-compatible, adapt only `_shared/ilmu.ts`. (2) Pure modules + unit tests first (`types`, `prompt`, `parse`, `normalise`, `mock`), then `0006_ai.sql`, then `ilmu.ts`, `policy.ts`, `read-receipt/index.ts`. (3) Run locally with `ILMU_MOCK=1`, then with the real key in `supabase/functions/.env` (git-ignored). (4) `scripts/ai-eval.mjs` + `ai-eval/` with 20 made-up receipts and `expected.json`. Never put the key in the repo, docs or chat.
- **Expected output:** migration, function, env example.
- **Acceptance:** review re-runs: function refuses without consent; refuses past limit; returns validated JSON; key absent from repo and `dist/` (TEST-056).
- **Status:** `Done` (2 Dec; AI API checks pass in mock mode; CORS re-checked live in TASK-053)

### TASK-048 · AI screens and privacy notice v2
- **Description:** Client side of AI reading.
- **REQ:** 003, 032, 040 · **MOD:** 002, 003, 012 · **FEAT:** 018, 021, 014 · **FUNC:** 031, 032
- **Depends on:** TASK-047 · **Priority:** P1
- **Instructions:** Build layers L1 – L3 as `user_preview.md` §8.8.2 – 8.8.4: `src/api/ai.ts` (FUNC-031, 032), `S14AiRead.tsx` (consent prompt + reading state, Batal), S05 provenance flags with `tag.aiCheck`, blank missing fields with `hint.aiMissing`, `warn.aiTotalMismatch`, S13 "Kebenaran AI" toggle, privacy notice v2 text with the exact service name, `VITE_AI_ENABLED` flag. New i18n keys in both languages: `msg.aiConsentPrompt`, `btn.aiYes`, `btn.aiNo`, `msg.aiReading`, `tag.aiCheck`, `hint.aiMissing`, `warn.aiTotalMismatch`, `msg.aiFailed`, `label.aiPermission`.
- **Acceptance:** review runs TEST-041 – 044, 058, 059; manual flow unchanged with AI off (TEST-045).
- **Status:** `Done` (3 Dec; AI UI 12/12)

### TASK-049 · AI accuracy check (review)
- **Description:** Measure accuracy before she sees AI suggestions.
- **REQ:** 032 · **TEST:** 057 · **Depends on:** TASK-047, 048 · **Priority:** P1 · **Owner:** Review
- **Instructions:** 20 made-up or redacted Malaysian supplier receipts (mixed BM/EN, some faded). Record per receipt: expected vs suggested supplier, date, total. Pass bar in §8.8.
- **Acceptance:** results table in `progress_log.md` §6; if below the bar, set `VITE_AI_ENABLED=false` for production.
- **Status:** `Done` (3 Dec; supplier 20/20, total 19/20, 0.69 s; dates re-test after FQ-040)

### TASK-050 · Demo video update for AI
- **Description:** Show AI in the demo only if TASK-049 passes and it works live (original blueprint §13: no static mock-ups claiming AI works).
- **Depends on:** TASK-049 · **Priority:** P2 · **Owner:** Team
- **Status:** `Ready` (TASK-049 passed; show AI in the video only if it works live)

---

### TASK-051 · AWS Lambda entry for AI + client switch
- **Description:** Run the AI proxy on AWS Lambda for the live URL, reusing the §8.8 logic.
- **REQ:** 032, 056, 057 · **MOD:** 012 · **FEAT:** 018 · **FUNC:** 031, 033 – 037 · **ISS:** 042
- **Depends on:** TASK-047 · **Priority:** P1 · **Owner:** Development
- **Instructions:** Follow `user_preview.md` §8.9 "Code layout": runtime-neutral `_shared/policy.ts` and `ilmu.ts`; `aws/read-receipt/handler.ts`, `build.mjs`, `README.md`; `npm run build:lambda`; `src/api/ai.ts` uses `VITE_AI_URL` when set. Keep the Supabase Edge Function for local development.
- **Acceptance:** review runs the same unit tests against both entry points; Lambda bundle builds; no secrets in the repo.
- **Status:** `Done` (3 Dec; Lambda v2 probe pass, Secrets Manager, README; deploy in TASK-052)

### TASK-052 · AWS setup (Amplify, Lambda, Secrets Manager, IAM, Budgets)
- **Description:** Create the live environment in ap-southeast-1.
- **REQ:** 044, 047, 053, 056 · **ISS:** 042 · **Depends on:** TASK-005 (hosted Supabase), TASK-051 · **Priority:** P0 · **Owner:** Ming Yau (cloud/backend)
- **Instructions:** Follow the table in `user_preview.md` §8.9. Apply migrations 0001 onwards to the hosted Supabase project first (`app/docs/production-setup.md`). Put the ILMU key and the Supabase service-role key only in Secrets Manager `resitku/ai`.
- **Expected output:** Amplify URL, Lambda Function URL (recorded in `progress_log.md` §7.4; no keys).
- **Status:** `Ready` (TASK-005 first)

### TASK-053 · Live backend verification (review)
- **Description:** Prove the deployed backend works before the demo.
- **Depends on:** TASK-052 · **Priority:** P0 · **Owner:** Review
- **Instructions:** Run the 10 checks in `user_preview.md` §8.9 "Verification", then GATE-B (TASK-033) on the live URLs.
- **Status:** `Blocked (TASK-052)`

---

### TASK-054 · Handover document
- **Description:** `HANDOVER.md` for the team; spec in the Current assignment.
- **Depends on:** Current assignment items 1–11 · **Priority:** P1 · **Owner:** Development
- **Acceptance:** all 11 sections present; review can follow it to run the app and tests on a clean machine.
- **Status:** `Done` (3 Dec; 1f9173e. Checked 3 Dec: a new teammate set up a clean Windows machine from it and got Vitest 97/97, pgTAP 20/20, build and oxlint green)

### TASK-055 · Push to GitHub and hand off
- **Description:** Push the base to the team GitHub repo and hand it over.
- **Depends on:** TASK-054, pre-push check · **Priority:** P0 · **Owner:** Ming Yau (with Development)
- **Instructions:** Create the repo (private), add the remote, push `main`; add Teammate A and B as collaborators; protect `main` (pull requests only). Confirm no secrets are in the history.
- **Status:** `Review`: pushed (4e6fb3f). Still to confirm: Teammate A and B added as collaborators; `main` protected (pull requests only)

---

## PHASE 6: Refinement and final validation

### TASK-037 · Fix findings
- **Depends on:** TASK-032 – TASK-036 · **Priority:** P1
- **Instructions:** Fix only logged ISS / Fix-queue items assigned to this task. Re-run affected tests.
- **Acceptance:** all re-run tests pass.
- **Status:** `In progress`: gap round 1 (FQ-047 – FQ-075), see Current assignment

### TASK-038 · Daily total mode
- **REQ:** 019, 036 · **MOD:** 005 · **FEAT:** 010 · **FUNC:** 018 · **TEST:** 026, 027
- **Depends on:** TASK-022; ISS-004 decided "daily" or "both" · **Priority:** P3
- **Note:** if she chooses daily total **only**, this task becomes P1 and moves before TASK-022.
- **Status:** `Done` (2 Dec; browser walk + DB tests re-run)

### TASK-039 · Monthly total
- **REQ:** 037 · **MOD:** 007 · **FEAT:** 013 · **FUNC:** 021, 027
- **Depends on:** TASK-024; ISS-007 · **Priority:** P3 (recommended; small change)
- **Acceptance:** month tab shows correct totals for a seeded month.
- **Status:** `Done` (3 Dec; section B browser tests)

### TASK-040 · Language switch
- **REQ:** 039 · **MOD:** 009 · **FEAT:** 016 · **TEST:** 040
- **Depends on:** TASK-029; ISS-003 · **Priority:** P3
- **Status:** `Done` (2 Dec; browser walk + DB tests re-run)

### TASK-041 · Sales resit
- **REQ:** 038 · **MOD:** 011 · **FEAT:** 017 · **TEST:** 048
- **Depends on:** TASK-022; ISS-006, ISS-016 · **Priority:** P3
- **Instructions (if approved):** add `profiles.business_name` input on S13; resit number per user; render as image for share/download; footer `footer.notEinvoice`.
- **Status:** `Done` (2 Dec; browser walk + DB tests re-run)

### TASK-042 · Demo video and proof of use
- **REQ:** 053 · **OBJ:** 6 · **Depends on:** TASK-036, TASK-037 · **Priority:** P1 · **Owner:** team
- **Instructions:** Follow original blueprint §13A (≤ 2:00). Hide sensitive details. No AI claims. Keep proof of consent privately.
- **Acceptance:** video ≤ 2 min, in EN or BM; shows real save, find, sale, records, failure handling.
- **Status:** `Blocked`

### TASK-043 · Final audit and submission
- **Depends on:** all P1 tasks · **Priority:** P0 · **Owner:** team
- **Instructions:** Run the final audit (all REQ, FEAT, FUNC, TEST, open ISS) and write the audit report in `progress_log.md` §11. Humans submit before 8 Dec 11:59am MYT [verify].
- **Acceptance:** audit report shows all P1 REQs verified; submission confirmation recorded.
- **Status:** `Blocked`

### TASK-044 · Keep live until 14 Dec
- **REQ:** 053 · **ISS:** 029 · **Depends on:** TASK-043 · **Priority:** P1
- **Instructions:** Do not push risky changes after submission. Open the app daily so the Supabase project is not paused. Reset judge demo data if needed.
- **Acceptance:** link works on 14 Dec.
- **Status:** `Blocked`

### TASK-056 · Enhancement round 1: Account page and Privacy fixes
- **REQ:** 002, 039 · **MOD:** 001, 002, 009, 011 · **FEAT:** 023 (new), 014, 016, 017, 021
- **Description:** FQ-081 – FQ-085 (CL-022): Account page S16 from a top-right Home button; business name, language and Log out move there from S13; S13 AI card text; business-name hint and toast; set the business name on the resit.
- **Depends on:** gap round 1 merged · **Priority:** P2 · **Owner:** Development (Ilmu Code)
- **Acceptance:** the tests in FQ-081 – 085; full local round green; PM browser check of S03 → S16 → Log out, S13 and S12.
- **Status:** `Done` (4 Dec; FQ-081 – 085 Closed, PM review + browser check)

### TASK-057 · Enhancement round 2: Records extras, CSV, Find filters, forgot password, sign-up
- **REQ:** 007, 012, 023, 037, 059 – 062 · **MOD:** 001, 004, 007 · **FEAT:** 024 – 029 (new), 007, 012
- **Description:** FQ-086 – FQ-093 (CL-023, CL-024): sign-up (S19) and Login spacing added by the owner; best sellers, spending by category and earlier periods on Records; monthly CSV export; Find category / total filters and sort; forgot password (S17, S18) plus the hosted-Supabase setup note.
- **Depends on:** enhancement round 1 merged (PR #3) · **Priority:** P2 · **Owner:** Development (Ilmu Code)
- **Acceptance:** the tests in FQ-086 – 093; sign-up → consent → Home; full local round green; PM browser check of S11 (periods, best sellers, categories, CSV), S07 filters, and the forgot-password flow with the local Mailpit inbox.
- **Status:** `Done` (4 Dec; FQ-086 – 094 Closed, PM review + browser check)

### Not scheduled
- — (AI receipt reading was scheduled on 2 Dec as TASK-047 – 053 after ISS-008 was reversed, CL-017.)

---

## Suggested timeline (if GATE-A passes on 2–3 Dec)

| Date | Tasks |
|---|---|
| 2 Dec | 001, 002, 003 |
| 3 Dec | 004–013 |
| 4 Dec | 014–020 |
| 5 Dec | 021–028 |
| 6 Dec | 029–035 |
| 7 Dec | 036, 037, (038–041 if decided), 042 |
| 8 Dec (AM) | 043 |
| 8–14 Dec | 044 |
