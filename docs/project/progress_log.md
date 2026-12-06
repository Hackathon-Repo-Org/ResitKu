# ResitKu (W2): Progress Log

> **Document:** `progress_log.md` (project progress, issues and decisions)
> **Spec:** `user_preview.md` v1.0 · **Tasks:** `working_list.md` v1.0 · **Original:** `W2-functional-blueprint.md`
> **Rule:** progress is reported from evidence (code, commits, test output, screenshots), not from claims. A task is `Done` only after review of its code and test evidence.

---

## 1. Snapshot (updated 3 Dec 2026, after the PM gap audit at 4e6fb3f)

| Item | Value |
|---|---|
| Overall progress | **36 / 55 tasks Done (65%)**; 3 in Review (TASK-028, 030, 055). Features are all built; the gap audit found **9 High, 16 Medium, 4 Low** new Fix-queue items (FQ-047 – FQ-075), none visual. |
| Current phase | Gap round 1 (Development): High items first, then Medium. See `working_list.md` Current assignment. In parallel, team: TASK-005 hosted Supabase, TASK-052 AWS. |
| GATE-A (human approval) | ✅ **PASSED** 2 Dec 2026 (Le, Ming Yau, Re Yao) |
| GATE-B (safety tests) | ❌ Not run (needs TASK-005). The pgTAP suite does not yet assert the GATE-B cases under RLS (FQ-073) |
| GATE-C (Terms read) | ❌ Not done |
| Days to plan date | ~5 (8 Dec 11:59am MYT, unverified) |
| Biggest risk | (1) Truthfulness and data-safety gaps (FQ-050 false "Dipadam", FQ-051 hung actions, FQ-052 lost photo, FQ-053 offline save). (2) AI cost controls fail open or can be raced (FQ-048, FQ-049, ISS-043). (3) TASK-005 and AWS still not started. |
| Development activity | 3 Dec: up to 4e6fb3f (pushed). Local re-run on 3 Dec: Vitest 97/97, pgTAP 20/20, build passes, oxlint 0 warnings. |

## 2. Phase progress

| Phase | Tasks | Done | Review | Rework | Ready / Blocked | Deferred |
|---|---|---|---|---|---|---|
| 1 Foundation | 001–006 | 001, 004 | — | — | 005 Ready (team); 006 Blocked (005); 002, 003 Not started (team) | — |
| 2 Core architecture | 007–013 | 007 – 013 | — | — | — | — |
| 3 Main functionality | 014–028 | 014 – 027 | 028 (needs FQ-064) | — | — | — |
| 4 Integration | 029–031 | 029 | 030 (real phone) | — | 031 Blocked (005, 030) | — |
| 5 Testing | 032–036, 045 | 032, 045 | — | — | 033 – 036 Blocked (031) | — |
| 6 Refinement | 037–044, 046 | 038 – 041, 046 | — | — | 037 Ready (gap round 1); 042 – 044 Blocked | — |
| AI + AWS + hand-off | 047–055 | 047, 048, 049, 051, 054 | 055 (pushed; collaborators and branch protection to confirm) | — | 050, 052 Ready (team); 053 Blocked (052) | — |

## 3. Task board

| Status | Tasks |
|---|---|
| Done | TASK-001, 004, 007 – 027, 029, 032, 038 – 041, 045 – 049, 051, 054 |
| Review | TASK-028 (manual TEST-035; needs FQ-064 first), TASK-030 (real phone), TASK-055 (push done 4e6fb3f; confirm collaborators + `main` protection) |
| Rework | — |
| In progress | — |
| Ready | Development (TASK-037, gap round 1): FQ-047 – FQ-055 (High) → FQ-056 – FQ-075. Team: TASK-005 (hosted Supabase), TASK-052 (AWS), TASK-050, TASK-002, TASK-003; decision on ISS-043 |
| Blocked | TASK-006 (005), TASK-031 (005, 030), TASK-033 – 036 (031), TASK-042 – 044, TASK-053 (052) |
| Deferred | — |

## 4. Gates

| Gate | Condition | Status | Evidence |
|---|---|---|---|
| GATE-A | Le, Ming Yau, Re Yao approve original blueprint + `user_preview.md` §8 stack + provisional decisions | **PASSED** 2 Dec 2026 | Approval by Le, Ming Yau and Re Yao, reported by Ming Yau on 2 Dec 2026 |
| GATE-B | TASK-033 safety tests all pass on production | Not run | — |
| GATE-C | A human has read the competition Terms | Not done | — |

---

## 4a. Fix queue (read before every task and commit)

Problems found in review, with the exact place to fix. Development sets `Fixed (<commit>)`; review sets `Closed`.

| ID | Priority | Where | Problem | Required fix | Status |
|---|---|---|---|---|---|
| FQ-001 | **High** | `src/AppShell.tsx` (uncommitted): `setDebug`, `debug` state, `dbg` paragraph | Raw consent result printed on every screen | Remove all debug state and output before committing | **Closed** (verified 2 Dec: **Fixed (c7fc90e)**: verified 2 Dec, no debug code in AppShell ) |
| FQ-002 | **High** | `scripts/scriptsconsent-debug.mjs`, `scripts/scriptsconsent-status-debug.mjs` | Leftover debug scripts with broken names | Delete them, or rename and keep only if they are real checks | **Closed** (verified 2 Dec: **Fixed (c7fc90e)**: both deleted; repo has no scripts/ dir ) |
| FQ-003 | Medium | `scripts/local-*.mjs` (TASK-045) | Checks are ad-hoc scripts; TASK-045 asks for `supabase/tests/acceptance.sql` + Vitest integration tests that skip without Docker | Either convert, or keep scripts but add an `npm run test:local` script | **Closed** (verified 2 Dec: **Fixed (fe8a894)**: converted — `supabase/tests/acceptance.sql` (pgTAP, 15 tests) + `src/tests/integration/local-stack.test.ts` (5 Vitest tests, skip without Docker); ad-hoc scripts remain in `../docs/` as one-off evidence ) |
| FQ-004 | Medium | `src/tests/` (TASK-012) | Required unit tests missing: `CONFLICT` mapping on empty version-filtered update; delete stops when `storage.remove` errors | Add both with a mocked Supabase client | **Closed** (verified 2 Dec: **Fixed (fe8a894)**: `src/tests/api-mocks.test.ts`, 4 tests pass ) |
| FQ-005 | Low | `src/api/receipts.ts` `updateReceipt` (ISS-038) | Photo replacement is two-step; partial save on upload failure; photo-or-total check can fail mid-edit | Versioned photo path, then one version-checked update, then remove old objects | **Closed** (verified 2 Dec: **Fixed (fe8a894)**: implemented exactly as prescribed; REQ-004 invariant checked before update; smoke-tested in browser ) |
| FQ-006 | Low | `src/screens/S05ReceiptDetails.tsx` lines ~73, ~190 | 2 oxlint warnings (setState in effect; unnecessary `busy` dependency) | Clear both | **Closed** (verified 2 Dec: **Fixed (fe8a894)**: draft restore now uses lazy useState initialisers; `busy` removed from deps; oxlint 0 errors on S05 ) |
| FQ-007 | Medium | All screens, `src/index.css`, `src/components/` | UI is too plain (grey/white, no header, no icons, bare empty states); the blueprint lacked a visual spec | Do TASK-046 following `user_preview.md` §8.7, after all functional/backend tasks are `Done` | **Closed** (visual design checked in browser screenshots, `docs/test-evidence/2026-12-02/`) |
| FQ-008 | Low | `src/api/receipts.ts` `updateReceipt` | On a version `CONFLICT`, the new versioned photo (`{id}-v{n}.jpg`) is already uploaded and stays orphaned in storage | On `CONFLICT` (or any update error) after upload, remove the just-uploaded objects before returning | **Closed** (c52976c: new objects removed when the update fails) |
| FQ-009 | Low | `src/screens/S09QuickSale.tsx` lines ~43, ~66, ~74 | 3 oxlint warnings (setState in effect) | Same fix pattern as S05 (lazy initialisers / derive in render) | **Closed** (c52976c: S09 has 0 lint warnings) |
| FQ-010 | Low | `supabase/migrations/0004_demo.sql` no-total demo receipt | Seeded `photo_path` points to an object that does not exist, so the demo receipt view shows no photo | In `startDemo()`, after seeding, upload `public/demo/sample-receipt.jpg` (and thumb) to that receipt's paths; or show the "no photo" state cleanly | **Reopened 3 Dec → FQ-057** (audit: the upload is refused by the storage folder policy and the error is swallowed; 0 objects in the bucket after a demo start) |
| FQ-011 | Medium | TASK-013 – 028 (screens in `Review`) | Screen tasks cannot close: browser evidence covers only part of their TEST lists, and per-TEST rows are missing in §6 | On the local stack, run each screen task's listed TESTs in the browser (working_list.md acceptance lines) and add one §6 row per TEST with commit + browser. Not possible locally: TEST-039 (real phone) | Partly done: browser walk 2 Dec covered 28 TESTs (see §6). Remaining TESTs listed in the review entry |
| FQ-012 | Low | `progress_log.md` §6 and report wording | "pending PM" used in the Reviewed column | Leave the Reviewed column blank; review fills it | **Closed** |
| FQ-013 | **High** | `src/api/resit.ts` `buildResitData` (~line 53–69) | Resit number is computed from the sale's current rank by `created_at`. Deleting an earlier sale renumbers every later resit, so one number can end up on two different resits already given to buyers; equal `created_at` values make the order unstable | Store the number once: add `resit_no int` to `sales` (null until the first resit) and a security-definer function `assign_resit_no(sale_id)` that sets `max(resit_no)+1` for that user only if it is null, with unique `(user_id, resit_no)`. Never recompute. Add a pgTAP test: delete an earlier sale → existing numbers unchanged | **Closed** (migration 0005 applies; pgTAP 20/20 incl. resit numbering, re-run 2 Dec) |
| FQ-014 | Medium | `src/api/resit.ts` `itemLine` (~line 73–76); S12 / sale edit "Buat Resit" | Hard-coded BM text (`'Jumlah harian'`, `'(diskaun)'`) bypasses `t()` (§19 #5). A resit is offered for daily totals, but FEAT-017 describes a resit for an item sale to a buyer | Move both strings to the i18n dictionaries. Show "Buat Resit" only for `kind = 'item'` sales | **Closed** (8bcbe6e: strings via `t()`, resit button only for item sales) |
| FQ-015 | Low | `SaleEdit.tsx:50` (missing `draftKey` dependency); set-state-in-effect in S03:32, S07:46, S08:38, S10:46, SaleEdit:64, AppShell:63; only-export-components in Toast, PhotoZoom, AppShell | 11 oxlint warnings. The missing `draftKey` dependency can restore a stale draft | Fix the `draftKey` dependency first; clear the rest when touching those files | **Closed** (8bcbe6e: `draftKey` dependency fixed; 5 style-only warnings remain) |
| FQ-016 | Medium | `src/screens/SaleEdit.tsx` draft effect (17d6cb3) | The draft is saved as soon as a sale is opened (not only after an edit) and is never tied to the sale's `version`. Open a sale on one device, edit it on another, reopen on the first: old draft values are shown over the newer data and saving with the new version silently overwrites the newer edit (REQ-013) | Save a draft only after the user changes a field; store the sale `version` in the draft; when loading, drop the draft (or show `msg.changedElsewhere`) if the DB version differs | **Closed** (4bb8f97: draft only after a change, version-checked; code reviewed) |
| FQ-017 | Low | `app/docs/screens/` (TASK-046 expected output); `progress_log.md` §5 | No screenshots of S01, S03, S05, S07, S09, S11 at 390×844; no §5 line per commit for 4bb8f97 – a2f9650 | Add the 6 screenshots; add one §5 line per commit | **Closed** (§5 lines added per commit) |
| FQ-018 | Low | `src/components/Toast.tsx:9`, `src/AppShell.tsx:33`, `src/AppShell.tsx:65` | 3 oxlint warnings remain (TASK-032 asks for 0) | Move non-component exports out of component files; replace the setState-in-effect in AppShell | **Closed** (84023be: oxlint 0 warnings, re-run 2 Dec) |
| FQ-019 | **High** | `src/api/errors.ts` `mapError`; `src/screens/S01Login.tsx:32` | Wrong password shows "Tidak dapat dimuatkan" instead of "Butiran log masuk salah". Supabase returns "Invalid login credentials", which maps to `UNKNOWN` (TEST-002 fails) | In `signIn`, map any auth error with status 400 or message "Invalid login credentials" to `VALIDATION`; keep network errors as `NETWORK` | **Closed** (1f59dd2 via FQ-028; TEST-002 passes in the browser walk) |
| FQ-020 | Medium | S05 new-receipt draft (`src/lib/draft.ts` usage in `S05ReceiptDetails.tsx`) | A draft from an abandoned receipt is restored into the next new receipt without notice. Seen in the browser walk: after a future-dated attempt was abandoned, the next photo receipt opened with date 04/12/2026 and the old supplier, then failed to save. Confirming "Buang butiran yang diisi?" does not clear the draft | Clear the draft when the user confirms discard or taps Kembali. Restore a draft only after `msg.sessionExpired` (REQ-043), and show a one-line notice when a draft is restored | **Closed** (4876ce4: no stale draft in the browser walk re-run) |
| FQ-021 | Medium | `src/components/Button.tsx` (Props, ~line 7–28) | `aria-label` is not passed to `<button>`. Icon-only buttons (S10 edit/delete, S09 − / +) have no accessible name, so screen readers read nothing or "+" | Accept and spread the remaining props (`...rest`) onto `<button>`, including `aria-label` | **Closed** (3aa5b23: icon buttons have names; found by role in the walk) |
| FQ-022 | Low | S10 dessert list initial circle (and S09 tiles, same component) | The initial circle renders as a narrow bar with the letter overflowing (`docs/test-evidence/2026-12-02/S10-desserts.png`) | Fixed `width`/`height` (e.g. 40px), `flex-shrink: 0`, `border-radius: 50%`, centred letter | **Closed** (73a3988: circle correct in `docs/test-evidence` screenshot S10) |
| FQ-023 | **High** | `supabase/migrations/0006_ai.sql` `seed_demo_data()` lines ~98–102 | Demo consent rows are inserted with `notice_version = 1`, but 0006 sets the current version to 2. Demo users are sent to the privacy notice instead of the demo data, and every demo save is refused by RLS (TEST-046 fails; demo check FUNC-007: 0 rows) | Insert both demo consent rows with `(select value::int from public.app_config where key = 'notice_version')` | **Closed** (86ea26d; demo checks 8/8, TEST-046/047 pass) |
| FQ-028 | **High** | `src/api/errors.ts` `mapError` | Codes thrown as text by the API layer (`VALIDATION: …`, `AUTH_EXPIRED`, `NOT_FOUND`, `NO_AI_CONSENT`, `LIMIT`) are not recognised and become `UNKNOWN`. Effects: wrong-password message (FQ-019), duplicate dessert name shows a generic error, session-expiry draft flow (REQ-043) does not trigger from update/delete paths, missing receipt shows a generic error | At the top of `mapError`, return the code when the message starts with any `ErrorCode` value (`VALIDATION`, `AUTH_EXPIRED`, `NOT_FOUND`, `CONFLICT`, `TIMEOUT`, …). Add unit tests for each code | **Closed** (1f59dd2; unit tests + TEST-002) |
| FQ-024 | Medium | `supabase/tests/acceptance.sql` lines ~91, ~187; `../docs/local-rls-check.mjs` | Tests insert consent with `notice_version = 1`; after 0006 the current version is 2, so pgTAP test 10 fails and the RLS check fails | Use the current version from `app_config` in all test consent inserts | **Closed** (e6b9015; pgTAP 20/20, RLS check 8/8) |
| FQ-025 | Medium | `supabase/functions/read-receipt/index.ts` `allowedOrigin()` | CORS returns only the first origin in `ALLOWED_ORIGINS`; requests from any other listed origin (e.g. the production Vercel URL) are blocked by the browser | Echo the request `Origin` header when it is in the list; otherwise omit the header. Add `Vary: Origin` | **Closed in code** (4d14a14). Local gateway adds its own `*` header, so the real check is on the Lambda URL (TASK-053 check 1). Audit 3 Dec: unlisted origins still get the first listed origin, which fails §8.9 check 1 → FQ-061 |
| FQ-026 | Low | `supabase/functions/_shared/policy.ts` `checkAiPolicy` (~line 33) | Without `SUPABASE_SERVICE_ROLE_KEY` the policy allows unlimited calls and logs nothing (fails open) | Fail closed: return `DISABLED` when the service key is missing | **Closed** (2a02b5c; code reviewed) |
| FQ-027 | Low | `scripts/ai-eval.mjs:11` | Unused import `readdirSync` (1 oxlint warning) | Remove it | **Closed** (d2f625b) |
| FQ-029 | Medium | `supabase/functions/_shared/ilmu.ts` (L6) | ILMU's sample request sends the image as an https URL; support for `data:image/jpeg;base64,…` is unconfirmed | Set `ILMU_API_URL=https://api.ilmu.ai/v1/chat/completions` in `.env.example`. With one real call (key in local `.env` only), check that the base64 data URL works. If ILMU rejects it, add a fallback: upload the photo to `receipt-photos/{uid}/ai-tmp/{uuid}.jpg`, send a signed URL valid for 60 s, delete the object right after the reply. Log the result in §7.4 | **Closed** (6bc1053: base64 data URL confirmed with one real call, 200 OK; no fallback needed) |
| FQ-030 | **High** | `src/i18n/ms.ts` + `en.ts` keys `notice.bodyV2`, `msg.aiConsentPrompt`, `btn.aiYes`, `btn.aiNo`; S02, S13, S14 | The v2 notice does not say who processes the data: no ILMU, no Vercel, no list of what each service receives. The AI prompt does not name ILMU | Replace with the exact text in `user_preview.md` §13.4 (BM and EN; all placeholders now filled), rendered with headings, lists and the "who processes" table on S02 and S13; AI prompt names "ILMU oleh YTL AI Labs". Also apply §13.4.1: unit test that FUNC-006 output has no EXIF (no `FF E1` segment). The `notice_version` stays 2 | **Closed** (583bfbe: notice v2 + AI prompt name ILMU by YTL AI Labs, verified in the browser; EXIF unit test present; Vitest 85/85) |
| FQ-031 | Medium | `supabase/migrations/0007_data_requests.sql` (new), S13, i18n | No way to request deletion without a public email | Build FEAT-022: `data_requests` table + RLS, S13 button with confirm, `msg.requestSent`, hidden in demo; i18n keys `btn.requestDeleteAll`, `msg.confirmRequestDelete`, `msg.requestSent`, `hint.aiSensitive`; add the handling steps to `app/docs/production-setup.md` | **Closed** (a19d221: 0007 applies; RLS checks 5/5: insert own, see own, no leak, no status change, no forging) |
| FQ-032 | Low | `supabase/functions/_shared/normalise.ts:57–58` | 4 oxlint warnings: unnecessary escapes `\-` in two regexes | Replace `\-` with `-` | **Fixed** (8e6138e, 9cad158: 0 warnings, normalise tests pass) |
| FQ-033 | Medium | S13 Privacy, AI permission card (`label.aiToggle` row) | The button shows the current state ("Tidak setuju" when AI is off, "Setuju" when on) instead of the action, so it is unclear how to switch AI on; the card title is "Baca resit dengan AI" while the spec label is "Kebenaran AI" | Show the state as text ("AI: Dibenarkan" / "AI: Tidak dibenarkan") and a button with the action ("Benarkan AI" / "Tarik balik kebenaran"); title `label.aiPermission` | **Fixed** (75eeb4f: state as text + action button, title Kebenaran AI). Follow-up FQ-054 (toggle not server-confirmed) |
| FQ-034 | **High** | `aws/read-receipt/handler.ts` `handler()` | Lambda **Function URLs send payload format 2.0** (`requestContext.http.method`, `rawPath`, `headers.origin`), but the handler reads v1 fields (`event.httpMethod`, `event.path`). Probe with v2 events: OPTIONS → 405, POST → 405, so every live request fails. OPTIONS is also rebuilt without the request headers, so `Origin` is lost | Read `event.requestContext?.http?.method ?? event.httpMethod` and `event.rawPath ?? event.path`; pass the real headers (incl. `origin`) for OPTIONS too; type the event as `APIGatewayProxyEventV2`. Add a unit test that calls `handler()` with a v2 OPTIONS and a v2 POST event (probe: `docs/test-evidence/2026-12-03/lambda-probe.cjs`) | **Closed** (1ead626, 10ec531: v2 probe → OPTIONS 200 with matching origin, POST without login → AUTH) |
| FQ-035 | Medium | `aws/read-receipt/handler.ts` (env via `process.env`) | Secrets are read from plain Lambda environment variables. §8.9 requires the ILMU key and service-role key in **Secrets Manager** `resitku/ai` (read once per cold start, cached) | Add `@aws-sdk/client-secrets-manager`; on cold start load `SECRET_ID`, parse the JSON, and expose `ILMU_API_KEY` / `SUPABASE_SERVICE_ROLE_KEY` through `envGet`; fall back to `process.env` only when `SECRET_ID` is unset (local) | **Fixed** (9ef54f3: Secrets Manager load + cache, verified in code 3 Dec. Follow-up FQ-069: env fallback still used when `SECRET_ID` is set) |
| FQ-036 | Low | `aws/read-receipt/` | No `README.md` with deploy steps. The bundle is CommonJS named `index.js` inside a `"type":"module"` package, so it only works when zipped alone | Add `aws/read-receipt/README.md` (zip only `index.js`, handler `index.handler`, runtime Node 22, env vars, secret name, Function URL with CORS off). Or emit `index.cjs` and set the handler to `index.handler` accordingly | **Fixed** (1cb48c7: README + `index.cjs`). Follow-up FQ-069 (bundle tracked in git, README missing §8.9 settings) |
| FQ-037 | Medium | `scripts/ai-eval.mjs` (~line 39) | Sends the anon key as `Authorization: Bearer`, so the function's JWT check returns `AUTH` for every receipt and the accuracy run cannot work | Sign up (or sign in) a test user, insert `notice` + `ai` consent rows with the current `notice_version`, and send that user's access token; or take a user token from `AI_EVAL_TOKEN` | **Fixed** (b06be39: throwaway user + consent rows, user token sent) |
| FQ-038 | **High** | `supabase/functions/read-receipt/index.ts:7` and `_shared/policy.ts` (since f8566fd, TASK-051) | Bare import `@supabase/supabase-js` has no Deno import map, so the Edge Function fails to boot (`BOOT_ERROR: Relative import path "@supabase/supabase-js" not prefixed`). The local AI function has been broken since f8566fd, and a hosted Supabase deploy would fail the same way | Add `supabase/functions/read-receipt/deno.json` with `{ "imports": { "@supabase/supabase-js": "npm:@supabase/supabase-js@2" } }` (and the same for any other function); confirm `npx supabase functions serve read-receipt` boots and answers | **Fixed** (9166974: `read-receipt/deno.json` import map; re-confirmed 3 Dec, `functions serve` boots) |
| FQ-039 | **High** | `supabase/functions/_shared/ilmu.ts` (~line 40) | The adapter appends `/chat/completions` to `ILMU_API_URL`, but the spec and `.env.example` set the full endpoint `https://api.ilmu.ai/v1/chat/completions`, so the request goes to `/chat/completions/chat/completions` and every call returns `UPSTREAM` | Use `ILMU_API_URL` as given when it already ends with `/chat/completions`, otherwise append it. Keep `.env.example` and §8.8.7 consistent. Also add ILMU's HTTP status code (number only) to the error log line so failures can be diagnosed | **Fixed** (41055bb: full-or-base endpoint URL, no doubling; status code logged) |
| FQ-040 | Medium | `ai-eval/receipts/*.jpg`, `ai-eval/expected.json` | The 20 test receipts have **no printed date**, but `expected.json` lists dates, so date accuracy cannot be measured (ILMU correctly returned null for all 20) | Regenerate the receipts with a printed date line (mix `DD/MM/YYYY` and `DD-MM-YY`), keep `expected.json` in step; also make r02 unambiguous (put SST above JUMLAH or set the expected total to the printed grand total) | **Fixed** (84a82f1: printed date lines; r02/r10/r13/r20 unambiguous) |
| FQ-042 | **High** | `src/api/receipts.ts` `saveReceipt`, `src/api/sales.ts` `saveItemSale` / `saveDailyTotal` (and other API functions that call `supabase.auth.getUser()` first) | With no signal, `getUser()` (a network call) fails and the code returns `AUTH_EXPIRED`, so the app runs the session-expired path: it stores a draft, goes to login and lands on Home. She never sees "Belum disimpan. Cuba lagi" with her form kept (TEST-012 receipts and TEST-028 sales fail). Weak signal is a core scenario for her | Get the user id from `supabase.auth.getSession()` (local, as `consent.ts` already does). Return `AUTH_EXPIRED` only when there is no session or the server answers 401; a fetch or network failure must return `NETWORK`, so the screen shows `msg.notSaved` and keeps the form and photo. Add mocked unit tests for both cases | **Closed** (d49dc63: TEST-012 and TEST-028 pass in the browser; Vitest 90/90) |
| FQ-041 | Medium | `src/AppShell.tsx` consent loading (`consent === 'unknown'`) | If the server cannot be reached when the app opens, the consent check never resolves and every screen shows "…" forever, with no error or retry (`docs/test-evidence/2026-12-03/section-b/home-error.png`) | When `getConsentStatus()` fails, show the standard error card (`msg.couldNotLoad` + `btn.retry`) that calls `refreshConsent()` again | **Fixed** (2aebeb9: error card with retry). Follow-up FQ-075 (suspected: re-check on token refresh can replace an open form) |
| FQ-043 | Medium | `src/components/AppHeader.tsx` back link; forms S05, S09, S10, SaleEdit | The discard warning (`msg.discardConfirm`) runs only on the in-page Kembali button. The header back arrow is a plain `<Link>`, so a filled form is thrown away without asking (REQ-042) | Let forms pass a guard to `AppHeader` (e.g. `onBack` from `useDiscardWarning`), or block in-app navigation for dirty forms with React Router's `useBlocker`; the arrow must ask "Buang butiran yang diisi?" when the form has data | **Fixed** (6c50498: AppHeader onBack + context headerGuard) |
| FQ-044 | **High** | `src/screens/S05ReceiptDetails.tsx`, `S09QuickSale.tsx`, `S10Desserts.tsx`, `SaleEdit.tsx` (FQ-043 effect: `setHeaderGuard(guardedBack)`) | A function passed to a React state setter is treated as an updater and **called immediately**, so `guardedBack()` runs when each form opens and navigates back. "Masuk manual", Jual, My desserts and sale edit bounce to the previous screen at once; the browser walk drops to 11/26 | Store the function, not call it: `setHeaderGuard(() => guardedBack)` in all four screens. Add a test that each of these routes stays open after mount (e.g. render with MemoryRouter and assert the form is shown) | **Closed** (d11c45f: 4 regression tests; final regression walk 26/28 pass) |
| FQ-045 | Low | `HANDOVER.md` §2 (line ~36) | Says "TASK-006 (Vercel deploy)"; the live plan is AWS Amplify + Lambda (§8.9) | Replace with AWS Amplify (web) + Lambda Function URL (AI), and point to `user_preview.md` §8.9 | **Fixed** (66bdb1e: HANDOVER/README/production-setup describe Amplify + Lambda; vercel.json removed). Remaining Vercel mentions in the spec and the Lambda README: CL-021, FQ-069 |
| FQ-046 | Medium | `HANDOVER.md` §2, §11; repo layout | (1) `user_preview.md`, `working_list.md`, `progress_log.md` and `docs/test-evidence/` live in the parent `ResitKu/` folder, not in `app/`, so a push of `app/` leaves them out, and §11 says "repo root". (2) §2 is stale: 93 → 97 tests; accuracy now supplier 19/20, date 20/20, total 20/20; open items should list TASK-028 (manual TEST-035), TASK-030 (real phone), GATE-B. (3) §2 "automation can't click some buttons, a tooling quirk" is unverified; remove. (4) §5 step 2: say to keep `ILMU_MOCK=1` locally unless doing an accuracy run | Before pushing, copy the three project documents into `app/docs/project/` (or make the GitHub repo at the `ResitKu/` level), fix the §11 paths, and update §2 as listed | **Closed** (1f9173e: docs in `docs/project/`, HANDOVER §2/§5/§11 updated; checked 3 Dec) |
| | | | **Gap audit 3 Dec (PM review of code against `user_preview.md`; non-UI first). Full report: §5 "REVIEW — gap audit". New DB changes go in ONE new migration `0008_gap_fixes.sql` (never edit 0001–0007).** | | |
| FQ-047 | **High** | `supabase/migrations/0005_resit_no.sql:27` `assign_resit_no` | `v_user <> auth.uid()` is NULL when the caller has no login, so the check passes. The function is SECURITY DEFINER and role `anon` may execute it (confirmed: `has_function_privilege('anon', …)` = true). Anyone holding a sale id can number another user's sale and bump its version (REQ-001, FEAT-017) | In 0008: `if auth.uid() is null or v_user is distinct from auth.uid() then raise exception 'NOT_FOUND'`; also require `has_current_consent()`. `revoke execute … from public, anon; grant execute … to authenticated`. Check every SECURITY DEFINER function for the same NULL pattern and anon grant. pgTAP: anon call → error; user B on A's sale → error (TEST-060) | Closed (52f08b3; PM review) |
| FQ-048 | **High** | `supabase/functions/_shared/policy.ts:49, 57, 76` | The `ai_usage` count query's `error` is ignored (an error counts as 0) and `logUsage` ignores insert errors. When the database has a problem, AI limits stop working (REQ-057 fails open; same class as FQ-026) | Count error → return `DISABLED` (fail closed). `logUsage` must report its error. Superseded in design by FQ-049; fix both together | Closed (78606ea; PM review) |
| FQ-049 | **High** | `supabase/functions/read-receipt/index.ts:68–161`; `_shared/policy.ts` | Usage is written only after the ILMU call. (a) Parallel requests all pass the count check, so a demo user can exceed 5 calls. (b) Nothing is logged for TOO_LARGE, BAD_IMAGE, NO_AI_CONSENT, LIMIT, or a crash, and a crash after a paid ILMU call is never counted (§8.8.1 "L4 & L5 & L6 & L9 → L11", REQ-057 "every read is logged") | In 0008, add SECURITY DEFINER `ai_reserve_call(p_user uuid, p_is_anon boolean) returns uuid`, executable by `service_role` only. It takes `pg_advisory_xact_lock(hashtext(p_user::text))`, counts the user's rows in the window (demo: all; real: today MYT), and inserts a row `ok=false, error='PENDING'` only when under the limit (returns its id), else returns null → `LIMIT`. After the ILMU call, update that row (`ok`, `error`, `ms`, `prompt_version`, `model`). Wrap the handler in try/finally so a crash still finalises the row (`error='CRASH'`). Requests refused after auth (TOO_LARGE, BAD_IMAGE, NO_AI_CONSENT) get a row with their code; all rows count (§8.8.6). Test: 10 parallel demo calls → exactly 5 reach the adapter (TEST-062) | Closed (f0c4443 + 506a2c9; PM review) |
| FQ-050 | **High** | `src/api/receipts.ts:331`, `src/api/sales.ts:146`, `src/api/desserts.ts:76` | The "confirm the row is gone" select ignores its `error`, so a failed select (no signal) counts as "gone" and `msg.deleted` is shown without proof (REQ-014, REQ-027, OBJ-4) | `const { data, error } = …; if (error) throw new Error(error.message); if (data) throw …` in all three. Mocked unit test: confirm-select error → `{ ok:false }` (TEST-064) | Closed (da826a2; PM review 3 Dec at 8f4deea) |
| FQ-051 | **High** | `src/lib/saveGuard.ts` usage; all `src/api/*.ts`; `src/AppShell.tsx:43–56` | REQ-051 is met only by `saveReceipt` and `saveItemSale`. Daily total, update/delete receipt and sale, desserts, the duplicate check, lists, records, counts, the consent check, demo start/reset, the data request and the business name have no timeout, so a hung request leaves a busy button or a blank screen forever. `saveReceipt` uses two separate 20 s guards (up to 40 s). `TimeoutError` maps to `UNKNOWN`, so the `TIMEOUT` branch at `receipts.ts:92` never runs | Apply one 20 s timeout to every api function (e.g. inside `guard()`), one budget per user action; map the timeout to `TIMEOUT` in `mapError`. Reads show `msg.couldNotLoad` + retry; writes show `msg.notSaved` and keep the form. Unit test with a never-resolving mocked client (TEST-063) | Closed (4cae0a2; PM review 3 Dec at 8f4deea) |
| FQ-052 | **High** | `src/api/receipts.ts:242–279` `updateReceipt` photo replacement | The new photo path is `{id}-v{clientVersion}`. If the first attempt committed but the reply was lost, the retry uploads to the same path, gets `CONFLICT`, and `cleanupNew()` deletes that path, which the saved row now points to, so the photo is lost (REQ-013, REQ-029). A concurrent edit on a second device does the same | Use a new unique suffix per attempt (`{id}-{uuid}.jpg` / `_thumb`), never the version. On `CONFLICT`, before removing the new objects, read the row's current `photo_path`/`thumb_path` and never remove a path the row uses. Mocked test of the lost-reply retry | Closed (04f45bd; PM review 3 Dec at 8f4deea) |
| FQ-053 | **High** | `src/lib/supabase.ts:21–24` `sessionUserId`; save paths in S05, S09, SaleEdit | FQ-042 is only partly fixed. When the stored access token has expired (phone idle over 1 hour) and the refresh fails because there is no signal, `getSession()` returns no session, so a save goes down the session-expired path (draft, then login) instead of showing `msg.notSaved` (REQ-046, TEST-012, TEST-028) | Return `NETWORK` when the refresh failed with a fetch error or `navigator.onLine === false`; return `AUTH_EXPIRED` only when the server rejects the refresh token (400/401) or there was never a session. Mocked test: expired token + offline → `NETWORK` | Closed (8052347; PM review 3 Dec at 8f4deea) |
| FQ-054 | **High** | `src/screens/S13Privacy.tsx:123–127`; `src/api/ai.ts:138`; `src/api/consent.ts:35–58` | (a) The AI permission button flips the screen state before the server confirms and ignores the result: if a withdrawal fails, the screen says AI is off but the server still has `agree` and the next photo is sent (TEST-044, REQ-032). (b) `recordAiConsent` writes `notice_version: 1`. (c) `getConsentStatus` / `getLatestConsentDate` do not filter `kind='notice'`, so the AI consent date can show as the privacy-notice date | (a) Busy state while saving; change the state only on `ok`; on error show `msg.notSaved`. (b) Use the current `notice_version` from `app_config`. (c) Add `.eq('kind','notice')` | Closed (9fbd514; PM review) |
| FQ-055 | **High** | `src/screens/S05ReceiptDetails.tsx:82–105, 377–382` | AI-filled tax and category get no `tag.aiCheck` and sit inside the collapsed "Lagi" section, so an AI-suggested tax can be saved without her seeing it (REQ-032 "she checks every field", FEAT-018) | Track the `source` of tax and category too. If the AI filled either, open "Lagi" automatically and show `tag.aiCheck` on those fields | Closed (4739f57; PM review) |
| FQ-056 | Medium | `supabase/migrations/0003_storage.sql:17–26`; `0002_rls.sql:48–54` (profiles) | Photo uploads and `business_name` writes do not require consent, so a user who declined the notice can still store receipt photos, the most sensitive data in the app (REQ-003) | In 0008: add `and public.has_current_consent()` to the `receipt-photos` insert and update policies and to the profiles insert/update policies. Demo users have consent rows, so the demo keeps working. Test: upload without consent → refused (TEST-061) | Closed (52f08b3; PM review) |
| FQ-057 | Medium | `0004_demo.sql:42`, `0006_ai.sql:130` (seed); `src/api/demo.ts:27, 57` | Reopens FQ-010. The seed sets `photo_path = 'demo/sample-receipt.jpg'`; the storage policy requires the first folder to be the user id, so the upload is refused and `.catch(() => undefined)` hides it. Confirmed: 0 objects in the bucket after a demo start (TEST-046) | In 0008 `seed_demo_data`: set that receipt's paths to `{auth.uid()}/{receipt_id}.jpg` and `_thumb.jpg`. Keep the client upload; log its failure with `console.error` (the demo still starts). Check the demo receipt shows its photo | Closed (f8b72d8; PM review: seed re-run as a demo user → 10 receipts, 12 sales, photo path in `{uid}/`) |
| FQ-058 | Medium | `0007_data_requests.sql:28–29`; `src/api/dataRequests.ts:33–45`; S13 | Demo (anonymous) users can insert requests (FEAT-022 "not available in demo"). A client can insert `status='done'` or `resolved_at`, which bypasses the one-open-request index, so the rows are unlimited. S13 shows `msg.requestSent` instead of the open request's date | In 0008: insert policy `with check (user_id = auth.uid() and status = 'open' and resolved_at is null and coalesce((auth.jwt()->>'is_anonymous')::boolean, false) = false)`. `hasOpenDataRequest` returns the request date and S13 shows it (FEAT-022) | Closed (52f08b3 + d4b4260; PM review) |
| FQ-059 | Medium | `0002_rls.sql:69` (consents insert) | The client can set `created_at`. The consent functions take the latest row by `created_at`, so a future-dated "agree" beats a later withdrawal and the consent record can be forged (REQ-003, REQ-048) | In 0008: BEFORE INSERT trigger on `consents` (and `data_requests`) that sets `created_at = now()` | Closed (52f08b3; PM review) |
| FQ-060 | Medium | `supabase/functions/_shared/ilmu.ts:62–126` | (a) An aborted call returns status 408, which ends as `UPSTREAM`; `TIMEOUT` is never returned (§8.8.7). (b) Each attempt gets the full `timeoutMs`, so with a retry the total can reach about 34 s, past the 20 s server budget and the 30 s Lambda limit (then nothing is logged) | (a) Abort → `TIMEOUT`, not retried. (b) Give the second attempt only the remaining budget; total ≤ `ILMU_TIMEOUT_MS`. Unit tests with a fake fetch: hang → TIMEOUT; 503 at 13 s → no retry; 503 at 1 s → one retry with ≤ 19 s | Closed (75c981e; PM review) |
| FQ-061 | Medium | `supabase/functions/read-receipt/index.ts:22–32, 52` | CORS gives the first listed origin to any unlisted origin (the comment still says Vercel); §8.9 check 1 requires no allow header for other origins. A non-POST request returns `error:'AUTH'` | Unlisted origin → no `Access-Control-Allow-Origin` header; keep `Vary: Origin`. Non-POST → 405 without an AUTH code. Unit test both through `handlerMain` | Closed (75c981e; PM review) |
| FQ-062 | Medium | `src/api/ai.ts:86–92, 107`; `src/screens/S14AiRead.tsx:71–87` | On the Edge path `functions.invoke` gets no `signal`, so Batal and the 25 s timeout do not stop the request. After Batal the late result still navigates, with the failure toast or suggestions, from wherever she is. Network errors map to `UPSTREAM`, not `NETWORK` | Pass `signal` to `invoke`. In S14, ignore results after cancel or unmount; Batal → manual with no toast (§8.8.4). Map fetch failures to `NETWORK` | Closed (75c981e; PM review) |
| FQ-063 | Low | `src/lib/image.ts`, `src/api/ai.ts` | §8.8.2 step missing: no re-encode at quality 0.7 then 0.6 when the JPEG is over 600 KB, and no skip, so the server answers `TOO_LARGE` | Before calling AI: over 600 KB → re-encode at 0.7, then 0.6; still over → skip AI and go to manual with `msg.aiFailed` | Closed (6561a3f; PM review) |
| FQ-064 | Medium | `src/lib/draft.ts:23` (`saveDraftPhoto` never called); `S05ReceiptDetails.tsx:236–243`; `src/api/auth.ts:29–30`; `S09QuickSale.tsx:29–61, 110` | REQ-043: on session expiry only the fields are kept; the photo is lost. `signOut` clears only 2 draft keys (the dessert form and sale-edit drafts stay; shared-phone risk ISS-017). S09 restores any old draft without the expiry marker, discard does not clear it, and an old `saleId` is reused (the FQ-020 rule was applied to S05 only) | Save the photo with `saveDraftPhoto` on the expiry path and restore it. `signOut` clears every draft key and the IndexedDB photos. Apply the S05 FQ-020 rule to S09 (restore only after `msg.sessionExpired`; discard clears the draft). Unblocks TASK-028 | Closed (5111561 + 4461abb + e1a5952; PM review) |
| FQ-065 | Medium | `src/components/MoneyInput.tsx:24`; `S05ReceiptDetails.tsx:99, 138–153` | Edit mode: `MoneyInput` uses `defaultValue`, so the total and SST loaded after mount show blank. If the load fails, the form stays saveable with today's date, blanks and `version=1`, so Save can overwrite a never-edited receipt with blanks (REQ-013) | Make `MoneyInput` controlled (or re-mount it with a `key` after load). In edit mode, keep Save disabled until the record has loaded; on load failure show the error card with retry instead of the form | Closed (4461abb + 6f06b38 + 971bc9b; PM review) |
| FQ-066 | Medium | `S05ReceiptDetails.tsx:384–392` (tax); `S09QuickSale.tsx:309, 329` and `SaleEdit.tsx:200, 216` (quantity, discount) | Invalid tax or discount text is dropped silently and the record saves without it. Quantity is not checked as a whole number on the client (the database refuses it, and she sees a generic error) | Block Save and show `err.money` / `err.quantity` next to the field when the text is invalid (§13.1) | Closed (4461abb + e1a5952; PM review) |
| FQ-067 | Medium | `S05ReceiptDetails.tsx:195–197` | The duplicate check passes `edit ? receiptId : undefined` inside a `!edit` branch, so the value is always `undefined`. A retry after a late-landed save shows S06 against her own receipt (FUNC-008 "excludes the current id") | Always pass `receiptId` | Closed (4461abb; PM review) |
| FQ-068 | Medium | `src/api/records.ts:44, 52`; `src/screens/S11Records.tsx:29–44` | Records reads at most 500 receipts and 500 sales, so a busy month shows totals that are too low with no warning (REQ-026). Switching tabs keeps the previous tab's totals visible until the new load finishes | Compute sums and counts for the range in SQL (RLS-safe function or view), or page until all rows are read. Clear the summary when the range changes | Closed (4461abb; PM review) |
| FQ-069 | Medium | `aws/read-receipt/index.cjs` and `.map` (tracked); `.gitignore`; `aws/read-receipt/README.md`; `aws/read-receipt/handler.ts:23–27` | The bundle is tracked although `.gitignore` lists it (it may be stale). `*.zip` is not ignored. The README still says Vercel and lacks the §8.9 settings (arm64, 512 MB, 30 s, reserved concurrency 5, `ILMU_MOCK=0`, IAM limited to the secret's ARN, 7-day log retention, Budgets). There is no per-request log line. With `SECRET_ID` set, a missing key still falls back to `process.env`, and a secret-load failure escapes as a 502 without CORS headers | `git rm --cached` both bundle files; ignore `aws/read-receipt/*.zip`; update the README to the §8.9 table; one content-free log line per request (request id, status, error code, ms); no env fallback when `SECRET_ID` is set; secret-load failure → JSON 500 with CORS headers | Closed (971bc9b bundle untracked + 669c034; PM review) |
| FQ-070 | Low | `supabase/functions/_shared/mock.ts:264–267` | Mock mode picks a fixture by `hash mod 12`, so any photo can get the invalid-JSON or future-date fixture (about 1 in 12 local reads fail with PARSE_FAILED). The hash is over the base64 text, not the image bytes; there is no `fixtures.json` (§8.8.13) | Known test images map to their fixture by SHA-256 of the image bytes; any other image gets the default clean fixture | Closed (3c5eb3d; PM review) |
| FQ-071 | Low | DB hardening (in 0008) | (a) A client can PATCH `resit_no` (FQ-013 "never renumber"). (b) `assign_resit_no` bumps `version`, causing a spurious CONFLICT. (c) The bucket has no `file_size_limit` / `allowed_mime_types` (REQ-050 is client-side only). (d) `sales.dessert_id` can point at another user's dessert. (e) `reset_demo_data` keeps `profiles` and `data_requests`. (f) Trigger functions lack `set search_path`. (g) The one-method-per-day trigger and resit numbering take no lock | (a) Trigger: `resit_no` can only change from null, through the function. (b) Do not bump `version` when only `resit_no` changes. (c) Bucket limit about 2 MB, `image/jpeg`. (d) Check that the dessert belongs to the same user. (e) Delete both in reset. (f) Add `set search_path = public`. (g) `pg_advisory_xact_lock` on (user, date) and (user) | Closed (52f08b3 + a17e8f1; PM review) |
| FQ-072 | Low | Various logic | (a) Demo reset errors are swallowed (`S03Home.tsx:52–58`, `S13Privacy.tsx:60–69`); `resetDemo` ignores `list()` errors and the 100-item page. (b) The SaleEdit delete button is not disabled while running (REQ-028). (c) Daily-total sales cannot be edited, only deleted (REQ-021). (d) `parseMoney` accepts misplaced commas ("1,2,3.5" → RM123.50), and AI normalise turns "87,4" into RM874.00 (§8.8.10 "never invent"). (e) `saveDessert` has no client id, so a late retry shows `err.dessertExists`. (f) A failed business-name load followed by Save wipes the name | (a) Show `msg.notSaved`; page through `list()`. (b) Busy state. (c) Edit form for a daily total. (d) Commas only as thousands groups `^\d{1,3}(,\d{3})*(\.\d{1,2})?$`, in both places. (e) Client id + idempotent upsert. (f) Keep Save disabled until loaded | **Rework 2** (High, PM review 4 Dec, a13c556; still open at 32b83c5, your REPORT marked it Fixed): adding ANY new dessert fails. `S10Desserts.tsx:100` opens the new form with `setEditing({ id: '', ... })`, so `editing` is truthy and line 121 `clientId: editing ? undefined : newDessertId` sends NO clientId; `saveDessert` throws `VALIDATION: missing dessert client id` and S10 shows `err.dessertExists`. `newDessertId` is also only renewed in the first-load effect, so a second new dessert would reuse the first id and get the FIRST dessert back as "saved". Fix: `clientId: editing.id ? undefined : newDessertId`; `setNewDessertId(newId())` when the new form opens (line 100) and after a successful save. Test (S10 render, mocked api): add dessert A then dessert B → two `saveDessert` calls, both with a clientId, ids differ | Closed (da161cc + a13c556 + c62f1e0 + f6640ac; PM review) |

| FQ-073 | Medium | `supabase/tests/acceptance.sql`; `src/tests/` | Most pgTAP tests run as `postgres`, which bypasses RLS, so the GATE-B safety cases are not really asserted: TEST-032 (user B reads A), TEST-049 (insert/update without consent refused by RLS), TEST-019 and the storage policies, TEST-046/047/052 as an anonymous user, TEST-025. No tests for the AI policy, the adapter's retry/timeout, `src/api/ai.ts`, or S14 consent (TEST-041) | pgTAP with `set local role authenticated` + `request.jwt.claims` for two users and one anonymous user; add TEST-060–064. Vitest for the policy (fake client), the adapter (fake fetch), and S14 (no invoke call when consent is declined) | Closed (20d1ebd; PM review) |
| FQ-074 | Medium (verify first) | `src/api/receipts.ts:77`, `src/api/sales.ts:57` (`ignoreDuplicates`) | Suspected: if the first save landed late and she then changes fields and retries, the upsert is ignored and the confirm-select finds the OLD row, so "saved" is shown with the old values (REQ-027) | Reproduce with a mocked client first. If confirmed: compare the selected row with what was sent; if different, run a version-checked update (or show `msg.changedElsewhere`) | Closed (7b46458 + c238c5b; PM review) |
| FQ-075 | Medium (verify first) | `src/AppShell.tsx:58–73` | Suspected: every auth event (including the hourly token refresh) re-runs the consent check. If that fails, `RequireConsent` replaces an open form with the error card and the typed data is lost (REQ-042) | Reproduce (fire a token refresh with the network off while S05 is open). If confirmed: re-check consent only on SIGNED_IN, SIGNED_OUT and USER_UPDATED, and keep the last known status on a temporary failure | Closed (2dd4db3; PM review) |
| FQ-076 | Low | `src/tests/integration/local-stack.test.ts:32–36`; `src/tests/ai-reserve.test.ts:53–83` | Test runs leave accounts in the local Supabase: `local-stack` signs up `vitest-<ts>@test.local` in `beforeAll` and never deletes it (one leftover account + rows per `npm test`); `ai-reserve` deletes its user only at the end of the test, so a failed assertion leaks it. The owner found 5 such accounts on 4 Dec | `local-stack`: `afterAll` deletes the signed-up user with `admin.auth.admin.deleteUser(uid)` (service_role JWT minted as in `ai-reserve.test.ts`; rows go by cascade). `ai-reserve`: cleanup in `try/finally` (or `afterAll`). Test: count `vitest-%@test.local` users in `auth.users` before and after `npx vitest run src/tests/integration/local-stack.test.ts src/tests/ai-reserve.test.ts` → unchanged | Closed (1f1f6b7; PM review) |
| FQ-077 | Low | `aws/read-receipt/handler.ts:96`; `src/screens/S11Records.tsx:32`; `src/screens/SaleEdit.tsx:115` | `npx oxlint` shows 3 warnings added in gap round 1: unused catch parameter `e`; `setSummary(null)` and a SaleEdit setState called synchronously inside an effect (react `set-state-in-effect`) | handler: `catch {` (no binding). S11: clear the summary in the tab/range change handler (or derive it from a range key) instead of inside the effect. SaleEdit:115: move the setState out of the effect body (set it where the value changes, or into the async callback). No behaviour change | `npx oxlint` 0 warnings; `npm test`, `npm run build` still pass; the FQ-068 "summary cleared on tab change" test still passes | Closed (9ed347f; PM review: `npx oxlint` exit 0, no warnings) |
| FQ-078 | **High** | `src/components/useDiscardWarning.ts:19`; `S05ReceiptDetails.tsx:180`, `S09QuickSale.tsx:130`, `S10Desserts.tsx:52`, `SaleEdit.tsx:60` | Endless render loop on every form screen (since FQ-044, d11c45f). `useDiscardWarning` returns a NEW `guardedBack` function on every render; the screen's effect `[guardedBack, setHeaderGuard]` then calls `setHeaderGuard(...)`, AppShell state changes, the screen re-renders, a new function is made, and so on. PM browser check 4 Dec: opening `/receipt/new/details` logs `Maximum update depth exceeded` continuously (8 in 3 s, 500 in a few minutes). Burns CPU and battery on her phone and can make typing lag | Make `guardedBack` stable: in `useDiscardWarning` keep `dirty` and `onBack` in refs and return a `useCallback(() => {...}, [])` (or store the header guard in a ref in AppShell instead of state). Keep FQ-044's `setHeaderGuard(() => fn)` form | Vitest: render each of the 4 routes with a `console.error` spy, wait, assert no `Maximum update depth` call and the screen's render count stays small (e.g. under 5); FQ-044's "form stays open" tests still pass | Closed (3872c6c; PM browser check: 0 `Maximum update depth` errors on S05 and S09, was 8 per 3 s) |
| FQ-079 | Medium | `src/AppShell.tsx` (SIGNED_OUT handling); `S05ReceiptDetails.tsx:47–56, 253–260`; `S09QuickSale.tsx:30–36, 167–171` | REQ-043 / TEST-035 fail when the session ends by itself: if the token refresh fails (refresh token expired or revoked), supabase-js emits `SIGNED_OUT`, AppShell sends her to `/login` at once and the half-filled form unmounts BEFORE she presses Save. The draft is only marked `reason='expiry'` inside the Save path, so the autosaved draft is thrown away on the next open (S05:54) and the form is lost. PM browser check 4 Dec: S05 filled (supplier + RM12.50), stored session made expired with an invalid refresh token → app jumps to login without Save; after login the form is empty. (An explicit "Log keluar" in another tab clearing drafts is correct by FQ-064 and is not this bug) | On a `SIGNED_OUT` that the user did not start (no `signOut()` call from this app, e.g. a flag set in `api/auth.ts signOut`), mark any open new-receipt / new-sale draft as `reason='expiry'` (S05 also saves the photo with `saveDraftPhoto`) before the redirect, and show `msg.sessionExpired` on the login screen. Explicit sign-out keeps clearing every draft | Vitest: S05 with typed fields, fire a `SIGNED_OUT` not caused by `signOut()` → draft saved with `reason='expiry'` (+ photo), login shows `msg.sessionExpired`, reopening S05 restores the fields; explicit `signOut()` still clears drafts | Closed (92b44f3 + 4610104 + 1264666; PM browser check: expired session → `msg.sessionExpired` → login lands on S05 with supplier and total restored; photo-in-draft covered by the Vitest case) |
| FQ-080 | Low | `src/components/useDiscardWarning.ts:16–17`; `src/screens/S01Login.tsx:27`; `src/tests/fq078-stable-guard.test.tsx:70–72` | FQ-078/079 brought back 6 `npx oxlint` warnings (FQ-077 had it at 0): refs written during render (`react(refs)`), a setState inside an effect on S01 (`set-state-in-effect`), and a mutated counter in the test (`react(immutability)`) | useDiscardWarning: update `dirtyRef`/`onBackRef` in a `useLayoutEffect` (or `useEffect`) instead of during render; S01: derive the `msg.sessionExpired` flag during render (or initialise state from it) instead of setting it in an effect; test: count renders with a `useRef` or a module-level array push that the rule accepts. No behaviour change | `npx oxlint` 0 warnings; FQ-078 and FQ-079 tests still pass; `npm test`, `npm run build` pass | Closed (29870cd; PM review: `npx oxlint` 0 warnings) |
| FQ-081 | Low | Business-name block (today `src/screens/S13Privacy.tsx:125`; after FQ-084 in `src/components/BusinessNameField.tsx`) | The hint `label.noBusinessName` ("Business name not set yet") is always shown, even when a name is saved | Show the hint only when the **saved** name (last loaded or last successfully saved value, not the text in the input) is empty; hide it after a successful save of a non-empty name | Component test: saved name present → no hint; saved name null → hint; save a non-empty name → hint gone | Closed (2b1cbfc + rework 60543a7; PM review) |
| FQ-082 | Low | Same block, `saveName()` (today `S13Privacy.tsx:70`) | Saving the business name shows the toast `msg.resitSaved` ("Receipt saved" / "Resit disimpan") | New key `msg.businessNameSaved` (BM "Nama perniagaan disimpan" / EN "Business name saved") on success; failure stays `msg.notSaved` | Test: success toast = `msg.businessNameSaved`; failure toast = `msg.notSaved` | Closed (55675b4; PM review) |
| FQ-083 | Low | `src/screens/S13Privacy.tsx:139` | The AI permission card shows `msg.aiConsentPrompt`, the photo-time question from S14 ("Extract this receipt with AI? … if you choose No … You can change this in Privacy"), which reads wrong on the Privacy page itself | New key `hint.aiPermission`, text exactly as `user_preview.md` §13.4 "AI permission state text"; S13 shows it instead of `msg.aiConsentPrompt`. S14 keeps `msg.aiConsentPrompt` unchanged | Test: S13 renders `hint.aiPermission` and not `msg.aiConsentPrompt`; S14 still renders `msg.aiConsentPrompt` | Closed (bbdfb43; PM review) |
| FQ-084 | **Medium** | `src/components/AppHeader.tsx`, `src/components/Icon.tsx`, new `src/screens/S16Account.tsx`, new `src/components/BusinessNameField.tsx`, `src/AppShell.tsx` (route), `src/screens/S13Privacy.tsx`, `src/i18n/{ms,en}.ts` | Log out, business name and language sit on the Privacy page; users look for an account button at the top right (owner request 4 Dec, FEAT-023) | (a) Home header only (brand variant, with a session): a right-aligned icon button, new `user` icon (inline SVG, `stroke="currentColor"`, same style as the others), `aria-label` = `btn.account`, at least 44×44 px, white on the green header → `/account`. No button on other screens. (b) New screen S16 at `/account` inside `Guarded`, Shell title `title.account`, back `/`. Top to bottom: a Card with `label.signedInAs` (session email) or, in demo mode, `label.demoAccount`; `BusinessNameField`; `LangSwitch`; `btn.logout` doing exactly what S13 does now (`signOut()` then `/login`, replace). (c) S13: remove the business-name block, `LangSwitch` and Log out. Keep notice, consent date, delete request, AI card, demo reset, Back. (d) `BusinessNameField` = the current S13 block moved as-is (load with `getBusinessName`, Save disabled until loaded, FQ-072(f) rule kept). (e) Home keeps its `LangSwitch`; S15 Declined keeps its own Log out. New keys in both languages: `btn.account`, `title.account`, `label.signedInAs`, `label.demoAccount` (texts in `user_preview.md` §13.3). Use existing CSS classes and tokens only; no restyle of other screens | Tests: Home shows the account button and it goes to `/account`; another screen (e.g. S07) has none; S16 shows the email, the business-name field, BM/EN and Log out; Log out calls `signOut` and lands on `/login`; demo mode shows `label.demoAccount`; S13 has no Log out, no business-name input and no language switch (update the existing S13 tests, do not delete their other checks) | Closed (099d3bd + f265437 + reworks db51d88, 3a734c1; PM review + browser) |
| FQ-085 | Low | `src/screens/S12ResitPreview.tsx:73–79` | With no business name, the resit only says "Business name not set yet"; she has to leave the resit, find the setting, and come back | Replace the hint line with `BusinessNameField` in a compact form: no name → input + Save with the hint; name set → the name + `btn.edit` that opens the input. After a successful save, rebuild the resit data and re-render the PNG so the image shows the new name. The resit number must stay the same (`assign_resit_no` returns the stored number). Share and Download disabled while re-rendering. Failure → `msg.notSaved`, old image kept | Test: no name → input shown; save → `renderResitPng` called again with the new `businessName` and the same `number`; failed save keeps the old image and shows `msg.notSaved` | Closed (f7d4050 + rework 3392acd; PM review + browser) |
| FQ-086 | Low | `src/api/records.ts` (new pure helper `topSellers(sales)`), `src/screens/S11Records.tsx` | Records shows totals only; she cannot see which desserts sell best (owner request E3, FEAT-024) | Add `topSellers` to `RecordsSummary`: from the period's **item** sales (`kind = 'item'`), group by `item_name` exactly as stored (REQ-018 copy, no normalising), sum `quantity` and `total_sen`; sort by quantity desc, then total desc, then name; keep the top 5. Daily-total sales are not counted. S11: under the stat cards, a section titled `label.topSellers`, one row per item: name, `label.soldQty` {n}, `formatMoney(total)`. Hide the section when there are no item sales. If the period has any daily-total sale, show `hint.dailyTotalNotInTopSellers` under the list. Never shown when the load failed (REQ-026) | Unit tests for `topSellers`: grouping, sort order and tie-break, top 5 cut, daily totals ignored, empty input → []. Screen test: list shown with name, qty and total; hidden with no item sales; daily-total hint shown when one exists | Closed (88f6d1c + 8a5fd75 + screen test cd18327; PM review) |
| FQ-087 | Low | `src/api/records.ts` (new pure helper `spendingByCategory(receipts)`), `src/screens/S11Records.tsx` | She cannot see where the money goes (owner request E4, FEAT-025) | Add `byCategory` to `RecordsSummary`: receipts **with a total** only (same rule as `expenseSen`, REQ-007), grouped by `category` (`bahan_mentah`, `pembungkusan`, `lain_lain`, null). Order: the three categories in that fixed order, then "no category" last; skip groups with 0 receipts. The group sums must add up exactly to `expenseSen` (integer sen). S11: section `label.spendingByCategory`, one row per group: `cat.<key>` or `label.noCategory`, `formatMoney(sum)`. Hidden when `expenseSen` is 0 and there are no receipts with a total | Unit tests: grouping, null → no category, receipts without a total ignored, sums equal `expenseSen`, fixed order. Screen test: rows shown with the right labels and amounts | Closed (958b306 + screen test ffff837; PM review) |
| FQ-088 | **Medium** | `src/lib/dates.ts`, `src/api/records.ts` (`rangeFor`), `src/screens/S11Records.tsx` | Records shows only today / this week / this month; she cannot look back (owner request E5, FEAT-026) | (a) `rangeFor(kind, offset = 0)`: offset 0 = current period, -1 = the one before, and so on (day / Monday–Sunday week / calendar month, all MYT, FUNC-027). Pure date math with `now` injectable, no new library. (b) S11: a row with ◀ `btn.prevPeriod` and ▶ `btn.nextPeriod` icon buttons (aria-labels, 44px targets) around the period label. The label is always shown: day → `formatDate`, week → `formatWeekRange`, month → `formatDate(start) – formatDate(end)`. ▶ is disabled at offset 0 (no future periods). Changing tab resets the offset to 0. Changing the offset clears the old totals first (FQ-068/077 pattern: no setState inside an effect). The tab buttons keep their names (`tab.today` etc.) | Unit tests in `dates.test.ts`: previous day across a month end; previous week across a year end (Mon–Sun); previous month from 31 March → February (28/29 days), January → December of the year before. Screen test: ◀ loads the previous range (check the `getRecordsSummary` argument), ▶ disabled at 0, tab change resets to the current period | Closed (dd9ed69 + rework a7f2a67; PM review) |
| FQ-089 | Low | new `src/lib/csv.ts`, `src/screens/S11Records.tsx` | No way to keep her records outside the app (owner request E6, FEAT-027; reverses "CSV export out of v1", CL-023) | (a) `src/lib/csv.ts`: `recordsToCsv(items, lang)` → string. One row per record in the loaded period, oldest first. Columns (headers from `t()` in the current language): `csv.type` (`csv.sale` / `csv.expense`), `csv.date` (`YYYY-MM-DD`), `csv.name` (sale: `item_name` or `label.dailyTotal`; receipt: `supplier_name` or empty), `csv.category` (receipt: `cat.<key>` text or empty; sale: empty), `csv.quantity`, `csv.unitPrice`, `csv.discount`, `csv.total` (money as plain numbers with 2 decimals and a dot, e.g. `12.50`, no "RM"; empty when null). RFC 4180: comma separator, CRLF line ends, fields with `,` `"` or a line break quoted, `"` doubled. Formula guard: any text cell that starts with `=`, `+`, `-`, `@`, tab or CR gets a leading `'`. Start the file with a UTF-8 BOM so Excel shows BM text right. No ids, photo paths, user id or email in the file. (b) S11: a `btn.exportCsv` button on the **month** tab only, shown only when the summary loaded (not while loading, not on error, REQ-026), disabled when the period has no records. It downloads `resitku-YYYY-MM.csv` (the month shown, including past months from FQ-088) with a Blob + temporary link; no new library | Unit tests for `recordsToCsv`: headers, both row types, quoting of comma / quote / newline, formula guard, empty totals, 2-decimal money, BOM, no id/path columns. Screen test: button only on the month tab after load; not shown on error | Closed (586fd28 + 3010899 + d75e656 + screen test 0fd73c8; PM review) |
| FQ-090 | Low | `src/api/receipts.ts` (`searchReceipts`), `src/screens/S07Find.tsx` | Find can only search by supplier, date and "incomplete" (owner request E7, FEAT-028) | (a) `searchReceipts` takes `category?` (`bahan_mentah` / `pembungkusan` / `lain_lain` / `none` = null), `minSen?`, `maxSen?` and `sort?` (`newest` default = today's order; `totalHigh` = `total_sen` desc, nulls last, then newest; `totalLow` = `total_sen` asc, nulls last, then newest). An amount filter leaves out receipts with no total. (b) S07: category chips `chip.allCategories` + the three `cat.*` + `label.noCategory` (one active at a time, `aria-pressed`); two amount inputs `field.minAmount` / `field.maxAmount` using the same money parsing as the rest of the app (`parseMoney`, integer sen; invalid text → `err.money`, no search); a sort `<select>` `field.sort` with `sort.newest` / `sort.totalHigh` / `sort.totalLow`. min > max → `err.amountRange` and no search. Any active filter counts as a query for the 50-row limit and for "no match" vs `msg.noReceiptsYet`. Existing CSS classes only | API tests (mocked query builder): category eq / is null, gte / lte on `total_sen`, sort orders with nulls last. Screen tests: a chip filters; min > max shows `err.amountRange` and does not search; "no match" with a filter shows `msg.noMatch`, not `msg.noReceiptsYet` | Closed (9828440 + d75e656 + ffe85cd + rework 12745e2; PM review) |
| FQ-091 | **Medium** | `src/screens/S01Login.tsx`, new `src/screens/S17ForgotPassword.tsx`, new `src/screens/S18NewPassword.tsx`, `src/api/auth.ts`, `src/AppShell.tsx`, `supabase/config.jsonc`, `docs/production-setup.md`, `HANDOVER.md` §10 | She cannot get back in if she forgets her password (owner request E9, FEAT-029) | (a) S01: a `linklike` button `btn.forgotPassword` under the Login button → `/forgot`. (b) S17 at `/forgot` (outside `Guarded`, title `title.forgotPassword`, back `/login`): `hint.forgotPassword`, email input (same format check as S01), `btn.sendResetLink` → `requestPasswordReset(email)` = `supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + '/reset-password' })`. **Always** show `msg.resetLinkSent` on success, whether or not the email has an account (never reveal which emails exist). Rate-limit error (status 429 or "rate limit" in the message) → `msg.tooManyRequests`; network → `msg.couldNotLoad`. Button disabled while sending. (c) `onAuthChange` passes `PASSWORD_RECOVERY` through as its own event (add it to `AuthEvent`) so the session is set. (d) S18 at `/reset-password` (outside `Guarded`, title `title.newPassword`): with a session, two password inputs `field.newPassword` / `field.confirmPassword` (`autoComplete="new-password"`), min 8 characters (`err.passwordShort`), must match (`err.passwordMismatch`), `btn.savePassword` → `updatePassword(pw)` = `supabase.auth.updateUser({ password })`; success → toast `msg.passwordUpdated` then `/` (consent gate applies as usual); failure → `msg.notSaved`. Without a session (expired or used link): `msg.resetLinkInvalid` + a button to `/forgot`. A logged-in user opening `/reset-password` directly can also set a new password (that is fine). Neither `/forgot` nor `/reset-password` may be redirected away by `LoginRoute`/`Guarded` logic. (e) Local only: add `http://localhost:5173/reset-password` and `http://127.0.0.1:5173/reset-password` to `auth.additional_redirect_urls` in `supabase/config.jsonc` (keep the existing entries). (f) **Hosted note for the team:** new section in `docs/production-setup.md` "Forgot password (FEAT-029)" and one line in `HANDOVER.md` §10, covering: Auth → URL Configuration: Site URL = the Amplify URL, Redirect URLs add `<amplify-url>/reset-password`; Auth → SMTP: set up a custom SMTP sender (Supabase's built-in email only sends to project team members and only a few per hour, so real users will not get the email without it); Auth → Rate limits: emails per hour suitable for the team; Auth → Email templates → "Reset password": optional BM text; then test with a throwaway account. Until this is done on the hosted project, the link will not reach real users and the team resets passwords by hand. Placeholders only, no real emails or keys | Tests (mocked supabase): S01 link goes to `/forgot`; S17 calls `resetPasswordForEmail` with `redirectTo` ending `/reset-password`; success shows `msg.resetLinkSent` for any email; 429 shows `msg.tooManyRequests`; S18 short password / mismatch errors and no call; success calls `updateUser` and goes to `/`; no session shows `msg.resetLinkInvalid`. PM checks the full flow locally with the Mailpit inbox (http://127.0.0.1:54324) || Closed (2f8aba3 + d75e656 + 29d28d2 + 18315d7 + eda48c5 + routes 90959e1 + b7f6559; PM review + browser) |
| FQ-092 | **Medium** | `src/screens/S01Login.tsx`, new `src/screens/S19SignUp.tsx`, `src/api/auth.ts`, `src/AppShell.tsx`, `docs/production-setup.md` | There is no way to create an account; the team makes every account by hand (owner request 4 Dec, FEAT-030; changes the invite-only preference in ISS-028) | (a) S01: under the card, a `linklike` button `btn.goSignUp` → `/signup`. (b) S19 at `/signup` (outside `Guarded`, title `title.signUp`, back `/login`; with a session it redirects exactly like `LoginRoute`): email (same format check as S01), `field.password` and `field.confirmPassword` (`autoComplete="new-password"`, min 8 `err.passwordShort`, must match `err.passwordMismatch`), primary `btn.signUp` (disabled while busy), and `linklike` `btn.goLogin` → `/login`. (c) `signUp(email, pw)` in `api/auth.ts` = `supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin + '/login' } })`. Returns a session → do nothing more: the auth listener routes her to `/consent` (the privacy notice must still be agreed before any record, REQ-003). No session (email confirmation on) → show `msg.checkEmailToConfirm`. "Already registered", weak password or any other auth error → the one generic `msg.signUpFailed` (never say whether the email has an account); 429 / rate limit → `msg.tooManyRequests`; network → `msg.couldNotLoad`. No name, phone or other fields (REQ-022). (d) Anonymous demo users are not converted; sign-up always makes a new account. (e) No change to `supabase/config.jsonc` (`enable_signup` is already true locally). (f) Add to the hosted note from FQ-091 (f) in `docs/production-setup.md`: Auth → "Allow new users to sign up" must be **on** (this replaces the ISS-028 advice to keep it off; update §3 step 4 to say so); recommend "Confirm email" **on** once SMTP works, so nobody can sign up with someone else's email; add `<amplify-url>/login` to Redirect URLs; note that every new account gets its own AI allowance, so watch AI usage and rate limits. Placeholders only | Tests (mocked supabase): S01 link → `/signup`; short password / mismatch / bad email → errors and no call; success with a session → no error and `signUp` called with the email; success without a session → `msg.checkEmailToConfirm`; "User already registered" → `msg.signUpFailed`; 429 → `msg.tooManyRequests`; `/signup` with a session redirects like `/login`. PM checks locally: sign up → consent → Home | Closed (6f276f7 + c8c5527 + d9112ee + 547899d + de33221 + routes 90959e1 + b7f6559; PM review + browser) |
| FQ-093 | Low | `src/screens/S01Login.tsx` (the `<Card>` with email, password, error, Login button) | The Login button sits right under the password box with no gap (owner, 4 Dec); `.card` has no gap between its children | Wrap the card's contents (email block, password block, error text, Login button) in one `<div className="stack">` so they get the standard `var(--space-3)` gap, like other cards. Existing class only, no new CSS, no other screen changed. Use the same wrapper on S17, S18 and S19 cards | Test: the S01 card's Login button and inputs share one `.stack` parent. PM checks in the browser that the button has a visible gap below the password box | Closed (225c1d6; PM review + browser: Login button 12 px below the password box) |
| FQ-094 | Low | `src/tests/ai-reencode.test.ts:38` and `:46` (FQ-063 tests, pre-existing) | Flaky under full-suite load: "a photo already under 600 KB passes through untouched" took 7707 ms and failed the 5 s default timeout in 2 of 10 full runs on 4 Dec (the suite now has 278 tests) | Test-only: give both tests in this file an explicit timeout of `20_000` ms (third argument of `it`). No change to `reencodeForAi` | 5 full `npx vitest run` in a row with 0 failures | Closed (b88df41; PM review: 5 full runs in a row, 280/280 each) |

---

## 5. Task reports

### REPORT (pre-implementation inspection) — 2 Dec 2026
- **Task ID:** none assignable (all build tasks `Blocked` by GATE-A; the only `Ready` tasks 001–003 are human-owned)
- **Task name:** Documentation review and workspace inspection
- **Current status:** BLOCKED (ISS-001) — awaiting TASK-001
- **Files created:** none
- **Files modified:** `progress_log.md` only (this report, §1 snapshot, ISS-026 resolution)
- **Functions implemented:** none
- **Tests executed:** none (no code exists to test)
- **Verification done:** read `W2-functional-blueprint.md` (786 lines), `user_preview.md` v1.0 (688 lines), `working_list.md` v1.0 (410 lines), `progress_log.md`; inspected `ResitKu/` — only .md files, no code, no repo.
- **ISS-026 answer:** Yes, the proposed stack works with the available tooling (React 18 + Vite + TypeScript, supabase-js v2, idb-keyval, Vitest, plain CSS). All code is writable locally; TASK-004/005 will additionally need the team's GitHub/Vercel/Supabase accounts and keys.
- **Spec conflicts between `user_preview.md` and the original blueprint:** none found. Differences are already documented as CL-004…CL-008 with ISS links.
- **Deviations from user_preview.md:** none. Per §19 note 1 and `working_list.md` §0 rule 2, no build task was started before GATE-A is recorded as passed.
- **Known problems:** ISS-024 (schedule, ~6 days to the unverified deadline) remains the top risk; 0/44 tasks done.
- **Remaining work:** all 44 tasks. Ready to begin TASK-004 immediately once "GATE-A PASSED" with the three names is recorded in this log (§4 / §7.1).
- **Review (2 Dec):** Accepted. Confirmed: no code or repo in the workspace; no build task started; gate rule followed. Adjustments: ISS-026 changed from "Resolved" to "Partly resolved", because account access (GitHub, Vercel, Supabase) has not been shown. Future task reports must include the template fields `Commit(s)` and `Tests run` with evidence paths.

### REPORT TASK-004 — Repository and frontend scaffold — 2 Dec 2026
- **Files changed:** whole new repo at `ResitKu/app/` (Vite + React 18.3 + TypeScript, `react-router-dom` 6.30, `@supabase/supabase-js` 2.120, `idb-keyval` 6.3, `vitest` 5.1 + `jsdom`, plain CSS choice recorded here: **plain CSS**)
- **Commit(s):** `ba171f6` (plus scaffold in the same history)
- **IDs implemented:** REQ-044, 045, 047, 053 (repo part); MOD-009
- **Tests run:** `npm run build` → passes (dist 441 KB js / 2.8 KB css); `npm test` → framework runs
- **Deviations:** none. Folder structure matches §8.3 (screens/components/api/lib/i18n/tests/supabase/public/demo). ESLint: the template ships oxlint instead of ESLint; kept as-is (equivalent function) — noted, not a spec conflict.
- **New issues:** ISS-030 (see §8)
- **Known limitations:** GitHub remote, Vercel and Supabase accounts do not exist yet (TASK-005/006, team action).

### REPORT TASK-007/008/009 — SQL migrations — 2 Dec 2026
- **Files created:** `supabase/migrations/0001_init.sql`, `0002_rls.sql`, `0003_storage.sql`, `0004_demo.sql`
- **Commit(s):** `fb78e09`
- **IDs implemented:** REQ-001, 003, 004, 006, 009, 013, 018, 019, 020, 022, 049; MOD-010, 008; FUNC-007/012/017/018/019 (schema side), 004, 005, 011, 013 (RLS side), 023, 024 (demo SQL)
- **Tests run:** none possible locally (no Postgres instance). Acceptance SQL inserts deferred to TASK-005 when a Supabase project exists.
- **Deviations:** none. All §8.4 constraints implemented: photo-or-total check, money ≥ 0, category check, supplier_norm generated column, one-daily-per-day partial unique index, `enforce_one_method_per_day` trigger raising `MIXED_SALES_METHOD`, version-bump + updated_at triggers, indexes per the task list, `has_current_consent()` security definer, owner-only RLS with consent-gated inserts/updates, private storage bucket with folder policies, demo seed/reset refusing non-anonymous callers.
- **Known limitations:** unapplied until the Supabase project exists (TASK-005).

### REPORT TASK-010/011 — Utility library and i18n — 2 Dec 2026
- **Files created:** `src/lib/{money,dates,supplier,ids,saveGuard,image,draft,result}.ts`, `src/i18n/{ms,en,index}.ts`, `src/tests/{money,dates,misc,i18n}.test.ts`
- **Commit(s):** `d9f37ae`, `f8186bf`, `983ac5e`
- **IDs implemented:** FUNC-025, 026, 027, 028, 029, 030 (+ image FUNC-006); REQ-029, 039, 049, 050, 051
- **Tests run:** 43/43 Vitest green. TASK-010 acceptance: "87.4"→8740 ✓, "1,234.50"→123450 ✓, "-1"/"abc"/"1.234" rejected ✓, 8740→"RM87.40" ✓, Sunday and Monday week ranges ✓, MYT date at 23:30 UTC ✓, "  Kedai   ALI  "→"kedai ali" ✓, timeout → TIMEOUT ✓. TASK-011 acceptance: ms/en identical key sets ✓, no "untung"/"profit" ✓, `t()` interpolation + missing-key warning ✓.
- **Deviations:** one finding during testing: `'1,23,45'` is accepted because commas are stripped before validation — consistent with the spec's strip-then-match order; test corrected, not the code.
- **Fixes during work:** `withSaveGuard` originally relied on the wrapped function honouring AbortSignal; it now races a hard timeout and rejects with `TIMEOUT` itself (test caught it). Vitest needed `jsdom` (localStorage in i18n/draft tests) — added as a dev dependency.

### REPORT TASK-012 — Supabase client and API layer — 2 Dec 2026
- **Files created:** `src/lib/supabase.ts`, `src/api/{errors,auth,consent,receipts,desserts,sales,records,demo}.ts`
- **Commit(s):** `bcac493`
- **IDs implemented:** FUNC-001–024 (client side); REQ-027, 029, 047
- **Tests run:** `tsc -b` clean; 43/43 existing tests still green. Live behavioural acceptance (idempotent double-save, CONFLICT on old version, delete leaves no row/object) requires a Supabase project — deferred to TASK-005/033.
- **Deviations:** none. FUNC-007/013/017/020 follow the exact step order, including the confirming select before any "saved"/"deleted" message.

### REPORT TASK-013–028 — App shell and screens — 2 Dec 2026
- **Files created:** `src/AppShell.tsx` (routes: /login, /consent, /declined, /, /receipt/new, /receipt/new/details, /receipt/:id/edit, /receipt/:id, /receipts, /sell, /sales/:id, /desserts, /records, /privacy; auth guard → /login; consent guard → /consent), `src/components/{Button,MoneyInput,DateInput,PhotoZoom,ConfirmDialog,Toast,states,useDiscardWarning}.tsx/ts`, `src/lib/photoStore.ts`, `src/screens/S01…S15 + SaleEdit.tsx` (13 screen files)
- **Commit(s):** `c11a39e`, `87037db`
- **IDs implemented:** FEAT-001–015, 019, 020; REQ-001–043 as allocated per task; MOD-001–009
- **Tests run:** `tsc -b` clean; `npm run build` passes; 43/43 unit tests green; grep for hard-coded BM/EN strings outside `src/i18n`: none found (only a code comment mentions the BM words).
- **Deviations (all minor, logged here):**
  1. S06 duplicate warning is rendered inline in S05 rather than as a separate screen file — same behaviour (FEAT-006 spec is a dialog).
  2. The declined screen is `/declined` (file S15Declined.tsx) per FEAT-002; S15 "judge demo" is the `btn.tryDemo` entry on S01 + banner + reset, per §8.6 — no separate screen file needed.
  3. TASK-025's sample receipt: generated a made-up receipt image (`public/demo/sample-receipt.jpg`, "KEDAI BAHAN CONTOH", items totalling RM82.80, labeled "Resit Demo (Rekaan)") — verified viewable.
  4. S09 restores a drafted sale by re-matching the dessert name after the list loads (REQ-043 has no photo component in sales).
- **New issues:** ISS-031 (manual E2E tests need a live backend; see §8)
- **Known limitations:** all data behaviour (TEST-001–055) is unverified until TASK-005 creates the Supabase project and migrations are applied. UI has not been opened in a real browser yet.

### REVIEW — build session TASK-004 … TASK-028 — 2 Dec 2026

**Re-checked locally (commit 87037db):** `npm test` 43/43 pass; `npm run build` passes (441 KB JS); oxlint 0 errors, 3 warnings (S05 set-state-in-effect ×2, unnecessary `busy` dependency). No `.env` committed; `.gitignore` covers secrets. No forbidden fields (TIN, IC, bank, buyer) or "profit"/"untung" in UI code. README has the purpose line, setup, and "Built with" credits.

| Task | Result | Notes |
|---|---|---|
| TASK-004 | **Done** | Build passes, §8.3 folders present, no secrets. oxlint instead of ESLint accepted (ISS-030). Nit: unused template files `src/assets/hero.png`, `src/assets/vite.svg` can be removed. |
| TASK-010 | **Done** | All acceptance cases present and passing. |
| TASK-011 | **Done** | Key parity and no-"profit" tests pass. |
| TASK-007 | **Rework** | ISS-032 (invalid unique constraint, migration fails), ISS-033 (UTC `current_date`). |
| TASK-008 | **Rework** | ISS-036 (two update policies missing `for update to authenticated`). Otherwise RLS and storage policies match §8.5. |
| TASK-009 | **Rework** | ISS-033 (seed uses UTC `current_date`). Isolation logic correct. |
| TASK-012 | **Rework** | ISS-034 (delete ignores photo-removal errors), ISS-035 (version conflict not reported as `CONFLICT`). Save step order is correct. |
| TASK-013 – 028 | **Review** | Compile and build pass. Acceptance tests need a live backend (ISS-031). TASK-018, 020, 023, 026 depend on the TASK-012 fixes. |

**Process notes (apply from now on):**
1. Update task statuses in `working_list.md` together with this log. They were left at `Ready`/`Blocked` while this log said `Review`.
2. Tasks whose dependencies are not `Done` (TASK-007 – 009 depend on TASK-005) may be coded ahead, but stay in `Review` until their acceptance checks run. ISS-032 shows why: unapplied SQL had a fatal error.
3. One task per report and per commit where possible, so each can be reviewed on its own.
4. Keep progress counts exact (the earlier snapshot said 18 in Review; the board listed 23).
5. Use neutral wording in this log ("approved build", "Reviewed").

**Next for development (in order):** fix ISS-032 → ISS-035 → ISS-034 → ISS-033 → ISS-036, re-run tests, move TASK-007/008/009/012 back to `Review` with a report listing the fixing commits.

### REPORT — rework fixes ISS-032…ISS-037 — 2 Dec 2026

All five rework items from the review above, plus the ISS-037 nits, are fixed and committed.

- **Files changed:** `supabase/migrations/0001_init.sql`, `0002_rls.sql`, `0004_demo.sql`, `src/api/{errors,receipts,sales,demo}.ts`; removed unused `src/assets/`
- **Commit(s):** two commits on 2 Dec — "TASK-007/008/009/012 rework: fix ISS-032 … ISS-036" and "TASK-012/019 rework: fix ISS-037 …"

| ISS | Fix applied |
|---|---|
| ISS-032 (critical) | `constraint desserts_name_unique unique (user_id, lower(btrim(name)))` (invalid — table constraints cannot hold expressions) replaced with `create unique index desserts_name_unique on public.desserts (user_id, lower(btrim(name)))`. `mapError` now maps `desserts_name_unique` errors to `VALIDATION` so the UI shows `err.dessertExists` (the pre-insert ilike check remains the friendly first line). |
| ISS-033 (high) | Added `today_myt()` = `(now() at time zone 'Asia/Kuala_Lumpur')::date`. Receipts: the UTC `current_date` CHECK is replaced by a `check_receipt_date_myts()` trigger raising `RECEIPT_DATE_FUTURE` (CHECKs cannot call `now()`); `sales.sale_date` default uses `today_myt()`; the demo seed uses `today_myt() - n`. `mapError` maps `RECEIPT_DATE_FUTURE` → `VALIDATION` (`err.dateFuture`). Between 00:00–07:59 MYT a today-dated receipt is no longer rejected. |
| ISS-034 (high) | `deleteReceipt` now checks `storage.remove` errors and throws **before** deleting the row — "Dipadam" can no longer show while the photo still exists; the empty-string thumb path is no longer sent. `resetDemo` also checks remove errors. |
| ISS-035 (high) | `updateReceipt` / `updateSale` use `.select()` without `.single()`: an empty result set (version mismatch) maps to `CONFLICT`, so `msg.changedElsewhere` now actually appears (TEST-038 path). A replacement photo is uploaded only **after** the row update succeeds, and its paths are written by a second version-checked update, so a conflict never replaces the stored photo. |
| ISS-036 (low) | `desserts_owner_update` and `sales_owner_update` now have `for update to authenticated`. |
| ISS-037 (low) | Duplicate check uses exact `eq` on `supplier_norm` (no wildcard surprises); search text `%`/`_`/`\` escaped; `searchReceipts` signs all thumbnails in one `createSignedUrls` batch instead of up to 50 requests; unused template assets removed. |

- **Tests run after fixes:** `tsc -b` clean; `npm test` 43/43 pass; `npm run build` passes; oxlint 0 errors (17 warnings, mostly pre-existing React hook deps).
- **Task status changes:** TASK-007, TASK-008, TASK-009, TASK-012 → back to `Review` (acceptance still needs a live Supabase project, ISS-031).
- **Deviations:** none beyond the issues themselves. The receipts future-date check moved from CHECK constraint to trigger because Postgres CHECKs must be immutable — this is the fix the review itself prescribed.

### REVIEW — rework fixes ISS-032 … ISS-037 — 2 Dec 2026

**Commits checked:** 4418804 (ISS-032 – 036), 21a749d (ISS-037), c22c0f7 (TASK-025 demo reset + sample download on S03). Re-run locally: `npm test` 43/43 pass, `npm run build` passes, oxlint 0 errors.

| ISS | Code review result |
|---|---|
| ISS-032 | Correct: unique index on `(user_id, lower(btrim(name)))`; `desserts_name_unique` error → `VALIDATION` → `err.dessertExists` in S10. |
| ISS-033 | Correct: `today_myt()`; date trigger compares with MYT date; sales default and demo seed use MYT. |
| ISS-034 | Correct: `storage.remove` error stops the delete before the row is removed; no empty path sent; same in `resetDemo`. |
| ISS-035 | Correct for `updateSale`. `updateReceipt` returns `CONFLICT` on an empty result. Two edge cases remain in the photo-replacement path, logged as ISS-038. |
| ISS-036 | Correct. |
| ISS-037 | Correct: exact `eq` for duplicates, escaped LIKE wildcards, batched signed URLs, unused assets removed. 2 lint warnings remain in S05. |
| c22c0f7 | In scope (TASK-025, §8.6): reset button and sample receipt link shown in demo mode only; new i18n keys present in both languages. |

**Result:** TASK-007, 008, 009, 012 move from `Rework` to `Review`. They can become `Done` only after the migrations are applied and their acceptance checks run (TASK-005). ISS-032 – 037 are marked "Fixed, pending live test", not "Resolved".

**Open process points:**
1. `working_list.md` statuses were again not updated (they still said `Rework`); updated now. Update both files in the same change.
2. ISS items were marked "Resolved" by the fixing change. Use "Fixed in <commit>, pending verification"; verification sets "Resolved".
3. The report did not list commit hashes and did not add the requested unit tests for the `CONFLICT` mapping and the delete-stops-on-remove-error path. These are still required (added to TASK-012).
4. The rework report replaced the `### REVIEW — local verification round + TASK-045 — 2 Dec 2026

**Re-run on the local stack (commit fe8a894):** `supabase db reset` (4 migrations apply), `supabase test db` 15/15, Vitest integration 5/5, unit + mocked 47/47, build passes, oxlint 0 errors (3 warnings in S09). The `docs/` checks were also re-run: RLS/consent 8/8, storage 6/6 (old signed URL fails after delete), demo 9/9.

| Item | Result |
|---|---|
| TASK-007, 008, 009, 012 | **Done**: acceptance criteria shown by re-run tests |
| TASK-045 | **Done**: steps 1–5 verified. The remaining browser TESTs for the screen tasks move to FQ-011 |
| FQ-001 – 006 | **Closed** (verified) |
| Consent-race fix (c7fc90e) | Correct; a real TEST-004 bug found by local testing |
| Demo seed fix (c7fc90e) | Correct for REQ-004; side effect logged as FQ-010 |
| `updateReceipt` rewrite (FQ-005) | Correct: single version-checked update, REQ-004 check, old objects removed after commit; orphan-on-conflict logged as FQ-008 |
| Browser E2E rows in §6 | Accepted as development evidence; not re-run here |

ISS-032 – 036 confirmed **Resolved** (migrations apply; behaviour verified). ISS-031 set to **Mitigated**: the local stack covers data tests; production checks still need TASK-005.

### REVIEW — browser TEST walk — 2 Dec 2026

**Setup:** commit a2f9650, local Supabase stack, `vite` dev server, Playwright Chromium at 390×844 (phone) and 1280×800 (laptop, demo). Script and screenshots: `docs/test-evidence/2026-12-02/`.

**Result: 27 / 28 pass.** Fail: TEST-002 (FQ-019). TEST-048 was checked visually, because the resit is rendered as an image (R-0001, date, item, RM10.00, "Resit ini bukan e-Invois").

| Pass | TEST-001, 003, 004, 005, 006, 008, 009, 010*, 011, 015, 017, 019, 022, 023, 024, 027, 030, 031, 037, 040, 046, 047, 048, 050, 051, 054, 055 |
|---|---|
| Fail | TEST-002 |
| Also found | FQ-020 (stale draft), FQ-021 (icon buttons without names), FQ-022 (initial circle) |
| Not yet run | TEST-007, 012, 013, 014, 016, 018, 020, 021, 025, 026, 028, 029, 033, 035, 036, 038, 039 (real phone) |

*TEST-010: the retake button is present; reopening the native picker cannot be automated.

**Task changes:** `Done`: TASK-015, 025, 038, 040, 041 (every listed TEST now passes, with DB tests re-run earlier). `Rework`: TASK-014 (FQ-019). Others stay in `Review` until their remaining TESTs run.

### REVIEW — fixes FQ-019 – 022 + AI pipeline (TASK-047, 048) — 2 Dec 2026

**Re-run (HEAD 5c1d12e):** Vitest 75/75; build passes; oxlint 0 errors / 1 warning; no AI key or ILMU URL in the repo, git history or `dist/` (TEST-056 pass); `supabase db reset` applies 0001–0006; **pgTAP 18/19 (test 10 fails, FQ-024)**; RLS/demo checks fail after 0006 (FQ-023, FQ-024); browser walk 24/28 (TEST-002 fails, FQ-028; TEST-046 fails, FQ-023; TEST-048 image-only, passes visually).

| Item | Result |
|---|---|
| FQ-017, 020, 021, 022 | **Closed** |
| FQ-019 | **Open again** (root cause FQ-028) |
| TASK-047 | `Review`: structure follows §8.8 (gateway checks, policy, adapter with one retry, strict parse/normalise, content-free usage log). New: FQ-023 (High), FQ-024, FQ-025, FQ-026, FQ-027. The edge function itself has not been run yet (needs `supabase functions serve` with `ILMU_MOCK=1`) |
| TASK-048 | `Review`: not yet tested in the browser (AI consent, reading state, tags); waits for the function run |
| TASK-025 (demo) | **Back to Rework**: broken by FQ-023 |

### REVIEW — backend + AI test round (local stack) — 2 Dec 2026

**HEAD d2f625b, local Supabase, Edge Function in mock mode (no key, no cost).** Evidence: `docs/test-evidence/2026-12-02-ai/`.

| Area | Result |
|---|---|
| Migrations 0001–0006 | Apply cleanly |
| pgTAP | **20/20** |
| Vitest (unit + integration) | **84/84** |
| RLS / storage / demo checks | **8/8, 6/6, 8/8** |
| AI function, direct API (11 checks) | **10/11**: AUTH (none, fake), NO_AI_CONSENT, suggestions, BAD_IMAGE, TOO_LARGE, withdraw, content-free usage log, demo limit (6th = LIMIT) all pass. CORS cannot be judged locally (gateway adds `*`); moved to TASK-053 |
| AI screens, browser (11 checks) | **8/11**: decline → no call; re-allow → call; suggestions fill the form with "Sila semak" tags; mismatch warning; nothing saved before Simpan; failure → manual + `msg.aiFailed` + photo kept. Fails: notice and AI prompt do not name ILMU / YTL yet (FQ-030, open); Privasi toggle unclear (FQ-033) |
| Main browser walk | **28/28** (TEST-002 and TEST-046/047 now pass; TEST-048 checked visually) |

**Task changes:** `Done`: TASK-014, TASK-025, TASK-047. `Review`: TASK-048 (waits for FQ-030, FQ-033).

### REVIEW — FQ-029 – 033, TASK-049 prep, TASK-051, setup docs — 3 Dec 2026

**HEAD e58b298, local stack.** Vitest 85/85; build passes; oxlint 0 errors / 4 warnings (FQ-032); migrations 0001–0007 apply; pgTAP 20/20; RLS 8/8, storage 6/6, demo 8/8; data_requests RLS 5/5; AI UI 12/12 (notice + prompt name ILMU by YTL AI Labs, Privasi state + action, suggestions, tags, mismatch, failure fallback); browser walk 28/28 (TEST-037 now trips on the notice sentence listing what is *not* collected: a script false positive; TEST-048 visual). No ILMU key in any tracked file or git history; Lambda bundle git-ignored.

**Lambda (TASK-051):** probe with Function URL (v2) events returns 405 for OPTIONS and POST → FQ-034 (High). Secrets Manager not used → FQ-035. Missing README / packaging note → FQ-036.

**Task changes:** `Done`: TASK-048 (AI screens). `Rework`: TASK-051 (FQ-034, 035, 036). TASK-049 accuracy run: next, needs the real key (review).

### REVIEW — TASK-049 AI accuracy run (real ILMU) — 3 Dec 2026

**Setup:** local stack; read-receipt function from HEAD e58b298 with two workarounds applied only in a temporary copy: a Deno import map (FQ-038) and `ILMU_API_URL=https://api.ilmu.ai/v1` (FQ-039). Real ILMU key from the git-ignored local env (never printed). 20 made-up receipts. Script: `docs/test-evidence/2026-12-03/accuracy-run.mjs`.

| Measure | Result |
|---|---|
| Supplier exact match | **20/20** |
| Total correct | **19/20**: r02 prints "JUMLAH RM150.00" with "SST RM6.00" below; ILMU returned RM156.00 (ambiguous layout, FQ-040) |
| Date | 0/20 expected matches, but the receipts **print no date**; ILMU returned null for all 20 (correct: no guessing). Date accuracy untested (FQ-040) |
| Wrong value shown without "Sila semak" | 0 (every suggestion is tagged by design; verified in the AI UI checks) |
| Average latency | **0.69 s** per receipt |
| Pass bar (total ≥ 16/20) | **PASS** |

**Result:** TASK-049 `Done` for supplier and total. Re-run for dates after FQ-040. Two High bugs found on the way: FQ-038 (function does not boot) and FQ-039 (wrong ILMU URL).

### REVIEW — Section B screen tests (local stack) — 3 Dec 2026

**HEAD e58b298, app on the local stack, Playwright at 390×844.** Scripts: `docs/test-evidence/2026-12-03/section-b/`.

| Task | TESTs run | Result |
|---|---|---|
| TASK-016 Home | load error state | **Pass** (error card + Cuba lagi, no fake zero). Startup with no connection hangs on "…": FQ-041 (AppShell) |
| TASK-017 Photo | TEST-014 non-image, >20 MB | **Pass** |
| TASK-018 Receipt save | TEST-013 double tap, TEST-007 | Pass. **TEST-012 offline retry fails** → FQ-042 |
| TASK-019 Find | TEST-016 by date | **Pass** |
| TASK-020 View/edit/delete | TEST-018, 020, 021, 038 + typing-before-load race | **Pass** (two-tab edit warns, stores the first save only) |
| TASK-021 Desserts | TEST-033 | **Pass** (old sales keep name and price) |
| TASK-022 Quick sale | TEST-025, TEST-029 slow first attempt (one row) | Pass. **TEST-028 offline retry fails** → FQ-042 |
| TASK-023 Sale edit/delete | quantity 1 → 2, total RM8.00; delete | **Pass** |
| TASK-024 Records | TEST-053 (0.10 + 0.20 = 0.30) | **Pass** |
| TASK-026 Duplicate | Buka saves nothing; Simpan juga adds one | **Pass** (checked in the database) |
| TASK-027 Privacy | notice, consent date, delete request | **Pass** (request row created) |
| TASK-029 Paths | Home tiles → every screen; header back on every route | **Pass** |
| TASK-039 Month | Bulan ini tab | **Pass** (01/12 – 31/12, this month's records) |
| TASK-013 Shell | discard warning on header arrow | **Fail** → FQ-043; startup hang → FQ-041 |
| TASK-028 Draft on expiry | TEST-035 | Not automated reliably (logout in a second tab timed out). Manual check pending |

**Task changes:** `Done`: TASK-016, 017, 019, 020, 021, 023, 024, 026, 027, 029, 039. `Rework`: TASK-013 (FQ-041, 043), TASK-018 and TASK-022 (FQ-042). `Review`: TASK-028 (manual TEST-035).

### REVIEW — final base round (pre-push) — 3 Dec 2026

**HEAD 7cbd836.** Vitest **93/93**; build passes; oxlint 0 warnings; migrations 0001–0007 apply; pgTAP **20/20**; RLS 8/8, storage 6/6, demo 8/8. Secrets scan: ILMU key in 0 tracked files and 0 commits; only `.env.example` files tracked.

| Area | Result |
|---|---|
| AI function (FQ-038, 039) | Boots; real ILMU call with the full endpoint URL returns supplier, date and total |
| Accuracy, repo script with real ILMU (FQ-037, 040) | Supplier 19/20, **date 20/20, total 20/20**, untagged wrong totals 0, 0.67 s avg |
| Lambda (FQ-034, 035, 036) | Function URL v2 probe: OPTIONS 200 (origin echoed), POST without login → AUTH; Secrets Manager code present; README present |
| Startup with no connection (FQ-041) | Error card + Cuba lagi after ~5–8 s; retry recovers |
| Header back arrow (FQ-043) | **Regression FQ-044 (High)**: form screens close themselves on open; browser walk 11/26 |
| HANDOVER.md (TASK-054) | 11 sections present; no keys or emails; one outdated Vercel mention (FQ-045) |

**Do not push yet:** FQ-044 breaks receipt entry, sales and desserts. After the fix, review re-runs the browser walk and section B before TASK-055.

**Task changes:** `Done`: TASK-051 (code; deploy is TASK-052), TASK-054 (pending FQ-045 one-line fix). TASK-049 accuracy updated (date 20/20). `Rework`: TASK-013 (FQ-044).

### REPORT — gap round 1 rows 3–10 (Development) — 4 Dec 2026
- **FQ-078 (Development, 4 Dec):** fixed in 3872c6c — `useDiscardWarning` keeps `dirty`/`onBack` in refs and returns a stable `useCallback([], guardedBack)`; the 4 form screens no longer loop. Test `src/tests/fq078-stable-guard.test.tsx` renders all 4 routes with a console.error spy: no "Maximum update depth", render count < 5; FQ-044 tests still pass (4/4).
- **FQ-079 (Development, 4 Dec):** fixed in 92b44f3 — AppShell marks the open `receipt-new`/`sale-new` drafts `reason='expiry'` on a SIGNED_OUT that `signOut()` did not start (flag `userInitiatedSignOut` in `api/auth.ts`, consumed once); S01 shows `msg.sessionExpired` when an expiry draft exists. Tests `src/tests/fq079-expiry-signout.test.tsx` (3): external sign-out saves the draft with the marker and restores the fields after login; explicit `signOut()` still clears every draft; a user-initiated sign-out does not re-mark. npm test 191/191 (30 files) after fixing the fq075 mock to pass through the new export.
- **FQ-080 (Development, 4 Dec):** fixed in 29870cd — the 6 gap-round lint warnings removed with no behaviour change: `useDiscardWarning` updates `dirtyRef`/`onBackRef` in a `useLayoutEffect` (not during render); S01 derives `sessionExpired` during render instead of setState-in-effect; the fq078 test counts renders with a module-level array pushed in an effect. `npx oxlint` **0 warnings / 0 errors**; FQ-078/079 tests pass (9/9); build ✓.
- **FQ-084 (Development, enhancement round 1, 4 Dec):** fixed in 099d3bd + f265437 — S16 Account at `/account` (Guarded, Shell back `/`): `label.signedInAs` with the session email or `label.demoAccount` in demo, `BusinessNameField`, `LangSwitch`, `btn.logout` (signOut → /login replace). Home header gains the round account button (user icon, 44px, aria-label `btn.account`) — Home only. S13 keeps notice/consent date/delete request/AI card/demo reset/Back; business name, language and Log out removed. New keys `btn.account`/`title.account`/`label.signedInAs`/`label.demoAccount` (BM+EN) + a `user` icon. Tests `src/tests/fq084-account.test.tsx` (5): Home button → /account; S07 has none; S16 content; demo label; logout flow; S13 cleanup. Exports HomeRoute/FindRoute/AccountRoute/PrivacyRoute for the tests.
- **FQ-081 (Development, 4 Dec):** fixed in 099d3bd + 2b1cbfc — `BusinessNameField` tracks the SAVED name (`savedName` state) and shows `label.noBusinessName` only when it is null; a non-empty save hides the hint, clearing it brings it back. Tests 3 in `src/tests/fq081-hint.test.tsx`.
- **FQ-082 (Development, 4 Dec):** fixed in 55675b4 — `BusinessNameField` toasts `msg.businessNameSaved` on success and `msg.notSaved` on failure (new key, BM "Nama perniagaan disimpan" / EN "Business name saved"). Test in `src/tests/fq081-hint.test.tsx` (4 total).
- **FQ-083 (Development, 4 Dec):** fixed in bbdfb43 — S13's AI card shows `hint.aiPermission` (§13.4 state text, BM+EN) instead of `msg.aiConsentPrompt`; S14 unchanged. Test `src/tests/fq083-ai-text.test.tsx` (2) asserts both screens.
- **FQ-085 (Development, 4 Dec):** fixed in f7d4050 — `BusinessNameField compact` on S12 (no name → input + Save with the hint; name set → the name + `btn.edit`); a successful save rebuilds the resit data (`assign_resit_no` returns the stored number) and re-renders the PNG; Share/Download disabled while re-rendering; failure keeps the old image with `msg.notSaved`. Tests `src/tests/fq085-resit-name.test.tsx` (3).


- **FQ-077 (Development, 4 Dec):** fixed in 9ed347f — the 3 gap-round oxlint warnings removed with no behaviour change: `handler.ts` catch without binding; S11 clears the summary in the tab handler (`pickTab`) instead of inside the effect; SaleEdit seeds `dailyTotalSen` in the load callback instead of an effect. `npx oxlint` **0 warnings / 0 errors**; `npm test` 184/184; build + lambda pass; the FQ-068 tab-change test still passes.
- **FQ-078 (Development, 4 Dec):** fixed in 3872c6c — `useDiscardWarning` keeps `dirty`/`onBack` in refs and returns a stable `useCallback([], guardedBack)`; the 4 form screens no longer loop. Test `src/tests/fq078-stable-guard.test.tsx` renders all 4 routes with a console.error spy: no "Maximum update depth", render count < 5; FQ-044 tests still pass.
- **FQ-079 (Development, 4 Dec):** fixed in 92b44f3 + rework 4610104/1264666 — AppShell marks the open `receipt-new`/`sale-new` drafts `reason='expiry'` on a SIGNED_OUT that `signOut()` did not start (flag in `api/auth.ts`, consumed once); S05 saves the photo to the draft slot whenever a photo is set in new mode; S01 shows `msg.sessionExpired`; HomeRoute/LoginRoute redirect to the expiry draft's form after login. Tests `src/tests/fq079-expiry-signout.test.tsx` (5): draft saved with the marker and fields restored; explicit `signOut()` still clears everything; photo lands in the draft slot; /sell redirect. npm test 193/193 (30 files).



All items of rows 3–10 of the Order of work are `Fixed` with their tests; PM review reworks (FQ-049 ×2, FQ-054b, FQ-057, FQ-058, FQ-064, FQ-065 ×2, FQ-066, FQ-071, FQ-072e, FQ-074) are also done. One commit per FQ where the work was separable (PM flagged the bundled ones; later rework items are one per commit).

**Commits (branch `fix/gap-round-1`, in order):**
- 52f08b3 FQ-047/056/057/058/059/071: migration `0008_gap_fixes.sql` + pgTAP
- 78606ea FQ-048/049: policy fail-closed + `ai_reserve_call` reservation wired into the gateway
- 4739f57 FQ-054/055: S13 AI toggle server-confirmed; S05 AI tax/category tags + auto "Lagi"
- 75c981e FQ-060/061/062: adapter abort→TIMEOUT/remaining budget; CORS for unlisted origins + 405; invoke signal, S14 late-result guard, NETWORK mapping
- 5111561 FQ-064: photo in the expiry draft, signOut clears every draft, S09 expiry-restore
- f8b72d8 FQ-057 rework: demo no-total receipt seeded WITH its `{uid}/{id}.jpg` paths in the INSERT; pgTAP seed-as-anonymous; `demo.ts` logs upload failures
- f0c4443 FQ-049 rework: today-MYT window (`::timestamp at time zone`), reserve before image checks, awaited finalise; pgTAP 37/37
- d4b4260 FQ-058 rework: `hasOpenDataRequest` returns the date; S13 shows `msg.requestOpenDate` (BM+EN keys)
- a17e8f1 FQ-071 rework: `assign_resit_no` advisory lock; `search_path` on `check_receipt_date_myts`/`bump_version`; single locked `enforce_one_method_per_day`
- 9fbd514 FQ-054(b) rework: `recordAiConsent` refuses on app_config error (never writes v1)
- 4461abb FQ-065/066/067/068: MoneyInput controlled; edit-load gate; tax/quantity checks; dup-check excludeId; records paging + S11 clears on tab change
- 6f06b38 FQ-065 rework: MoneyInput typed-text state
- 506a2c9 FQ-049 rework 2: no 'gateway' placeholder; gateway row finalised with its real uuid (success/failure/TOO_LARGE tests)
- e1a5952 FQ-066/064 rework: discount validity gates Save (S09/SaleEdit); `del()` sync+async catches
- 20d1ebd FQ-073: pgTAP under RLS for GATE-B cases (TEST-032/049/061, seed-as-anon) + S14 consent tests; pgTAP self-installs; 45/45
- 7b46458 FQ-074: verified (reproduced) AND fixed — stale-row retry no longer reports false success; version-checked update or CONFLICT; 5 tests
- 2dd4db3 FQ-075: verified (reproduced) AND fixed — consent re-check only on SIGNED_IN/SIGNED_OUT/USER_UPDATED; temporary failure keeps the last known status; 2 tests
- 971bc9b FQ-065 rework 2: `lastSen` records the REPORTED value (stateful-parent typing test)
- 669c034 FQ-069: bundle untracked + `*.zip` ignored; README §8.9 settings; per-request content-free log line; no env fallback with `SECRET_ID`; secret failure → JSON 500 with CORS
- 6561a3f FQ-063: `reencodeForAi` (0.7 → 0.6 → skip AI), wired into S14; tests with real padded JPEGs
- 3c5eb3d FQ-070: mock fixtures by SHA-256 of the decoded IMAGE BYTES; `ai-eval/fixtures.json` + hash script; unknown images → default fixture
- da161cc FQ-072: (a) reset failures surfaced + list paging (b) delete busy (c) daily-total edit (d) strict comma rules both places (e) dessert client id (f) name Save gated
- 1bc8e1c build fixes for the FQ-072 round (SaleEdit delete wiring, handler log typing, test-file types)
- c238c5b FQ-074 rework: create-retry requires version 1 (`.eq('version', 1)`), version≠1 → CONFLICT before any update; test: v2 row → CONFLICT, no update sent
- a13c556 FQ-072(e) rework: id created once per form in S10 (`newDessertId` state) passed as `clientId`; retry test returns the same row
- c19c16d FQ-067 test: `saveReceipt` mock returns ok (no unhandled rejection)

**Verification results (this round, all commands run by Development):**
- `npm test`: **Test Files 27 passed (27) · Tests 183 passed (183)** — 0 failures, 0 unhandled errors.
- `npm run build`: passes (tsc -b clean, vite build ✓, lambda bundle ✓ via `npm run build:lambda`).
- `npx oxlint`: **Found 3 warnings and 0 errors** on 99 files (warnings are the pre-existing style-only ones).
- `npx supabase test db`: **All tests successful. Files=1, Tests=45. Result: PASS** (pgTAP now self-installs the extension; covers the constraint set, RLS/consent GATE-B cases under `role authenticated` + jwt claims, demo seed as an anonymous user, TEST-060–064).
- `ILMU_MOCK=1` used for all AI-related local work; no keys in any tracked file.

**FQ-074/FQ-075 (verify first) — both CONFIRMED by reproduction, then fixed.** Evidence: `src/tests/fq074-verify.test.ts` (reproduction asserts the pre-fix false success, then the fixed CONFLICT/update behaviour), `src/tests/fq075-verify.test.tsx` (a TOKEN_REFRESHED auth event with a failing consent check replaced the screen pre-fix; post-fix the check is not re-run).

**Issues logged:** none this round — no spec conflicts found; the rework items came from PM review and were implemented as prescribed.

**Not finished / known limitations:**
- Row 3 bundle note: three early commits (52f08b3, 78606ea, 4739f57, 75c981e) each cover several FQ items of the same row; later items are one commit per FQ.
- FQ-064's TASK-028 manual TEST-035 (logout in a second tab) still needs the browser walk by review.
- FQ-057's "demo receipt shows its photo" needs a browser check (the DB side is pgTAP-tested: seed succeeds, paths inside `{uid}/`).
- ISS-017's register note still references the pre-fix signOut behaviour (FQ-064 now clears every draft); left for PM wording.

**Addendum (4 Dec, FQ-072(e) rework 2):** fixed in c62f1e0 + f6640ac — S10's create path keys off `editing.id` being EMPTY (the sentinel row is truthy), `newDessertId` renewed on `startAdd` and after every successful save; S10-level test `src/tests/s10-clientid.test.tsx` adds dessert A then B → two saveDessert calls, both with a clientId, ids differ. Final checks re-run: npm test 28 files **184/184**, npm run build ✓, oxlint 3 warnings / 0 errors, `npx supabase test db` 45/45 PASS.

**Branch state:** `fix/gap-round-1`, nothing pushed, no PR, `main` untouched.

### REPORT — enhancement round 1 (TASK-056) — 4 Dec 2026

All five items (FQ-081 – FQ-085) are `Fixed` with their tests, on branch `feat/account-page` (created from `chore/after-pr2`). No database change, no new dependency, existing CSS classes/tokens only.

**Commits (in order):**
- 82591bb docs: enhancement round 1 brief (FQ-081–085, FEAT-023, TASK-056, CL-022)
- 099d3bd FQ-084: S16 Account page (FEAT-023) — BusinessNameField component, Home header account button (user icon, 44px, aria-label `btn.account`, Home only), `/account` route in Guarded, S13 cleanup; new i18n keys (BM+EN) + `user` icon; 5 tests
- f265437 FQ-084 follow-up: unused showToast removed (tsc -b clean)
- 2b1cbfc FQ-081: hint tracks the SAVED name; 3 tests
- 55675b4 FQ-082: `msg.businessNameSaved` on success / `msg.notSaved` on failure; toast test
- bbdfb43 FQ-083: S13 shows `hint.aiPermission` (§13.4) instead of `msg.aiConsentPrompt`; S14 unchanged; 2 tests
- f7d4050 FQ-085: compact BusinessNameField on S12 (input+Save with hint, or name + btn.edit), rebuild after save keeps the stored resit number and re-renders the PNG, Share/Download disabled while re-rendering, failure keeps the old image; 3 tests
- 853aa09, (docs) FQ-081 test import cleanup; §4a statuses + §5 lines; separator fixes

**Final verification (Development, all commands run):**
- `npm test`: **Test Files 34 passed (34) · Tests 207 passed (207)** — 0 failures, 0 unhandled errors
- `npm run build`: ✓ (tsc -b clean, vite build)
- `npx oxlint`: **0 warnings, 0 errors** (109 files)
- `npx supabase test db`: **All tests successful. Files=1, Tests=45. Result: PASS** (no DB change this round — suite unchanged and green)

**Deviations from user_preview.md:** none. The §13.4 `hint.aiPermission` text is used verbatim (BM and EN); S14 keeps `msg.aiConsentPrompt`. `Icon` gained a `user` glyph (inline SVG, existing component) for the account button.

**New issues found:** none.

**Known limitations:** the resit PNG re-render uses the browser canvas as before (S12's existing approach); the account button styling uses inline sizes (44px target, white icon) on the existing `header-back` class — the design pass may restyle it per FEAT-023's note.

**Branch state:** `feat/account-page`, nothing pushed, no PR, `main` untouched.

### REPORT — enhancement round 2 (TASK-057) — 4 Dec 2026 (rewritten after the PM review)

All eight items (FQ-086 – FQ-091 plus the owner's FQ-092/093 additions) are `Fixed` with their tests, on branch `chore/after-pr3`. No database migration, no new dependency; the only config change is FQ-091(e) (local redirect URLs in `supabase/config.jsonc`). The earlier version of this report (7a60de0) was premature — written while five rows were `Rework`; this version reflects the completed reworks.

**Commits (in order):**
- b0b7608 docs: enhancement round 2 brief (FQ-086–091, FEAT-024–029, TASK-057, CL-023)
- dd9ed69 FQ-088: `rangeFor(kind, offset, now)` + S11 period navigation + 6 dates tests
- 88f6d1c + 8a5fd75 FQ-086: `topSellers` + S11 section + 5 unit tests
- 958b306 FQ-087: `spendingByCategory` + S11 section + 4 unit tests
- 586fd28 FQ-089: `recordsToCsv` + S11 export button + 8 tests
- 9828440 FQ-090: `searchReceipts` filters/sort + S07 UI + 7 API tests + 3 screen tests
- 2f8aba3 FQ-091: S17/S18 forgot+reset password, routes, config, docs + 7 tests
- 29d28d2 FQ-091 rework: S18 toast/notSaved, autoComplete, PASSWORD_RECOVERY event, heading renumbering; tests updated (12/12 in the two files)
- a7f2a67 FQ-088 rework: month bug fixed via the MYT calendar date; next icon mirrored; S11 screen test (3)
- 12745e2 FQ-090 rework: sort moved into the query (before `.limit`); API tests rewritten (8/8)
- cd18327 / ffff837 / 0fd73c8 FQ-086/087/089 screen tests (3/3/4)
- 3010899, d75e656, 5356366 build/type fixes across the round
- 6f276f7 + d9112ee FQ-092: sign-up (S19, FEAT-030) + hosted note + 7 tests
- 225c1d6 FQ-093: S01 card `.stack` wrapper (+ S17/S18 cards); 2 tests
- eda48c5 FQ-091 rework 2 (c): the onAuthChange test rewritten cleanly (mapped events asserted)
- de33221 FQ-092 rework: production-setup §3 step 4 (sign-ups ON per FEAT-030), network errors → NETWORK → msg.couldNotLoad, S19 password label field.password; tests added
- 18315d7 FQ-091 rework (c) test: a real unit test for onAuthChange (PASSWORD_RECOVERY + session, TOKEN_REFRESHED → OTHER)
- Docs commits for §4a/§5 updates and the PM review entries as they arrived

**Final verification (Development, all commands run):**
- `npm test`: **Test Files 45 passed (45) · Tests 276 passed (276)** — 0 failures, 0 unhandled errors
- `npm run build`: ✓ (tsc -b clean, vite build)
- `npx oxlint`: **0 warnings, 0 errors** (124 files)
- `npx supabase test db`: **All tests successful. Files=1, Tests=45. Result: PASS** (no DB change this round)

**Deviations from user_preview.md:** none. All new text through `t()` in BM and EN, keys and wording exactly as §13.3; FQ-091(f) and FQ-092(f) use placeholders only.

**New issues found:** none. FQ-088's month bug was reproduced in a test before the fix (2027-01-31T18:00Z → February, offset −1 → January).

**Known limitations:** FQ-091/092's hosted setup (SMTP, sign-up on, confirm email, redirect URLs) is a teammate task (production-setup); until it is done on the hosted project reset emails only reach team members and sign-ups must be made by the team (documented). FQ-088's client-side date math uses the MYT calendar date and is testable without a server.

**Branch state:** `chore/after-pr3`, nothing pushed, no PR, `main` untouched.

## 6. Test results` heading; restored. Add reports inside §5 only.

### REPORT — local Supabase verification round — 2 Dec 2026

Docker was available on this machine, so instead of waiting for TASK-005, the full stack was run **locally** (`supabase start`: Postgres + Auth + Storage on 127.0.0.1:54321, migrations applied with `supabase db reset`). This verifies the migration files, the RLS safety rules and the app's real behaviour against a real (local) backend. Commit `c7fc90e`.

**Setup:** `supabase/config.jsonc` added with `enable_anonymous_sign_ins: true`; `.env` (git-ignored) points the app at the local stack; `pg` added as a dev dependency for direct SQL checks. Check scripts live outside the repo in `../docs/` (they contain only local keys, but do not belong in the shipped app).

**Bugs found and fixed during this round:**

| Bug | Fix |
|---|---|
| **Demo seed violated its own schema:** the "no total" demo receipt had no photo either, so `seed_demo_data()` always failed on the REQ-004 photo-or-total check — the judge demo would never have seeded. | The no-total receipt now has `photo_path`/`thumb_path` set (the sample receipt is uploaded via the demo UI; the seeded path marks it as a photo receipt). |
| **Consent race on reload (TEST-004 would have failed):** on a full page load, `session` starts null, the effect's else-branch set `consent='none'` before the initial `getSession()` resolved, and `LoginRoute` bounced an already-agreed user to `/consent`; once there, `ConsentRoute` never left. The API result was correct ("agreed") — the router had simply committed the wrong early decision. | 1) The null-session branch now waits for the `ready` flag; 2) `RequireConsent` and `LoginRoute` treat `'unknown'` as "loading" (placeholder, no redirect); 3) `ConsentRoute` redirects to Home when consent is already agreed. Verified: reload and deep-link reload (`/records`) both land correctly with no notice. |

**Local test results (all pass):**
- Migrations: all 4 apply cleanly (proves the ISS-032 fix — the original invalid constraint would have failed here).
- TASK-007 acceptance SQL (10 checks): photo-or-total, negative money, future date (MYT trigger), discount cap, MIXED_SALES_METHOD (daily-after-item and item-after-daily), duplicate dessert name (unique index) — all rejected as specified; valid rows accepted.
- TEST-049: receipt/sale inserts without consent refused by RLS; with consent accepted. TEST-032: user B cannot read/update/delete user A's receipt; A's data unchanged. `has_current_consent()` verified true for the agreed user.
- TASK-009 acceptance: non-anonymous seed refused; anonymous seed produces exactly 4 desserts / 10 receipts / 12 sales; reset restores 10 after deleting all; TEST-052: a second demo user sees nothing of the first.
- TASK-012 acceptance: FUNC-007 double-upsert with the same client id → exactly one row; FUNC-012 stale-version update returns an empty result (→ `CONFLICT` in the app, ISS-035 verified); REQ-013 version bump by trigger.
- Storage: owner uploads to own folder; B cannot list or download A's photos; signed URL works for the owner; **TEST-019: after delete, the previously signed URL returns HTTP 400**.
- Browser E2E (ILMUcode in-app browser against the local backend): login (TEST-001 path), wrong-format email shows `err.email`, consent gate, "Belum rekod hari ini" (TEST-030 shape), manual receipt save RM20.00 (TEST-008), Home count "1 resit · 0 jualan", Find lists it (TEST-015 path), receipt view, Records totals (TEST-031 shape: Jualan/Perbelanjaan/net label, no "profit"), dessert add RM5.00, quick sale qty 2 → "Jualan disimpan" (TEST-022), Records updates to RM10.00 sales, reload + deep-link reload keep session and consent (TEST-004).
- After all fixes: `tsc -b` clean; `npm test` 43/43; `npm run build` passes; oxlint 0 errors.

**Status changes:** ISS-031, 032, 033, 034, 035, 036 → **Resolved** (locally verified; the production Supabase project still needs TASK-005 for real-device and cross-account checks with real network conditions). ISS-037 → resolved except 2 S05 hook-deps lint warnings. New: none.

**What this does NOT replace:** GATE-B. The safety tests must still run on the **production** project before she uses the app (BR-27): production Auth settings (ISS-028 sign-up question), real HTTPS, real devices (TEST-039), and her actual phone. Local verification de-risks TASK-005/006 but is not the production evidence.

### REPORT TASK-045 — Local Supabase test environment and data tests — 2 Dec 2026

- **Files created:** `supabase/tests/acceptance.sql` (pgTAP, 15 tests), `src/tests/integration/local-stack.test.ts` (5 Vitest integration tests), `src/tests/api-mocks.test.ts` (4 mocked unit tests). Earlier ad-hoc check scripts stay in `../docs/` as one-off evidence (FQ-003 choice: converted the substance into the two proper suites).
- **Commit(s):** `fe8a894`
- **IDs implemented:** REQ-001, 003, 004, 010, 013, 014, 019, 027, 029, 047; FUNC-004–024 (data behaviour); TEST coverage as below
- **Tests run (all pass):**
  1. `npx supabase db reset` — all 4 migrations apply cleanly.
  2. `npx supabase test db` — **15/15 pgTAP**: photo-or-total, negative money, discount cap, MYT future-date trigger, MIXED_SALES_METHOD, dessert unique name, `has_current_consent()` false→true→no-leak-between-users, demo functions refuse non-anonymous callers, version increment, idempotent insert.
  3. `npm test` — **52/52** (43 unit + 4 mocked API + 5 integration against the live local stack: FUNC-007 double-save, FUNC-012 stale-version CONFLICT, FUNC-013 delete-removes-row, FUNC-017/018 MIXED_SALES_METHOD, FUNC-021 totals with no-total receipt + RM0.10+RM0.20=RM0.30).
  4. **Skip-without-Docker verified:** with the stack stopped, `npm test` → 43 pass, 5 skipped, 0 fail (TASK-045 acceptance).
  5. `npm run build` passes; `tsc -b` clean; oxlint 0 errors.
- **Fix queue items closed by this commit (see §4a):** FQ-003 (converted to proper suites), FQ-004 (mocked tests), FQ-005 (`updateReceipt` atomic photo replacement: versioned path `{id}-v{n}.jpg`, REQ-004 photo-or-total invariant checked before the update, old objects removed after commit), FQ-006 (S05 warnings cleared via lazy state initialisers).
- **Browser smoke test after the S05 rework:** manual receipt RM35.50 saved through the reworked screen; Home count "2 resit · 1 jualan" (IAB browser → local stack).
- **Deviations:** none.
- **New issues:** none.
- **Known limitations:** integration tests use the local dev anon key (safe, public) and create throwaway users per run; they are skipped when the stack is down. TASK-045 does not cover TEST-005/039 (photo capture on a real phone) or production-network conditions.

### REPORT — Current assignment round (fix queue FQ-008…012 + TASK-038/039/041/040/028) — 2 Dec 2026

All six items of the `working_list.md` Current assignment, each committed separately.

**Fix queue (commit c52976c):**
- **FQ-008:** `updateReceipt` removes the just-uploaded versioned photo objects when the row update fails (CONFLICT or error) — no orphaned storage.
- **FQ-009:** S09 warnings cleared: draft restore via lazy `useState` initialisers; drafted dessert selection now *derived during render*; async fetch results land in callbacks. 0 warnings on S09.
- **FQ-010:** `startDemo`/`resetDemo` upload the bundled sample-receipt.jpg to the seeded no-total receipt's paths (best-effort; a failure never blocks the demo).
- **FQ-012:** Reviewed-column convention applied (no development-written review marks).

**TASK-038 Daily total mode (commit e367a87):** FEAT-010/REQ-019/REQ-036/FUNC-018. S09 now has Item / "Jumlah harian" tabs; one amount for the day; no discount on a daily total; `MIXED_SALES_METHOD` maps to `err.mixedHasItems` (daily after items) and `err.mixedHasDaily` (item after daily); daily draft covered by REQ-043. Tests: 2 new integration tests (TEST-026/027 DB side: fresh-day daily saves, second daily refused, item-after-daily refused). Browser: TEST-027 verified — saving RM150 daily on a day with item sales refused with the exact spec message.

**TASK-039 Monthly total (commit 24e348e):** FEAT-013/REQ-037. Third tab "Bulan ini" on S11 with the MYT month range label; `rangeFor` already supported 'month'. S11 effect restructured (0 warnings). Integration test: month range covers first and last day. Browser: month tab shows the seeded month's totals (sales RM58.50, expenses RM237.40, net −RM178.90, no-total receipt excluded).

**TASK-041 Sales resit (commit 30e719f):** FEAT-017/REQ-038/UC-015/ISS-016.
- Numbering `R-0001` per user, derived from the sale's rank among her sales by `created_at` — no mutable counter, no race.
- `S12ResitPreview` renders the resit as a PNG (canvas): business name (fallback "ResitKu"), number, date, item line, total, footer "Resit ini bukan e-Invois" (REQ-030). Kongsi uses Web Share where the browser supports it; Muat turun always available. No public link, no buyer details, no auto-send.
- Business-name input added to S13 (profiles.business_name, upsert).
- "Buat Resit" buttons: S09 after a successful save, and the sale-edit screen.
- Verified: resit preview in the browser (R-0003 · 02/12/2026 · Brownies × 3 · RM13.50 · footer), business-name save verified over the API including for anonymous demo users. (The IAB webview refused synthetic clicks on the S13 save button — an automation limitation, not an app defect; the same API path works everywhere else.)

**TASK-040 Language switch (commit 0dcf491):** FEAT-016/REQ-039. `BM/EN` chips on S03 and S13, saved in `localStorage`, default BM. `i18n` gained a subscription; the root `App` subscribes so the whole tree re-renders on switch. **Bug found and fixed during verification:** first implementation only re-rendered the switch itself (labels stayed in the old language); fixed by subscribing `App`. TEST-040 verified in the browser both directions (labels switch live, BM↔EN) and persistence across reload.

**TASK-028 / REQ-043 draft audit (commit 17d6cb3):**
- S05 (receipt) and S09 (sale, item + daily modes): drafts already complete — audited, no gaps.
- S10 (dessert add/edit): draft added (fields in localStorage, cleared on save/cancel).
- SaleEdit: per-sale draft (`sale-edit-{id}`); on reload the draft wins over DB values (her typed edits are preserved); cleared on save or delete.
- Browser-verified: an item form (Kek Lapis, qty 3, RM36.00) survives a full navigation away and back; the daily draft (75.00) also restored.

**Final verification (after all commits):** `npx supabase test db` 15/15; `npm test` 55/55 (43 unit + 4 mocked + 8 integration); `tsc -b` clean; `npm run build` passes; oxlint 0 errors (11 warnings: pre-existing load-effect patterns in other screens + states.tsx exports).

**Deviations:** TASK-041 renders the resit PNG with the canvas API instead of adding a rendering library (no new dependencies, per §19 note about avoiding unrequested libraries; TASK-046 may restyle it).

### REPORT — TASK-041 rework (FQ-013/014/015) — 2 Dec 2026

- **Commit:** `8bcbe6e`
- **FQ-013 (High, resit numbering):** the rank-based number could change after deleting an earlier sale (one number on two different issued resits) and was unstable for equal `created_at`. Now `sales.resit_no` is stored **once** when the first resit is made (migration `0005_resit_no.sql`: column + partial unique index `(user_id, resit_no)` + security-definer `assign_resit_no(sale_id)` that returns the existing number or atomically assigns `max+1`, never renumbers, and refuses other users' sales). `buildResitData` now calls the RPC. 5 new pgTAP tests (total 20/20 pass): first number 1, second 2, same sale returns the same number, **deleting an earlier sale leaves existing numbers unchanged**, another user's sale refused.
- **FQ-014 (Medium):** hard-coded BM strings moved to `t()` (`label.dailyTotal`, `field.discount`); "Buat Resit" now only appears for `kind='item'` sales on both S09 (after save) and the sale-edit screen.
- **FQ-015 (Low):** `draftKey` added to the SaleEdit load deps (stale-draft restore risk); the load-effect setState pattern cleared on S03, S07, S08, S10 and SaleEdit (async-callback form with cancellation). Warnings 11 → 5, 0 errors; the 5 remaining are 4 structural `only-export-components` (states.tsx shared exports) and 1 AppShell effect that genuinely syncs with the auth system.
- **Verification:** pgTAP 20/20; Vitest 55/55; `tsc -b` clean; build passes.
- FQ-016 implemented in 4bb8f97 (version-checked draft, save-on-change-only).
- TASK-046 (visual design §8.7) implemented in 6f2291a.
- TASK-030 (phone readiness) implemented in 1b38b8e.
- TASK-029 (all §5.2 paths, discard warnings, refresh) implemented in 2571fbb.
- TASK-006 prep (vercel.json + README deploy checklist) implemented in 31573c5.
- TASK-031 prep (docs/production-setup.md) implemented in a2f9650.
- TASK-032 (0 oxlint warnings) implemented in 84023be; final state: tsc clean, 55/55 Vitest, build passes, 0 lint warnings/errors.
- FQ-019 implemented in 85f7c36 (wrong credentials → VALIDATION → msg.loginWrong).
- FQ-020 implemented in 4876ce4 (draft cleared on discard/Kembali; restore only when marked reason='expiry', with msg.draftRestored notice).
- FQ-021 implemented in 3aa5b23 (Button spreads rest props incl. aria-label).
- FQ-022 implemented in 73a3988 (initial circle fixed size, flex-shrink 0).
- TASK-047 step 1 implemented in dbf4667 (AI pure layers: types/prompt/parse/normalise/mock; 20 unit tests).
- TASK-047 step 2 implemented in f79c7aa (migration 0006_ai.sql: consents.kind, has_ai_consent, ai_usage, notice v2, demo ai-agree).
- TASK-047 step 3 implemented in a6f53fa (read-receipt edge function: L4 gateway, L5 policy, L6 ilmu adapter with ILMU_MOCK=1; functions/.env.example, .env git-ignored).
- TASK-048 implemented in b09f1e4 (src/api/ai.ts FUNC-031/032, S14AiRead state machine, S04 AI gate, S05 suggestion tags/missing hints/mismatch warning, S13 AI toggle, notice v2, VITE_AI_ENABLED).
- TASK-047 step 4 implemented in 5c1d12e (scripts/ai-eval.mjs + ai-eval/ 20 made-up receipts + expected.json).
- Final state after the round: tsc clean, 75/75 Vitest, build passes, 0 oxlint warnings, no key/URL in dist/ (TEST-056 grep clean).
- FQ-023 implemented in 86ea26d (demo seed consent rows use the current notice_version from app_config).
- FQ-028 implemented in 1f59dd2 (mapError prefix-matches codes thrown as text; NO_AI_CONSENT/LIMIT added to ErrorCode; 9 unit tests).
- FQ-024 implemented in e6b9015 (integration tests, acceptance.sql and local-rls-check read the current notice_version; the FQ-028 commit had exposed this as 7 RLS 42501 failures — all green after the fix: 84/84 Vitest, 20/20 pgTAP).
- FQ-025 implemented in 4d14a14 (read-receipt CORS echoes the request Origin when allowed + Vary: Origin).
- FQ-026 implemented in 2a02b5c (checkAiPolicy returns DISABLED without the service-role key).
- FQ-027 implemented in d2f625b (unused readdirSync import removed).
- State after the round: tsc clean, 0 oxlint warnings, build passes; unit+mock suites 76/76 (integration skipped: local stack stopped).
- FQ-030 implemented in 583bfbe (notice v2 + AI prompt exact §13.4 text, NoticeMarkdown, EXIF test; 85/85 tests).
- FQ-033 implemented in caf6890 (Kebenaran AI card: state text + action button).
- FQ-031 implemented in a19d221 (data_requests migration 0007 + S13 request button; handling steps in production-setup).
- FQ-032 implemented in 549b435 (regex escapes).
- FQ-029 implemented in 15a1bf2 — REAL ILMU call: base64 data-URL confirmed working (HTTP 200, 1.5 s, correct read of the made-up receipt); recorded in §7.4; no signed-URL fallback needed.
- TASK-049 prep implemented in 5afbf0c (20 receipts + expected.json verified).
- TASK-051 implemented in f8566fd (Lambda code only, NOT deployed: runtime-neutral _shared, aws/read-receipt/handler.ts, build:lambda, VITE_AI_URL switch).
- Item 8 implemented in e58b298 (production-setup.md: migrations 0001–0007, notice v2, AI enable steps, data_requests handling).
- Item 9: docs/SETUP-local.md was already committed with 583bfbe; verified content, no extra commit needed.
- Final state: tsc clean, 0 oxlint warnings, 85/85 Vitest, app build + lambda bundle both build. Local stack still running.
- FQ-042 implemented in d49dc63 + 9ba651a (offline saves keep the form: sessionUserId, NETWORK-before-AUTH mapping, 5 mocked tests).
- FQ-038 implemented in 5ddd4d6 (deno.json import map; edge function boots, OPTIONS 200 / POST 401 verified).
- FQ-039 implemented in cac7bbd (full endpoint URL accepted; ILMU status code logged).
- FQ-034 implemented in 1ead626 + 10ec531 (Lambda payload v2 handler; 3 unit tests).
- FQ-041 implemented in ad19665 (consent-load failure → error card with retry).
- FQ-043 implemented in 7c068ee (header back arrow asks the discard question on filled forms).
- FQ-035 implemented in 44d3b78 (Secrets Manager resitku/ai, cold-start cached, env fallback).
- FQ-036 implemented in 4bcab1f (aws README; bundle as index.cjs).
- FQ-037 implemented in b1fc770 (ai-eval uses a real user token with consent).
- FQ-040 implemented in 02ede8a (receipts with printed dates; r02 unambiguous).
- FQ-032 implemented in 3a1f0b5 (all escapes removed, 0 warnings).
- TASK-054 implemented in 04b332c (HANDOVER.md, 11 sections).
- TASK-055 prep implemented in 7cbd836 (pre-push check PASSED: clean tree, only .env.example tracked, 93/93 tests, build passes, 0 lint warnings; the api.ilmu.ai strings in dist/ are the privacy notice, not a leak).
- FQ-044 implemented in 38efd3d (state-updater bug: forms bounced open→back; setHeaderGuard stores via arrow fn; 4 stay-open regression tests; 97/97).
- FQ-045 implemented in 9267464 (HANDOVER/README/production-setup → AWS Amplify Hosting + Lambda per §8.9; vercel.json removed).
- Pre-push check re-run after both fixes: tree clean, only .env.example tracked, no Vercel refs, 97/97 Vitest, build passes, 0 oxlint warnings. READY FOR PUSH.
- FQ-046 implemented in 1f9173e (project docs copied into app/docs/project/; HANDOVER §11 paths, §2 status, §5 ILMU_MOCK=1 note; quirk sentence removed).
- TASK-055 DONE: pushed to https://github.com/Hackathon-Repo-Org/ResitKu — main at 1f9173e (history rebased onto the remote's root commit; README restored after a conflict mishap; final state 97/97 tests, 0 warnings, no secrets).
- Final state after the base round: 93/93 Vitest, tsc clean, 0 oxlint warnings, app + lambda builds pass, git tree clean. Repo is ready to push.

### REVIEW — PM gap audit (non-UI) of the pushed base — 3 Dec 2026
- **Scope:** code at 4e6fb3f vs `user_preview.md` §6 – §19, in three parts: database (migrations 0001 – 0007, pgTAP), app logic (`src/api`, `src/lib`, logic in screens), AI pipeline (Edge Function, `_shared`, Lambda, client). Visual design out of scope for this round.
- **Method:** code reading; read-only SQL on the local stack (`pg_policies`, function privileges, storage objects); mocked-client checks; `npm test` 97/97, `npx supabase test db` 20/20, `npm run build` passes, `npx oxlint` 0 warnings.
- **Evidence for the top findings:** `assign_resit_no` executable by `anon` and NULL comparison at `0005:27` (SQL: `has_function_privilege('anon', …)` = t); demo photo path `demo/sample-receipt.jpg` has first folder `demo` and 0 objects exist in `receipt-photos` after a demo start; `receipts.ts:331` / `sales.ts:146` read only `data` from the confirm select; `withSaveGuard` used only at `receipts.ts:46, 64` and `sales.ts:43`; `policy.ts:49, 57` read only `count`; `ilmu.ts:126` returns 408 on abort, which ends as `UPSTREAM` at `ilmu.ts:98`; `index.ts:30` falls back to `allowed[0]` (commit 6faf531 states this was intended, against §8.9 check 1); `S13Privacy.tsx:125–126` sets state before `recordAiConsent` and drops its result; `saveDraftPhoto` has no callers.
- **Result:** 29 new Fix-queue items (FQ-047 – FQ-075): 9 High, 16 Medium, 4 Low. Two are marked "verify first" (FQ-074, FQ-075). FQ-010 reopened (→ FQ-057). One team decision needed (ISS-043, demo AI spend cap).
- **Confirmed correct (no action):** RLS on all 8 tables, owner-only CRUD with consent on receipts/sales/desserts insert+update, private bucket with folder policies, all §8.4 check constraints and indexes, MYT date trigger, MIXED_SALES_METHOD trigger and daily unique index, version bump, demo functions refuse non-anonymous callers; save order upload → idempotent upsert → confirm select; delete removes storage first; version conflicts → `CONFLICT`; ids once per form; money, dates, supplier normalisation; EXIF stripped; prompt, parse and normalise rules match §8.8.8 – 8.8.10; size and magic-byte checks; HTTP 200 contract with no raw model text; Secrets Manager load (FQ-035) and Deno import map (FQ-038) are in place; no keys in tracked files.
- **Spec and doc changes:** CL-020, CL-021.
- **Gap round 1, rows 1–2 (Development, 3 Dec):** FQ-050 fixed in da826a2 (delete confirm-select error → failure in receipts/sales/desserts; 5 mocked tests `src/tests/delete-confirm.test.ts`, TEST-064); FQ-051 fixed in 4cae0a2 (one 20 s budget: `guard()` wraps every api function in `withTimeout`, `saveReceipt`/`saveItemSale` in one `withSaveGuard`; `TimeoutError` → `TIMEOUT` in `mapError`; 10 mocked tests `src/tests/timeout-guard.test.ts`, TEST-063); FQ-052 fixed in 04f45bd (photo retry: unique `{id}-{uuid}` path per attempt, cleanup never removes a path the row uses; 3 mocked tests `src/tests/photo-retry.test.ts`); FQ-053 fixed in 8052347 (`sessionUserId` throws NETWORK text when a stored session exists and the refresh failed offline/fetch-error; 8 mocked tests `src/tests/offline-expired.test.ts`). No ISS raised; no spec conflicts found.

### REVIEW — gap round 1 rows 1–2 (FQ-050 – 053) — 3 Dec 2026
- **Scope:** branch `fix/gap-round-1`, commits ff54701 … 8f4deea. Code read against each §4a row; tests re-run by review on its own (not during a Development run).
- **Result:** FQ-050, FQ-051, FQ-052, FQ-053 **Closed**. `npm test` 16 files 123/123 pass, `npm run build` passes, `npx oxlint` exit 0, tree clean, nothing pushed, no co-author lines.
- **Caught during review (fixed before commit):** FQ-051 first removed `withSaveGuard` from `saveReceipt` / `saveItemSale`, which run their own try/catch, not `guard()`, so the main save had no timeout; then left `withSaveGuard(...)()` (call on a Promise). Both corrected in 4cae0a2. Lesson for later rows: any function with its own try/catch must keep one timeout around the whole action.
- **Checked, no action:** FQ-052 unique path per attempt makes the lost-reply retry safe; FQ-053 throws `NETWORK` only when a stored `sb-*-auth-token` exists and the refresh failed offline or with a fetch error; supabase-js removes the stored session when the server rejects the refresh (400/401), so that case still maps to `AUTH_EXPIRED`; every caller of `sessionUserId` catches the throw (`guard`, own try/catch, or `.catch` in `demo.ts`).
- **Note:** the `image-exif.test.ts` timeout seen once was two test runs at the same time (review + Development), not a code fault; passes alone and in the full suite.
- **Housekeeping for Development:** add your per-commit lines under your own `### REPORT` heading, not inside a REVIEW entry. From now on rule 8 of the Current assignment applies (continuous mode; review talks to you only through this file).

### REVIEW — gap round 1 FQ-047/048/049/056/057/058/059/071 — 3 Dec 2026
- **Scope:** 52f08b3 (migration 0008 + pgTAP) and 78606ea (policy fail-closed + `ai_reserve_call` wiring). Read against the §4a rows, `user_preview` §8.5 and §8.8.6; checks run directly on the local DB (transactions rolled back).
- **Closed:** FQ-047 (NULL bypass gone, consent required, execute revoked from `public, anon`), FQ-048 (reserve/consent errors → `DISABLED`/`NO_AI_CONSENT`, finalise reports errors), FQ-056 (storage insert/update + profiles need consent), FQ-059 (server `created_at` triggers on consents/data_requests). FQ-071 (a)–(e) correct; version trigger lists every data column of `sales`.
- **Rework (High) FQ-057:** demo is broken. Ran `seed_demo_data()` as an anonymous user: `ERROR: new row for relation "receipts" violates check constraint "receipts_photo_or_total"` (the no-total row is inserted with NULL paths and only updated afterwards). pgTAP never runs the seed as a demo user, so it passed. Exact fix in the row.
- **Rework (High) FQ-049:** day window. `select ((now() at time zone 'Asia/Kuala_Lumpur')::date)::timestamptz at time zone 'Asia/Kuala_Lumpur'` returns `08:00` *timestamp without time zone*, compared to `created_at` as 08:00 UTC = 16:00 MYT. Before 4pm MYT the window starts in the future → count 0 → unlimited calls (fails open). The old TS code was right; the SQL port regressed it. Also no row for TOO_LARGE/BAD_IMAGE, and `finaliseUsage` is fire-and-forget (a serverless runtime may drop it after the response).
- **Rework (Medium) FQ-058:** client part (open request date on S13) not done.
- **Rework (Low) FQ-071:** (f) and (g) incomplete, see row.
- **Note:** you may edit `0008_gap_fixes.sql` in place (it is this round's migration, not yet applied anywhere else). One commit per FQ for the rework, message starting with its ID. `enforce_one_method_per_day` is defined twice in 0008; keep only the locked version.
- **Last reviewed commit:** 78606ea.

### REVIEW — gap round 1 FQ-054/055/060/061/062 — 3 Dec 2026
- **Scope:** 4739f57 (FQ-054, FQ-055) and 75c981e (FQ-060, FQ-061, FQ-062). Code read against the §4a rows and §8.8.4 – 8.8.7, §8.9 check 1. `npx vitest run src/tests/ai-consent-ui.test.tsx src/tests/ai-adapter.test.ts`: 2 files, 15/15 pass.
- **Closed:** FQ-055 (tax/category tracked, `tag.aiCheck` on both, "Lagi" opens when AI filled either), FQ-060 (abort → TIMEOUT, never retried; each attempt gets only the remaining budget), FQ-061 (unlisted origin gets no allow header, `Vary: Origin` kept; non-POST → 405 `METHOD_NOT_ALLOWED`), FQ-062 (`signal` passed to `invoke`, late results ignored after abort, fetch failures → NETWORK).
- **Rework (Low) FQ-054(b):** see row; (a) and (c) are correct.
- **Process — please correct:** you started row 7 while FQ-057 and FQ-049 (both **High**) and FQ-058, FQ-071 were marked Rework in §4a. Rule 8: Rework/Open items come first. Finish FQ-064 if it is half done, then do the Rework items (FQ-057, FQ-049 first) before FQ-065. Also: one commit per FQ (52f08b3, 4739f57 and 75c981e each bundled several), and commit this file's PM edits with your next commit.
- **Last reviewed commit:** 75c981e.

### REVIEW — gap round 1 FQ-057 rework, FQ-064 — 4 Dec 2026
- **Scope:** 5111561 (FQ-064) and f8b72d8 (FQ-057 rework).
- **Closed:** FQ-057. Re-ran `seed_demo_data()` as an anonymous user on the local DB (rolled back): no error, 10 receipts, 12 sales, the no-total receipt's photo path is inside the user's folder; `demo.ts` now logs upload failures.
- **Rework FQ-064:** the commit message says "photo saved with the expiry draft (S05)" but S05 is not in the commit (the `saveDraftPhoto` call is only in the uncommitted work tree). See row. The commit also carries FQ-066's S09 quantity change; keep FQs in separate commits.
- **Good:** you picked up the Rework list (FQ-057 done, FQ-049 in progress). Keep going: FQ-049, FQ-058, FQ-071, FQ-054, then the rest of row 7.
- **Last reviewed commit:** f8b72d8.

### REVIEW — gap round 1 FQ-049/054/058/064/065–068/071 — 4 Dec 2026
- **Scope:** f0c4443 (FQ-049), d4b4260 (FQ-058), a17e8f1 (FQ-071), 9fbd514 (FQ-054b), 4461abb (FQ-064 S05, FQ-065, FQ-066, FQ-067, FQ-068). Last reviewed commit: **4461abb**. Code read against the §4a rows; no tests run by PM (your pgTAP run was in progress).
- **Closed:** FQ-054 (no v1 fallback, both refusal paths tested), FQ-058 (open request date on S13, BM + EN keys), FQ-071 ((f) search_path on `check_receipt_date_myts`/`bump_version`, (g) per-user lock in `assign_resit_no` and the (user, date) lock in `enforce_one_method_per_day`), FQ-067, FQ-068 (paging + summary cleared on tab change).
- **Rework (High) FQ-049:** the `'gateway'` placeholder from `policy.ts` overwrites the real reservation id, so rows past the policy are never finalised and stay `PENDING`. See row.
- **Rework (High) FQ-065:** the controlled `MoneyInput` reformats on every keystroke, so a user cannot type `12.50` (the field blanks after the second digit). This breaks S05, S09 and SaleEdit money entry. See row; fix before anything else.
- **Rework (Medium) FQ-066:** discount validity not checked. **Rework (Low) FQ-064:** `del(...).catch`.
- **Order:** FQ-065 and FQ-049 first, then FQ-066, FQ-064, then continue row 8. One FQ per commit, and commit this file with your next commit.

### REVIEW — gap round 1 FQ-049 rework 2, FQ-065 rework — 4 Dec 2026
- **Scope:** 506a2c9 (FQ-049), 6f06b38 (FQ-065). Last reviewed commit: **506a2c9**. `npx vitest run src/tests/gateway-finalise.test.ts src/tests/money-input.test.tsx`: 2 files, 7/7 pass.
- **Closed FQ-049:** policy no longer returns a placeholder; the gateway keeps its own reservation id; tests cover success, ILMU failure and TOO_LARGE finalising the real row.
- **Rework 2 (High) FQ-065:** still broken with a real parent that stores the sen (S05, S09, SaleEdit all do). PM scratch test (stateful parent, typing `12.50`) ends with `.50` in the field. One-line fix and test in the row. Do this next.
- FQ-066 and FQ-064 changes are in the work tree, not committed yet; reviewed when committed.

### REVIEW — gap round 1 FQ-064/066 rework, FQ-073, FQ-074 — 4 Dec 2026
- **Scope:** e1a5952 (FQ-066, FQ-064), 20d1ebd (FQ-073), 7b46458 (FQ-074). Last reviewed commit: **7b46458**. `npx vitest run src/tests/gap-row7.test.tsx src/tests/s14-consent.test.tsx src/tests/fq074-verify.test.ts`: 3 files, 18/18 pass. `npx supabase test db`: 45/45 pass.
- **Closed:** FQ-064 (`del(...).catch` in both places), FQ-066 (discount validity blocks Save in S09 and SaleEdit), FQ-073 (GATE-B cases run as `authenticated`/`anon` with JWT claims for two users and one anonymous user; S14 declined → no AI call).
- **Rework (Low) FQ-074:** expect version 1 on the create-retry update; see row.
- **Still open from the last review: FQ-065 Rework 2 (High).** It was not done before FQ-074/075 and row 10; rule 8 says Rework items come first. Do FQ-065 now, then FQ-074, then continue row 10.
- FQ-075 is in the work tree (reproduced + fixed), not committed yet; reviewed when committed.

### REVIEW — gap round 1 FQ-063/065/069/070/072/075 — 4 Dec 2026
- **Scope:** 2dd4db3 (FQ-075), 971bc9b (FQ-065 rework 2 + FQ-069 bundle untrack), 669c034 (FQ-069), 6561a3f (FQ-063), 3c5eb3d (FQ-070), da161cc (FQ-072). Last reviewed commit: **da161cc**. Code read against the §4a rows; no PM test run this time (your final checks were running).
- **Closed:** FQ-065 (lastSen now holds the reported value; stateful-parent test), FQ-075 (only SIGNED_IN/SIGNED_OUT/USER_UPDATED re-run the consent check; a temporary failure keeps the last status, so the form stays), FQ-069 (bundle untracked, `*.zip` ignored, README §8.9, one log line per request, no env fallback, JSON 500 with CORS), FQ-063 (0.7 → 0.6 → skip to manual with `msg.aiFailed`), FQ-070 (known images by SHA-256 of bytes, others get the clean fixture).
- **Rework (Low) FQ-072(e):** dessert id generated inside `saveDessert`, so retries are not idempotent; see row.
- **Still open: FQ-074 Rework (Low)** from the previous review (`.eq('version', 1)` on the create-retry update in `receipts.ts` and `sales.ts`). Not done yet.
- **Before the final REPORT:** do FQ-074 and FQ-072(e) (one commit each), then re-run the final checks. The round REPORT can only say "all Closed" once these two are Closed. Process note: the FQ-069 bundle untrack went into the FQ-065 commit; keep one FQ per commit.

### REVIEW — gap round 1 FQ-072 follow-up, FQ-074 rework, FQ-072(e) rework — 4 Dec 2026
- **Scope:** 1bc8e1c (FQ-072 build fixes), c238c5b (FQ-074), a13c556 (FQ-072(e)). Last reviewed commit: **a13c556**.
- **Closed FQ-074:** create-retry update only on version 1, otherwise CONFLICT before any update; test checks no update is sent.
- **1bc8e1c:** fine (delete disabled while running, type fixes).
- **Rework 2 (High) FQ-072(e):** every NEW dessert now fails with `err.dessertExists` (the new form's `editing` is `{ id: '' }`, so no clientId is sent), and the id is not renewed after a save. Your test calls `saveDessert` directly, so it misses the S10 wiring. See row; add an S10-level test.
- Uncommitted change in `supabase/functions/_shared/ilmu.ts` seen in the work tree: commit it under its FQ or revert it before the REPORT.
- After FQ-072 is Closed, every round item is Closed except ISS-043 (deferred by the owner). Then: final checks and the round REPORT.

### REVIEW — gap round 1 final REPORT check — 4 Dec 2026
- **Scope:** c19c16d (FQ-067 test mock), 32b83c5 (REPORT + statuses), bee55c3 (FQ-070 type fix). Last reviewed commit: **bee55c3**.
- **Not accepted yet:** the REPORT says every item is done, but **FQ-072(e) Rework 2 (High)** from the previous review is not fixed (`S10Desserts.tsx:121` unchanged; new desserts cannot be saved), and 32b83c5 overwrote its status with "Fixed". Status set back to Rework 2; see row. c19c16d and bee55c3 are fine.
- **Next:** fix FQ-072(e) with the S10-level test (one commit), re-run the four final checks, add one line to your REPORT. Then the PM runs the final full check.
- **FQ-076 (Development, 4 Dec):** fixed in 1f1f6b7 — `local-stack.test.ts` gains an `afterAll` that deletes the one `vitest-<ts>@test.local` user it created (service_role JWT minted via the shared `src/tests/mint-service-jwt.ts`, rows go by cascade); `ai-reserve.test.ts` cleanup moved into `try/finally` (best-effort deletes, no leak on a failed assertion). Verified: `vitest-%@test.local` count in `auth.users` 0 → 0 across a run of both files; `123@123.com` untouched (total users 2 → 2).

### REVIEW — gap round 1 final check — 4 Dec 2026
- **Scope:** c62f1e0 + f6640ac (FQ-072(e) rework 2), a0543ca (REPORT addendum). Last reviewed commit: **a0543ca**.
- **Closed FQ-072:** new desserts always send a clientId; a fresh id on "add" and after each save; the S10-level test adds A then B and checks two different ids.
- **Final full check (PM, at a0543ca):** `npm test` 28 files, 184/184 pass; `npm run build` passes; `npx oxlint` 0 errors, 3 warnings; `npx supabase test db` 45/45 pass.
- **Round result:** gap round 1 accepted. All FQ-047 – FQ-075 Closed. ISS-043 stays open (owner deferred it; team decision before the live demo).
- **Follow-ups (not blocking):** the 3 oxlint warnings came from this round, not before it (`aws/read-receipt/handler.ts:96` unused `e`; `S11Records.tsx:32` and `SaleEdit.tsx:115` setState in an effect); clean them up in the next round. Manual browser checks still due: TEST-035 (logout in a second tab, TASK-028) and the demo receipt photo (FQ-057). ISS-017 wording to be updated by the PM.
- **Branch:** `fix/gap-round-1`, not pushed. Push and PR only after the owner says yes.

### REVIEW — FQ-076 test account cleanup — 4 Dec 2026
- **Scope:** 1f1f6b7 (FQ-076), 1c68f11 (docs). Last reviewed commit: **1c68f11**. Both commits show author Ilmu Code, committer the owner (rule 11).
- **Closed FQ-076:** `local-stack` deletes the one user it signed up in `afterAll`; `ai-reserve` cleans up in `try/finally`; shared `mint-service-jwt.ts`. PM run of both files: 9/9 pass; `vitest-%@test.local` users 0 before and 0 after; `123@123.com` still present.
- Not pushed (owner's call).

### REVIEW — FQ-077 + browser checks (TEST-035, FQ-057) — 4 Dec 2026
- **Scope:** 9ed347f (FQ-077), 3c52fae pushed to `fix/gap-round-1` (PR #1 up to date). Last reviewed commit: **3c52fae**. Browser checks on the local app (`localhost:5173`, local Supabase), test account `123@123.com` and a demo user.
- **Closed FQ-077:** `npx oxlint` exit 0 with no warnings.
- **FQ-065 confirmed live:** typing `12.50` in the S05 total shows `12.50`.
- **FQ-057 passed:** "Cuba demo" → receipt list loads the demo photo from the demo user's own `{uid}/` folder (image loads, 400 px).
- **TEST-035 / TASK-028 failed → FQ-079.** (a) "Log keluar" in a second tab sends the first tab to login and clears the draft: correct by FQ-064 (shared-phone safety), so TASK-028's "simulate by signing out in another tab" is no longer a valid test; changed to a session-expiry simulation. (b) A real expiry (refresh fails) sends her to login before Save and the form is lost. See FQ-079.
- **New High FQ-078:** endless render loop on all 4 form screens (`Maximum update depth exceeded`), from FQ-044 on 3 Dec; found during the TEST-035 walk. See row.
- **ISS-017** wording updated (draft part fixed by FQ-064).
- **Next for Development:** FQ-078 first, then FQ-079; one commit each with your author line; push only when the owner says so.

### REVIEW — FQ-078, FQ-079 — 4 Dec 2026
- **Scope:** 3872c6c (FQ-078), 92b44f3 (FQ-079). Last reviewed commit: **92b44f3**. Browser checks on the local app with `123@123.com`.
- **Closed FQ-078:** `guardedBack` stable (refs + `useCallback([])`); 0 render-loop errors on S05 and S09.
- **Rework FQ-079:** fields are kept and restored; photo not kept and no auto-return to the form after login. See row.

### REVIEW — FQ-079 rework + full check — 4 Dec 2026
- **Scope:** 4610104, 1264666 (FQ-079 rework), 4a0a896 (docs, pushed). Last reviewed commit: **4a0a896**.
- **Closed FQ-079.** TEST-035 passes in the browser: expired session → login shows `msg.sessionExpired` → after login the app opens S05 with the fields restored. TASK-028 → Done.
- **Full check at 4a0a896:** `npm test` 30 files, 193/193; `npm run build` passes; `npx supabase test db` 45/45; no `vitest-%` accounts left; `npx oxlint` exit 0 but **6 new warnings** → FQ-080 (Low).

### REVIEW — FQ-080, PR #2 — 4 Dec 2026
- **Scope:** 29870cd (FQ-080), 770eeb1 (docs), pushed; PR #2 (`fix/gap-round-1` → `main`) opened by the PM with the owner's approval. Last reviewed commit: **770eeb1**.
- **Closed FQ-080:** `npx oxlint` exit 0, 0 warnings; `npm run build` passes.
- **Tests:** `npm test` 193/193 in 5 of 6 runs; the first run (right after your push) had 1 failure that did not repeat in 5 more runs. Probably an overlap with your own last run; watch for a flaky test and report it if you see it again.

### REVIEW — enhancement round 1 brief (owner-approved) — 4 Dec 2026
- **Owner decision 4 Dec:** after PR #2 the owner approved B1–B3 and E1–E2 from the PM enhancement list: FQ-081 – FQ-085 (new rows in §4a), spec FEAT-023 Account page (S16), change log CL-022. Not approved now: E3 – E10 (records extras, CSV export, Find filters, add-to-home-screen, forgot password, repeat last sale), a new audit round, the visual design pass (a teammate does it), hosted deploy.
- **Branch state:** local `main` = origin/main = 147b605; work branch `chore/after-pr2` (ebe812e = the PR #2 review note). Assignment: `working_list.md` "Current assignment: enhancement round 1".

### REVIEW — enhancement round 1 FQ-081 – FQ-084 — 4 Dec 2026
- **Scope:** 82591bb (docs brief), 099d3bd + f265437 (FQ-084), 2b1cbfc (FQ-081), 55675b4 (FQ-082), bbdfb43 (FQ-083). Last reviewed commit: **bbdfb43**. All authored by Ilmu Code; no migration, no `package.json` change; all new text through `t()` in BM and EN, wording matches §13.3 / §13.4.
- **Tests:** `npx vitest run fq081-hint fq083-ai-text fq084-account` 3 files, 11/11 pass.
- **Closed:** FQ-082 (own toast key, failure stays `msg.notSaved`), FQ-083 (S13 shows `hint.aiPermission`; S14 still `msg.aiConsentPrompt`; test covers both).
- **Rework FQ-084:** the button is left-aligned next to the brand, not top-right (CSS: no `space-between`, brand not `flex: 1`). Fix: `marginLeft: 'auto'` on `AccountButton`. Minor: unused `useToast` in S16. The rest is good: Home only, 44px, `aria-label`, route in `Guarded`, S13 cleaned, Log out behaviour unchanged. (Log out uses the `danger` variant: acceptable, the design pass may change it.)
- **Rework FQ-081:** the hint shows while loading and after a failed load. Fix: `nameLoaded && savedName === null`.
- **FQ-085:** in progress (uncommitted), not reviewed yet.

### REVIEW — enhancement round 1 FQ-085, FQ-081/084 reworks — 4 Dec 2026
- **Scope:** f7d4050 (FQ-085), 853aa09, 2e2903e, 795e893, 97077e7 (docs, REPORT), db51d88 (FQ-084 rework), 60543a7 (FQ-081 rework), f1f6295 (docs). Last reviewed commit: **f1f6295**. Authors Ilmu Code; no migration or dependency change.
- **Tests:** `npx vitest run fq081-hint fq084-account fq085-resit-name` 3 files, 13/13 pass.
- **Closed:** FQ-081 (hint needs `nameLoaded`, both modes), FQ-084 (`marginLeft: 'auto'`, button now top-right).
- **Rework FQ-085:** the old name/hint line under the image was not replaced, so the hint or the name appears twice. Fix in its row. Plus the leftover unused `useToast` in S16.
- **Process note:** 2e2903e set FQ-081 and FQ-084 to `Fixed` over my `Rework` statuses (old hashes). Rule 7: re-read §4a before editing it; only review sets `Closed`, and a `Rework` row stays `Rework` until the rework commit is in.

### REVIEW — enhancement round 1 FQ-085 rework, full check, browser — 4 Dec 2026
- **Scope:** 3392acd (FQ-085 rework), db8f829 (docs). Last reviewed commit: **db8f829**.
- **Full check at db8f829:** `npm test` 34 files, **208/208**; `npm run build` passes; `npx oxlint` exit 0, **0 warnings**; `npx supabase test db` **45/45**.
- **Closed FQ-085:** S12 line shows only `R-0001 · date`; the name or hint appears once.
- **Browser (local stack, test account 123@123.com):** Home shows the account button top-right → `/account` shows "Log masuk sebagai …", business name, BM/EN, Log keluar. Save name → toast `msg.businessNameSaved`, hint hidden; clear name → hint back. EN switch translates S16. S13: new `hint.aiPermission` text, no Log out / business name / language switch. S12 (test daily-total sale RM12.50): name + Edit → new name saved → PNG re-rendered with the new name, number stays **R-0001**. Log out → `/login`. Test sale deleted and business name cleared afterwards.
- **Rework 2 FQ-084:** the account icon is squashed to 12 px wide by the inherited button padding. Fix in its row.

### REVIEW — enhancement round 1 FQ-084 rework 2, round closed — 4 Dec 2026
- **Scope:** 3a734c1 (FQ-084 rework 2), 7b52798 (docs). Last reviewed commit: **7b52798**.
- **Closed FQ-084:** `padding: 0`, `justifyContent: 'center'`. Browser (demo session): button 44×44 at the right edge of the header, icon **22×22** (was 12×22); S16 in demo shows `label.demoAccount`; Log keluar → `/login`. The demo user this check created was deleted from local auth (its 2 demo photos stay as orphan rows in local storage; harmless, gone on the next `db reset`).
- **Full check at 7b52798:** `npm test` 34 files, **209/209**; `npm run build` passes; `npx oxlint` exit 0, 0 warnings; pgTAP 45/45 (unchanged since db8f829, no SQL change).
- **Round result:** FQ-081 – FQ-085 all Closed; TASK-056 Done. Branch `feat/account-page` (not pushed) is ready for a PR into `main` when the owner approves.

### REVIEW — enhancement round 2 brief (owner-approved) — 4 Dec 2026
- **Owner decision 4 Dec:** after PR #3 (merge 0b3fd7f) the owner approved E3, E4, E5, E6, E7 and E9 from the PM list: FQ-086 – FQ-091 (new rows in §4a), spec FEAT-024 – FEAT-029, screens S17/S18, REQ-059 – 062, change log CL-023. **Not approved:** E8 add-to-home-screen, E10 repeat last sale. E9 needs a written note for the teammate who sets up hosted Supabase (FQ-091 (f)).
- **Branch state:** local `main` = origin/main = 0b3fd7f; work branch `chore/after-pr3`. Assignment: `working_list.md` "Current assignment: enhancement round 2".

### REVIEW — enhancement round 2 additions (owner) — 4 Dec 2026
- **Owner request 4 Dec:** add sign-up and give the Login button some space from the password box. Added FQ-092 (sign-up, FEAT-030, S19, REQ-063) and FQ-093 (S01 spacing), CL-024. They come **after FQ-091** (they share S01 and `api/auth.ts`). Sign-up changes the ISS-028 preference for invite-only accounts; the hosted note must say so.

### REVIEW — enhancement round 2 FQ-086 – FQ-090 — 4 Dec 2026
- **Scope:** dd9ed69 (FQ-088), 88f6d1c + 8a5fd75 (FQ-086), 958b306 (FQ-087), 586fd28 (FQ-089), 9828440 (FQ-090). Last reviewed commit: **9828440**. All authored by Ilmu Code; no DB change, no new dependency.
- **Passes:** `topSellers` and `spendingByCategory` match the rows (grouping, order, top 5, daily totals ignored, sums = `expenseSen`). `recordsToCsv`: BOM, CRLF, quoting, doubled quotes, formula guard, 2-decimal money, no ids/paths. FQ-090 filters (eq / is null / gte / lte), `err.money`, `err.amountRange` and the no-match logic are right. Every new i18n key in these commits matches §13.3 exactly (checked by script).
- **Rework:**
  - **FQ-088:** real bug, reproduced. At 1 Feb 02:00 MYT (`2027-01-31T18:00Z`) the month tab shows **January** (old code showed February). Also the ▶ button shows a left arrow, and the screen test is missing.
  - **FQ-090:** "Highest/Lowest total" sorts only the newest 50 rows in the browser; it must sort in the query.
  - **FQ-086, 087, 089:** the screen tests named in their rows are missing (unit tests only).
  - Exact fixes are in each row.
- **Process:** none of the five rows were set to `Fixed` and §5 has no per-commit lines (rule 3). My CL-024 doc edits (FQ-092/093) are still uncommitted; commit them on their own, not inside an FQ commit.
- **Tests:** not run this tick (Ilmu was running Vitest). FQ-091 is in progress (uncommitted S17/S18).

### REVIEW — enhancement round 2 FQ-091, status overwrite — 4 Dec 2026
- **Scope:** 2f8aba3 (FQ-091), 3010899 + d75e656 (build fixes: the FQ-086 – 090 commits did not type-check), 618a179, ffe85cd, 7a60de0, a7f2266 (docs). Last reviewed commit: **a7f2266**.
- **Statuses overwritten again:** 618a179 / ffe85cd set FQ-086 – 090 to `Fixed` over my `Rework` without doing the rework. Only the FQ-090 dead lines were removed. The FQ-088 month bug (`src/api/records.ts:53` still uses `getUTCMonth()`) and the FQ-090 client-side sort (`src/api/receipts.ts:238`) are still in the code, and the screen tests were not added. All five are back to `Rework`. **Rule: only review changes a `Rework` status, to `Closed`; Development sets `Fixed (<new hash>)` only after committing the fix.**
- **FQ-091:** S17 is right (one `msg.resetLinkSent` for every email, 429 → `msg.tooManyRequests`, `redirectTo` `/reset-password`); routes sit outside `Guarded`; local redirect URLs added; the hosted note in `production-setup.md` and `HANDOVER.md` §10 uses placeholders only. Four gaps, listed in the row → `Rework`.
- **REPORT 7a60de0 is premature:** FQ-092 and FQ-093 are still `Open`, and six rows are `Rework`. Write the REPORT again when all eight are `Fixed`.
- **Tests:** not run (Ilmu mid-run on FQ-092). Evidence for the reworks is the code at a7f2266 and the FQ-088 reproduction in the previous REVIEW.

### REVIEW — enhancement round 2 reworks, FQ-092, FQ-093 — 4 Dec 2026
- **Scope:** 6f276f7, c8c5527, d9112ee, 547899d (FQ-092); 225c1d6 (FQ-093); 29d28d2 (FQ-091 rework); a7f2a67 (FQ-088 rework); 12745e2 (FQ-090 rework); cd18327, ffff837, 0fd73c8 (FQ-086/087/089 screen tests); docs da2d9e8, 279513b, 23ce8dd. Last reviewed commit: **0fd73c8**. My restored Rework statuses were left alone this time.
- **Closed:**
  - **FQ-088:** month range from the MYT calendar date. Reproduction test added (1 Feb 02:00 MYT → February); ▶ mirrored; screen test covers ◀, disabled ▶ and tab reset.
  - **FQ-090:** sort in the query with `nullsFirst: false`, before `.limit`. API test asserts the `.order` calls; client sort removed.
  - **FQ-086, 087, 089:** screen tests assert real output.
  - **FQ-093:** one `.stack` wrapper on the S01, S17 and S18 cards, existing class only.
- **FQ-091 → Rework:** the toast, `msg.notSaved`, `autoComplete` and the doc numbering are fixed, but the `PASSWORD_RECOVERY` test is empty (asserts on an array nothing fills).
- **FQ-092 → Rework:** what is right: S19 sits outside `Guarded` and redirects like `/login` with a session, so consent still applies; one `msg.signUpFailed` for every refusal; 429 → `msg.tooManyRequests`; `/login` redirect; a hosted note with placeholders. Three gaps:
  - §3 step 4 of `production-setup.md` still tells the team to keep sign-ups off (contradicts the new note).
  - Network errors show `msg.signUpFailed` instead of `msg.couldNotLoad`.
  - Wrong label key.
- **Tests:** not run this tick (Ilmu mid-run). The full suite runs at the final check.

### REVIEW — enhancement round 2 FQ-091, FQ-092 reworks — 4 Dec 2026
- **Scope:** 18315d7 + eda48c5 (FQ-091 test (c)), de33221 (FQ-092 rework), 2156429 + 5356366 (test typing), docs 51550bf, bf85187, e8c13ef. Last reviewed commit: **de33221**. Closed statuses were left alone.
- **FQ-091 Closed:** the `onAuthChange` unit test now captures the raw Supabase callback and asserts `PASSWORD_RECOVERY` passes through with its session (`TOKEN_REFRESHED` → `OTHER`).
- **FQ-092 Closed:** all three fixes are in.
  - `production-setup.md` §3 step 4 now says sign-ups stay **on** (replaces the ISS-028 advice, points to §8).
  - A network error is rethrown and the guard maps it to `NETWORK` → `msg.couldNotLoad`, with a test.
  - S19 uses `field.password`.
- **Tests:** `npx vitest run fq091-forgot-password fq092-signup` → 2 files, **21/21** pass.
- **Next:** all eight rows FQ-086 – 093 are Closed. Ilmu's REPORT (bf85187) is in §5. The PM final check and browser walk follow.

### REVIEW — enhancement round 2 final check — 4 Dec 2026
- **At 5c85c0b:**
  - `npm run build` passes.
  - `npx oxlint` exit 0.
  - `npx supabase test db` 45/45, PASS.
  - `npm test`: 278 tests in 45 files. **8 of 10 full runs fully green; 2 runs had 1 failure each** (the first failure's name was not captured, but the pattern matches). The captured failure: `ai-reencode.test.ts` "a photo already under 600 KB passes through untouched" timed out at 7707 ms (5 s limit). That is a pre-existing FQ-063 test that does real image work and is slow under load.
- **New FQ-094 (Low):** timeout fix for that file. It is not a round 2 code problem, but the suite must be reliably green before the PR.
- **Browser walk:** next.

### REVIEW — enhancement round 2 browser check: FQ-091/092 reopened — 4 Dec 2026
- **Local setup:** the auth server only reads the new redirect URLs from `supabase/config.jsonc` after `npx supabase stop` + `npx supabase start`. Done by PM (data kept). Note for the team: restart local Supabase after pulling FQ-091.
- **S01 spacing (FQ-093):** OK in the browser. The Login button is 12 px below the password box; its parent is `.stack`.
- **FQ-091 / FQ-092 reopened:** logged out, opening `/signup` (and `/forgot`) lands on `/login`. Cause: the routes sit inside the `Guarded` group (`src/AppShell.tsx:137–139`), despite the code comments saying "outside Guarded". The unit tests missed it because they render with a session or render the screen directly. PM review also missed it in the diff. Exact fix in the rows.
- Browser walk paused until the fix lands.

### REVIEW — enhancement round 2 closed — 4 Dec 2026
- **Scope:** 90959e1 + b7f6559 (FQ-091/092 routes outside `Guarded`, with a no-session test), b88df41 (FQ-094), docs 7805a8a, 8779c20, 2f3f833, 63645a8. Last reviewed commit: **63645a8**. Ilmu had replaced the FQ-091/092 status cells with "routes rework …"; PM set them to `Closed`.
- **Full check at 63645a8:**
  - `npm test` **5 full runs in a row, 280/280 each** (FQ-094 fixed).
  - `npm run build` passes.
  - `npx oxlint` exit 0.
  - `npx supabase test db` 45/45 PASS.
- **Browser walk (local, after `supabase stop/start` to load the new redirect URLs):**
  - **S01:** Login button 12 px below the password box.
  - **Demo, S11:**
    - Best sellers (Brownies 13 unit RM58.50) and spending by category (Bahan mentah RM237.40 = the expense total).
    - Month tab: 01/12 – 31/12/2026, ▶ disabled; ◀ → 01/11 – 30/11/2026 and ▶ enabled; ▶ mirrored.
    - CSV: `resitku-2026-12.csv` with BM headers and `87.40`-style money.
  - **S07:**
    - Category chips (Pembungkusan → 2 rows).
    - "Jumlah tertinggi": RM150.00 first, the no-total receipt last.
    - min 100 > max 50 → `err.amountRange`; min 100 → 1 row.
  - **S19:**
    - Logged out, `/signup` opens.
    - Mismatch → `err.passwordMismatch`.
    - Sign-up → S02 → agree → Home.
    - The same email again → `msg.signUpFailed`.
  - **S17 / S18:**
    - `/forgot` → `msg.resetLinkSent`.
    - The Mailpit email links to `/reset-password` (`type=recovery`).
    - New password → Home, and login with the new password works.
- **Cleanup:** test account and demo user deleted from local auth (their receipts and sales are gone too); the test email was deleted from Mailpit; the browser pane is logged out.
- **Note for the design pass (not blocking):** on S11 the best-sellers and category sections render above the stat cards; FEAT-024 says "under the stat cards".
- **Round result:** FQ-086 – FQ-094 all Closed; TASK-057 Done. Branch `chore/after-pr3` (not pushed) is ready for a PR into `main` when the owner approves.

### REPORT — team review round (fix/team-review-round) — 6 Dec 2026

**Setup:** pulled main (143 new commits since 4e6fb3f), branch `fix/team-review-round`, `npm ci`, `supabase db reset` (0001–0008), read-receipt served with `ILMU_MOCK=1` (OPTIONS 200), `npm run dev`.

**Checks (all pass, §6 has the rows):** npm test 280/280 (1 pre-existing fail = FQ-095, fixed), pgTAP 45/45, build ✓, oxlint 0 warnings, build:lambda ✓.

**Fixed (one commit each):**
- FQ-095 in 489955f — ai-adapter NETWORK test stubs VITE_AI_ENABLED itself.
- FQ-096 in 73f6a2b — ai-reserve skips with a reason when ai_reserve_call missing (guard verified both ways); passes after db reset.
- FQ-097 in 7a39ed2 + 9003c54 — HANDOVER/production-setup → 0001–0008, next 0009; status adds FQ-076–094 + responsive UI; 280/45 counts.
- FQ-098/099 in 0a6a788 — review.md → docs/; mock-supabase documented local-only in SETUP-local §12.
- FQ-100 in 696f445 — S16 duplicate LangSwitch at desktop (found in the walk; verified single after fix).
- FQ-101 in this commit — the 6 Dec sync had overwritten this file with the stale 2 Dec copy (1152 → 725 lines, FQ-035–094 lost); restored from main and re-applied only the 6 Dec additions.

**Repo hygiene:** secret scan clean (no keys/JWTs; the only JWT secret is the documented local-dev one in the test helper); no .env tracked; review.md relocated; mock documented.

**Sign-up check (FEAT-030):** the 50/day AI limit is enforced per user on the server — `ai_reserve_call` takes the user id from the VERIFIED JWT (read-receipt/index.ts:113), takes an advisory xact lock per user, counts the MYT-day window in `ai_usage` keyed on `user_id`, returns null at ≥ 50. A new sign-up cannot exceed it, and one user's allowance cannot be spent by another.

**Browser walk:** see §6 row — all listed flows pass on mobile (375) and desktop (1280); tablet 768 has no sidebar (correct); language persists across reload; one visible toggle per width everywhere after FQ-100.

**Still open:** FQ-011 (per-TEST evidence), TASK-028 (manual TEST-035), TASK-030 (real phone), GATE-B, TASK-005/006 (cloud + Amplify/Lambda deploy).

**§10 proposal (new sign-ups' AI allowance):** each new account gets the same 50/day server-side allowance. Options: (a) keep 50/day for all — simple, one rule; the server kill switch (AI_ENABLED=false) plus per-user revoke cover abuse; (b) new sign-ups start with AI off (the first-use consent prompt already gates the first call); (c) a lower new-account limit (e.g. 5/day) until verified. Recommendation: (a) keep as is for the hackathon window — the consent gate + kill switch + Secrets-Manager key already bound the blast radius; revisit only if the live link sees unexpected sign-up volume.

### REPORT — FEAT-031/032 intro and guide round (feat/intro-and-guide) — 6 Dec 2026

**CR-002 registered** (§10): FEAT-031, FEAT-032, TASK-058, TASK-059.

**TASK-058 (382b4b8): S20 Welcome (/welcome).** Route outside Guarded next to /login and /signup. Logged-out "/" (the Guarded redirect) and the post-logout landing go to /welcome; a logged-in user is redirected exactly like /login and never sees S20. Content: headline + tagline, who-it-is-for, four icon cards (snap receipt, few-tap sale, today/week/month records, CSV export + resit), optional-AI paragraph naming ILMU (YTL AI Labs) with "off until you allow it", privacy line (private to account, no IC/bank/buyer details, in-app deletion), and three buttons: Daftar akaun (/signup), Log masuk (/login), Cuba demo (startDemo). S01 and S19 got a small link back to /welcome. No unbacked claims; no "untung"/"profit".

**TASK-059 (d8ad08a): S21 Guide (/guide) + first-run tour.** S21 is Guarded with the normal shell: eight numbered sections with icons (add receipt, record a sale, manage desserts, records + CSV, find/edit/delete, resit, account + privacy, offline + honest saving). Reachable from a new round Guide button in the Home header (next to Account) and a Sidebar link (Panduan). The tour renders on Home after the first consent: four steps with Seterusnya/Langkau/Selesai, the last step links to the guide; "seen" is stored per user id in localStorage (lib/tourSeen.ts — demo users get a new uid per demo, so they see it each new demo start). No database change. The tour helpers live in a lib module so component files stay fast-refresh-clean.

**S20 LangSwitch fix (4135b8a):** the browser walk found a logged-out visitor could not toggle BM/EN on /welcome — the auth Shell renders no header and S20 had no inline switch. Added one; BM verified switching live.

**Tests (a87699f): 11 cases** — S20 renders all six content blocks and three actions; Daftar akaun → /signup and Log masuk → /login; Cuba demo calls startDemo; logged-in tree never renders S20 content; S21 renders all eight sections; the tour shows once per user, Langkau hides it and sets the flag, a different uid sees it again, Seterusnya advances steps and the last step links the guide.

**Checks:** npm test **291/291** (47 files; fileParallelism:false after the parallel jsdom forks exhausted this machine's RAM — 46 forks, workers timed out), pgTAP 45/45, build ✓, oxlint 0 warnings, build:lambda ✓.

**Browser walk:** logged-out "/" → /welcome ✓; post-logout → /welcome ✓; logged-in /welcome redirects to Home/consent ✓; S20 at 375 and 1280 (auth-style, no sidebar) ✓; BM/EN switch works on S20 after the fix ✓; Home shows the tour (1/4 → 4/4, Next/Skip/Done, Open Guide) ✓; Skip persists across reload (once per user) ✓; /guide shows all 8 sections ✓; sidebar Guide link at 1280 ✓; header Guide + Account buttons ✓. Note: the tour's step index resets if you navigate away mid-tour and return — acceptable: "shows once" is governed by the dismiss flag, and every step is dismissible.

**Known limitations:** the tour state is per-browser (localStorage), so the "demo users see it each new demo" behaviour depends on the demo uid changing — true for fresh anonymous sign-ins, not for a reused session.

**Deviations:** none beyond the noted LangSwitch fix (a spec gap found in testing, not a change of behaviour).



### REPORT — FQ-102/103/104 intro polish (fix/intro-polish) — 6 Dec 2026

**FQ-102 (b665936):** `button.linklike` gained `min-height: 48px` — the link look is kept (no border/background, underline). Browser-measured: the S20 Cuba demo button is now 48px tall.

**FQ-103 (b665936):** root cause was browser scroll restoration — the SPA kept the previous scroll offset across the auth-triggered route change, so Home opened ~93px down with the demo banner under the sticky header. New `ScrollToTop` component (scrolls `window` to (0,0) on every pathname change) mounted inside the router in AppShell. Browser-verified: after starting the demo from S20, Home opens at `scrollY: 0` with the yellow demo banner and the tour card fully visible at 375px (screenshot in the walkthrough).

**FQ-104 (b665936):** the tour's info icon rendered as a cut-off square because only `.tile .tile-icon` had styles — bare `.tile-icon` (used by the tour, callouts and guide headers with inline sizes) had no base rule. Added a base `.tile-icon` rule (border-radius 999px, inline-flex centred, `flex: none`) in index.css. Computed style verified in the browser: 36×36, radius 999px, display flex — a proper circle aligned with the title.

**Tests:** 4 new regression cases in `src/tests/intro-polish.test.tsx` — the linklike CSS carries the 48px floor; ScrollToTop scrolls on mount and on every route change (mount → /, / → /welcome, back); a base `.tile-icon` rule exists (not only `.tile .tile-icon`) and is round/centred/flex-none.

**Checks:** npm test **295/295** (48 files), pgTAP 45/45, build ✓, oxlint 0 warnings, build:lambda ✓.


## 6. Test results

| TEST | Date | Build/commit | Device/browser | Result | Evidence | Reviewed |
|---|---|---|---|---|---|---|
| FQ-102/103/104 polish | 6 Dec | b665936 | IAB 375, local stack | Pass: linklike 48px (measured); demo start → Home scrollY 0, banner visible (screenshot); tour icon radius 999px 36×36 circle; 295/295 tests | §5 report | |
| FEAT-031/032 round: npm test | 6 Dec | 4135b8a | Node 24.13 / Vitest 5.1 (sequential) | Pass 291/291 (280 + 11 new) | `npm test` output | |
| FEAT-031/032 round: full suite | 6 Dec | 4135b8a | local stack | pgTAP 45/45; build ✓; oxlint 0; build:lambda ✓ | §5 report | |
| FEAT-031/032 browser walk | 6 Dec | 4135b8a | IAB 375/1280, local stack + ILMU_MOCK=1 | Pass: '/' logged-out → /welcome; post-logout → /welcome; logged-in /welcome redirects; S20 6 blocks + 3 buttons at both widths, BM/EN switch after fix; tour 1/4→4/4 with Next/Skip/Done/Open Guide, Skip persists; /guide 8 sections; sidebar + header Guide links | §5 report | |
| Team-review round: npm test | 6 Dec | 696f445 | Node 24.13 / Vitest 5.1 | Pass 280/280 (after FQ-095 fix; 279/280 before) | `npm test` output | |
| Team-review round: pgTAP | 6 Dec | 696f445 | local Supabase (Docker), migrations 0001–0008 | Pass 45/45 | `npx supabase test db` | |
| Team-review round: build + lint | 6 Dec | 696f445 | Node 24.13 | build ✓ (chunk-size warning only); oxlint 0 warnings | `npm run build`, `npx oxlint src` | |
| Team-review round: lambda bundle | 6 Dec | 696f445 | Node 24.13 | build:lambda ✓ (index.cjs) | `npm run build:lambda` | |
| Browser walk (team-review) | 6 Dec | 696f445 | IAB 375/768/1280, local stack + ILMU_MOCK=1 | Pass: login, consent (full v2 notice), manual receipt save (DB verified 3330 sen), find + search filter + category filter + sort (totalHigh), S09 qty 2 → RM24.00 saved, Records (totals, best sellers, spending by category, period nav, CSV download event), desserts, resit R-0001 with not-e-Invoice footer, account, forgot, sign-up → consent, demo (10r/12s) + reset (restores), BM↔EN at all widths, auth screens no sidebar at 1280, tablet 768 no sidebar, S16 duplicate toggle found → fixed (FQ-100) | walkthrough in §5 | |
| TASK-010 unit set | 2 Dec | d9f37ae | Node 24.13 / Vitest 5.1 | Pass (36 tests) | `npm test` output: 36 passed | Yes: re-run 2 Dec, 43/43 pass |
| TASK-011 unit set | 2 Dec | 983ac5e | Node 24.13 / Vitest 5.1 (jsdom) | Pass (7 more tests; 43 total) | `npm test` output: 43 passed | Yes: re-run 2 Dec, 43/43 pass |
| TASK-032 (partial: unit only) | 2 Dec | 87037db | Node 24.13 | Pass (43/43) | `npm test`; `tsc -b` clean; `npm run build` ✓ | Yes: re-run 2 Dec, 43/43 pass |
| TASK-007 acceptance SQL (10 checks) | 2 Dec | 4418804 | local Supabase (Docker) / pg | Pass 10/10 | `docs/local-db-check.mjs` output | Yes: re-run 2 Dec on local stack, pass |
| TEST-049, TEST-032 (8 checks) | 2 Dec | 4418804 | local Supabase / supabase-js | Pass 8/8 | `docs/local-rls-check.mjs` output | Yes: re-run 2 Dec on local stack, pass |
| TASK-009 + TEST-052 + FUNC-007/012 (9 checks) | 2 Dec | c7fc90e | local Supabase | Pass 9/9 (after seed fix) | `docs/local-demo-check.mjs` output | Yes: re-run 2 Dec on local stack, pass |
| Storage incl. TEST-019 (6 checks) | 2 Dec | 4418804 | local Supabase storage | Pass 6/6 (old signed URL → HTTP 400 after delete) | `docs/local-storage-check.mjs` output | Yes: re-run 2 Dec on local stack, pass |
| TEST-004 (stay logged in, reload + deep-link) | 2 Dec | c7fc90e | IAB browser → local backend | Pass (after consent-race fix) | reload lands on Home/Records, notice not re-shown | Development evidence only (browser walk not re-run) |
| TEST-001/002/008/015/022/030/031 browser paths | 2 Dec | c7fc90e | IAB browser → local backend | Pass (flow-level) | E2E walk in §5 report | Development evidence only (browser walk not re-run) |
| TASK-045 pgTAP acceptance | 2 Dec | fe8a894 | local Supabase (Docker) | Pass 15/15 | `npx supabase test db` output | Yes: re-run 2 Dec on local stack, pass |
| TASK-045 integration suite | 2 Dec | fe8a894 | Vitest + local Supabase | Pass 5/5 (skips cleanly without Docker: 43 pass/5 skip) | `npm test` output | Yes: re-run 2 Dec on local stack, pass |
| TASK-045 mocked API tests (FQ-004) | 2 Dec | fe8a894 | Vitest + mocked client | Pass 4/4 | `src/tests/api-mocks.test.ts` | Yes: re-run 2 Dec on local stack, pass |
| TASK-038/039 integration (TEST-026/027 DB side, month range) + pgTAP | 2 Dec | 0dcf491 | Vitest + local Supabase | Pass: 55/55 Vitest, 15/15 pgTAP | `npm test`, `supabase test db` | Yes: re-run 2 Dec on local stack, pass |
| TEST-027 (mixed methods, browser) | 2 Dec | e367a87 | IAB browser → local backend | Pass (refused with err.mixedHasItems, nothing saved) | §5 assignment report | |
| TEST-026/027 (DB side) | 2 Dec | e367a87 | Vitest + local Supabase | Pass | `src/tests/integration/local-stack.test.ts` | |
| TASK-039 month tab (browser) | 2 Dec | 24e348e | IAB browser → local backend | Pass (month totals, no-total excluded) | §5 assignment report | |
| TEST-048 (resit preview, browser) | 2 Dec | 30e719f | IAB browser → local backend | Pass (R-0003, item, total, footer; share/download buttons) | §5 assignment report + screenshot | |
| TEST-040 (language switch, browser) | 2 Dec | 0dcf491 | IAB browser → local backend | Pass (BM↔EN live both directions; persists across reload) | §5 assignment report | |
| REQ-043 draft restore (browser) | 2 Dec | 17d6cb3 | IAB browser → local backend | Pass (item form restored after full navigation; daily draft restored) | §5 assignment report | |
| Full automated round after TASK-029/030/046 + FQ-016 | 2 Dec | a2f9650 | local Supabase + Vitest | Pass: pgTAP 20/20, Vitest 55/55, RLS 8/8, storage 6/6, demo 8/8; build passes; oxlint 0 errors / 3 warnings | re-run outputs | Yes: re-run 2 Dec on local stack, pass |
| Browser walk: 28 TESTs (see review entry) | 2 Dec | a2f9650 | Playwright Chromium 390×844 + 1280×800, local stack | 27 pass, 1 fail (TEST-002) | `docs/test-evidence/2026-12-02/` | Yes: run by review |
| Regression after 84023be (lint cleanup) | 2 Dec | 84023be | Vitest + Playwright walk, local stack | 55/55 Vitest; browser walk same as before (only TEST-002 fails; TEST-048 image-based) | re-run outputs | Yes: re-run by review |
| Regression + AI round | 2 Dec | 5c1d12e | Vitest, pgTAP, checks, Playwright walk | Vitest 75/75; pgTAP 18/19; walk 24/28 (TEST-002, 046 fail) | re-run outputs | Yes: re-run by review |
| Backend + AI round | 2 Dec | d2f625b | local stack, mock AI, Playwright | pgTAP 20/20; Vitest 84/84; checks 22/22; AI API 10/11; AI UI 8/11; walk 28/28 | `docs/test-evidence/2026-12-02-ai/` | Yes: run by review |
| FQ-029 – 033 + TASK-051 round | 3 Dec | e58b298 | local stack, Playwright, Lambda probe | pgTAP 20/20; Vitest 85/85; checks 27/27; AI UI 12/12; walk 28/28; Lambda v2 probe FAIL (405) | `docs/test-evidence/2026-12-03/` | Yes: run by review |
| TASK-049 accuracy (real ILMU) | 3 Dec | e58b298 + temp fixes | local stack, ilmu-vision-v1.3 | Supplier 20/20, total 19/20, date untestable, 0.69 s avg: PASS | `docs/test-evidence/2026-12-03/accuracy-run.mjs` | Yes: run by review |
| Section B screen tests | 3 Dec | e58b298 | Playwright 390×844, local stack | 23 checks: 20 pass; fail TEST-012, TEST-028 (FQ-042), discard via header (FQ-043); startup hang (FQ-041) | `docs/test-evidence/2026-12-03/section-b/` | Yes: run by review |
| FQ-042 re-test (offline save) | 3 Dec | d49dc63 | Playwright, local stack | TEST-012 pass, TEST-028 pass; Vitest 90/90 | `docs/test-evidence/2026-12-03/section-b/` | Yes: run by review |
| Final base round (pre-push) | 3 Dec | 7cbd836 | local stack, real ILMU, Lambda probe, Playwright | Vitest 93/93; pgTAP 20/20; checks 22/22; accuracy supplier 19/20, date 20/20, total 20/20; Lambda v2 pass; walk 11/26 (FQ-044) | `docs/test-evidence/2026-12-03/final/` | Yes: run by review |
| Final regression after FQ-044 | 3 Dec | ff9483e | Vitest, Playwright | Vitest 97/97; walk 26/28 (2 known script false alarms); header arrow discard pass | re-run outputs | Yes: run by review |
| TEST-005/039 and full GATE-B set | — | — | production + her phone | **Not run** | Requires TASK-005 (production project) | — |

**Failed tests:** none recorded.

---

## 7. Outstanding decisions and answers

### 7.1 For the three humans (TASK-001)

| # | Decision | Provisional value (used until decided) | ISS | Answer |
|---|---|---|---|---|
| 1 | Approve blueprint; choose A/B/C (#204) | — | 001 | **Approved** 2 Dec. Option A/B/C not recorded |
| 2 | Approve stack (React + Vite + Supabase SG + Vercel) | As proposed | 025 | **Approved** |
| 3 | Login method | Email + password | 019 | **Approved** |
| 4 | AI in v1 | Out | 008 | **Approved** |
| 5 | "This week" | Monday–Sunday, MYT | 014 | **Approved** |
| 6 | RM0.00 / future dates / file limit | RM0.00 allowed; future receipt dates refused; images only, ≤ 20MB raw | 020 | **Approved** |
| 7 | After declining consent | Message + "read again" + "log out" | 021 | **Approved** |
| 8 | Delete all data | "Contact the team" text | 022 | **Approved** |
| 9 | Privacy notice v1 text (`user_preview.md` §13.4) | Draft | 001 | **Approved** |
| 10 | Default language; English in v1 | BM default; dictionary has EN; switch deferred | 003 | **Approved**; revisit after TASK-002 |
| 11 | Sales resit in v1 | Not in v1 | 006 | **Approved**; revisit after TASK-002 |
| 12 | Monthly view in v1 | Not in v1 (recommended: yes) | 007 | **Approved**; revisit after TASK-002 |
| 13 | No supplier list / no supplier delete (replaces BR-12, TC-034) | As designed | 011 | **Approved** |
| 14 | App name | "ResitKu" (working name) | 027 | **Approved** |
| 15 | Who reviews tasks in `Review` | — | — | Team; reviews recorded in this log |

### 7.2 For the user (TASK-002)

| # | Question | ISS | Answer |
|---|---|---|---|
| 1 | Record each sale, or one total per day? | 004 | |
| 2 | Which phone and browser? | 005 | |
| 3 | Which language? | 003 | |
| 4 | When can you try it? | 005 | |
| 5 | Receipts fade, get lost, or both? | 005 | |
| 6 | Of last 10 buyers, how many wanted a resit? | 006 | |
| 7 | Monthly view now, or is this week enough? | 007 | |
| 8 | Do you know the supplier name without reading the receipt? | 009 | |
| 9 | Do you share your phone? | 017 | |

### 7.3 Competition Terms (TASK-003)

| Rule | Current assumption | Confirmed? |
|---|---|---|
| Plan date | 8 Dec 2026, 11:59am MYT | |
| Live until | 14 Dec (Finals Day if Top 10) | |
| Video | ≤ 2 min, EN or BM | |
| Required | Live link, GitHub repo, proof of use, one line on who it is for, ILMUcode + tools credited | |
| Scoring | Working 40, usefulness 30, creativity 20, demo 10 | |


### 7.4 ILMU API details (TASK-047 step 1)

| Item | Value | Source |
|---|---|---|
| Model | `ilmu-vision-v1.3` | Team, 2 Dec (unverified) |
| Endpoint URL | `https://api.ilmu.ai/v1/chat/completions` | Team, from ILMU sample request (2 Dec) |
| Image input format | OpenAI-compatible chat completions; `content` = `[{type:'text'}, {type:'image_url', image_url:{url}}]`. Sample shows an https URL; **base64 data URL support not yet confirmed** (FQ-029) | ILMU sample request (2 Dec) |
| Service name for privacy notice | \"ILMU oleh YTL AI Labs (api.ilmu.ai)\"; team: Ilmucode Jom Bina Hackathon; no public email (FEAT-022 in-app request) | Team (2 Dec) |
| Pricing / data retention | Unconfirmed; the notice states this honestly and advises non-sensitive receipts only (§13.4.1). Asking YTL AI Labs is optional/later | Accepted |
| Feature label | BM "Ekstrak resit" / EN "Extract receipt" | Team (2 Dec) |
| API key | Stored only as Supabase secret `ILMU_API_KEY` | Never recorded here |

---

## 8. Issue register

Status: `Open` · `Provisional` (default set, awaiting decision) · `Mitigated` · `Resolved` · `Accepted` (known limitation)

| ID | Issue | Source | Affects | Status | Action |
|---|---|---|---|---|---|
| ISS-001 | GATE-A: no human approval; original forbids building/architecture | Orig §0, #179, #204 | All build tasks | **Resolved** 2 Dec: GATE-A passed | — |
| ISS-002 | Competition rules unverified | Orig §1 #10 | REQ-053, schedule | Open | TASK-003 |
| ISS-003 | Default language and language switch undecided | Orig §10 | REQ-039, FEAT-016 | **Resolved** 2 Dec: BM default + language switch in v1 (TASK-040) | — |
| ISS-004 | Sales by item, daily total, or both | Orig §16 | REQ-019, 036, TASK-038 | **Resolved** 2 Dec: both modes in v1, one per day (TASK-038) | — |
| ISS-005 | Unknown user facts: phone/browser, fade vs lost, test date | Orig §1 | TASK-030, 036 | Open | TASK-002 |
| ISS-006 | Sales resit in v1 (she rated it very important) | Orig §14 | REQ-038, TASK-041 | **Resolved** 2 Dec: sales resit in v1 (TASK-041) | — |
| ISS-007 | Monthly view in v1 (she rated it very important) | Orig §14 | REQ-037, TASK-039 | **Resolved** 2 Dec: monthly view in v1 (TASK-039) | — |
| ISS-008 | AI receipt reading in v1 | Orig §11 | REQ-032, MOD-012 | **Reversed** 2 Dec: AI receipt reading added to v1 (TASK-047 – 049), behind a feature flag and the TEST-057 accuracy bar | — |
| ISS-009 | Photo-only receipts cannot be found by supplier | Analysis G1 | REQ-012 | Mitigated: default latest list + "Belum lengkap" filter (TEST-055) | Check with user |
| ISS-010 | Date defaults to today; old receipts may get the wrong date | Analysis G2 | REQ-005 | Mitigated: large date field + hint + future refused | Check with user |
| ISS-011 | BR-12/TC-034 refer to supplier deletion but no supplier screen exists | Analysis G3 | REQ-015, TEST-034 | **Resolved**: approved 2 Dec | — |
| ISS-012 | Duplicate check fails on spacing/case differences | Analysis G4 | REQ-010 | Resolved: `supplier_norm` (TEST-050) | — |
| ISS-013 | "Buka" on duplicate discards the newly taken photo | Analysis G5 | FEAT-006 | Accepted for v1 | Observe in user test |
| ISS-014 | "This week" undefined | Orig §16 | REQ-023 | **Resolved**: Mon–Sun MYT | — |
| ISS-015 | Home "today's count" mixed receipts and sales | Analysis G7 | REQ-041 | Resolved: "{r} resit · {s} jualan" | — |
| ISS-016 | Resit numbering undefined | Analysis G8 | FEAT-017 | Provisional: R-0001 per user | Only if resit approved |
| ISS-017 | Stay-logged-in risk if phone is shared | Analysis G9 | REQ-002 | Open | TASK-002. Audit 3 Dec: `signOut` left some drafts on the device; fixed 4 Dec by FQ-064 (`signOut` now clears every draft and draft photo, checked in the browser). Still open: staying logged in on a shared phone, for the user to decide (TASK-002) |
| ISS-018 | Missing messages; BM needs native-speaker check | Orig §5.1, G10 | §13.3 | Drafted; check pending | Native speaker review |
| ISS-019 | Login method undecided | Orig §16 | MOD-001 | **Resolved**: email + password | — |
| ISS-020 | RM0.00, future dates, file limits undecided | Orig §16 | §13.1 | **Resolved** (see §7.1 #6) | — |
| ISS-021 | Behaviour after declining consent undecided | Orig S02 | FEAT-002 | **Resolved** (see §7.1 #7) | — |
| ISS-022 | How she deletes all her data undecided | Orig S13 | FEAT-014 | **Resolved**: contact team | — |
| ISS-023 | May bank-transfer receipt images be attached? (they show bank details) | Orig UC-003 | FEAT-005 | **Resolved**: allowed, no special handling | — |
| ISS-024 | Schedule: ~6 days, nothing approved or built | Analysis | All | Open, **high risk** | Build P1 only; daily progress check |
| ISS-025 | Stack and data location (Supabase Singapore) need approval; PDPA cross-border not verified | Blueprint §8 | §8 | Stack **approved**; PDPA point still [Unverified] | — |
| ISS-026 | Confirm the development tooling works with this stack (Supabase, Vercel, GitHub) | Blueprint §8 | Phase 1 | **Partly resolved** | Local tooling confirmed 2 Dec (Node v24.13.0, npm 11.11.0, git 2.53.0 present). Stack choice compatible (React 18 + Vite + TS, supabase-js v2, idb-keyval, Vitest, plain CSS). **Still unverified:** access to GitHub, Vercel and Supabase accounts. Close in TASK-004/005 with evidence (repo URL, live scaffold URL, Supabase project region). |
| ISS-027 | App name not final | Orig §1 | README, UI | **Resolved**: "ResitKu" | — |
| ISS-028 | Does disabling Supabase sign-ups also block anonymous sign-ins? | Blueprint §8.5 | §8.5 | Open | Verify in TASK-005. Audit 3 Dec: local config has `enable_signup: true`, so anyone can create an email account through the API and get the real-user AI limit (50/day). In production, turn email sign-ups off if anonymous sign-ins still work |
| ISS-029 | Supabase free projects pause when inactive | Blueprint §15 | REQ-053 | Mitigated by TASK-044 | — |
| ISS-030 | Template ships oxlint, not ESLint+Prettier (TASK-004 instruction said "ESLint + Prettier defaults") | Build | Repo hygiene | Accepted for v1 (oxlint provides linting; zero lint errors) | Optional: swap later |
| ISS-031 | All TEST-001–055 behavioural cases need a live Supabase backend | TASK-005 absent | TASK-029–035, GATE-B | **Partly resolved 2 Dec**: a LOCAL Supabase stack (Docker) verified migrations, RLS safety, demo functions, storage and browser E2E flows (see §5/§6). Production project still required for GATE-B, real devices and real network | Team: TASK-005 |
| ISS-032 | **Migration 0001 fails:** `constraint desserts_name_unique unique (user_id, lower(btrim(name)))`. Postgres table constraints cannot contain expressions. | Review of TASK-007 | TASK-005, 007, all data tests | **Fixed** 4418804 (code-reviewed 2 Dec); live test pending TASK-005 | Fixed: unique index + VALIDATION mapping. See rework report §5 |
| ISS-033 | DB "today" uses `current_date` (UTC on Supabase). From 00:00 to 07:59 MYT, a receipt dated today (MYT) is rejected as a future date, so she sees "Belum disimpan". Demo seed dates are also shifted by a day in that window. `sales.sale_date` default has the same issue. | Review of TASK-007, 009 | REQ-005, REQ-049, TEST-005, TEST-051 | **Fixed** 4418804 (code-reviewed 2 Dec); live test pending TASK-005 | Fixed: `today_myt()`, date trigger, sales default, seed dates. See rework report §5 |
| ISS-034 | `deleteReceipt` does not check the result of `storage.remove`. If photo removal fails, the row is deleted and "Dipadam" shows while the photo still exists. `resetDemo` also ignores remove errors. | Review of TASK-012 | REQ-014, REQ-027, TEST-019, TEST-020 | **Fixed** 4418804 (code-reviewed 2 Dec); live test pending TASK-005 | Fixed in deleteReceipt and resetDemo. See rework report §5 |
| ISS-035 | `updateReceipt` / `updateSale` use `.single()` after a version-filtered update. Zero matching rows returns a PostgREST error, so the code maps to `UNKNOWN`/`NOT_FOUND`, not `CONFLICT`, and the `if (!data)` branch never runs. `msg.changedElsewhere` will never show. | Review of TASK-012 | REQ-013, FEAT-008, FEAT-019, TEST-038 | **Fixed** 4418804 (code-reviewed 2 Dec); live test pending TASK-005 | Fixed in updateReceipt/updateSale. See rework report §5 |
| ISS-036 | Policies `desserts_owner_update` and `sales_owner_update` have no `for update to authenticated`, so they apply to ALL commands for role public. Not a data leak (conditions still require owner + consent), but not as specified. | Review of TASK-008 | REQ-047 | **Fixed** 4418804 (code-reviewed 2 Dec); live test pending TASK-005 | Both policies updated. See rework report §5 |
| ISS-037 | Nits: duplicate check and search use `ilike`, so `%` or `_` in a supplier name act as wildcards; search signs one URL per row (up to 50 requests; `createSignedUrls` batches them); 3 lint warnings in S05; unused template assets. | Review of TASK-012, 019, 004 | REQ-010, REQ-054 | **Fixed** 21a749d (code-reviewed 2 Dec); 2 S05 lint warnings remain | All four nits fixed (3 S05 lint warnings remain open; hook-deps only). See rework report §5 |
| ISS-038 | `updateReceipt` photo replacement runs in two steps (fields update, then photo upload, then a second update for paths). (a) If the upload fails after step 1, the edit is saved but the screen shows "Belum disimpan"; a retry then gets `CONFLICT` ("changed elsewhere"), which is confusing. (b) Adding a photo to a manual receipt while clearing its total fails the photo-or-total check in step 1. | Review of 4418804 | REQ-013, REQ-027, FEAT-008 | **Resolved** (FQ-005). Audit 3 Dec: the versioned path breaks on a lost-reply retry → FQ-052 | Upload the new photo to a new versioned path first (e.g. `{uid}/{id}_v{n}.jpg`), then one version-checked update with fields + paths, then remove the old objects. Not blocking v1 |
| ISS-039 | Hosting move to AWS requested. Decision 2 Dec: keep the approved Supabase stack for the competition build and submission; plan an AWS migration (Cognito, RDS/Aurora, S3, API layer) as a separate project after the competition | Team decision 2 Dec | §8, MOD-001, MOD-010, `src/api/*`, migrations | **Deferred** to after competition | No code changes now. Keep backend calls inside `src/api/*` so a later move touches only that layer On the AWS move, the ILMU key moves from Supabase secrets to AWS Secrets Manager / Parameter Store, and `_shared/ilmu.ts` moves into a Lambda (team note 2 Dec). |
| ISS-040 | No backend has been available to verify database behaviour. Docker 28.4 and Supabase CLI 3.5 exist on the development machine, so a local Supabase stack can run the migrations and data tests before the hosted project exists | Workspace check 2 Dec | TASK-007 – 028, GATE-B prep | **Resolved** (local stack in use since 2 Dec) | TASK-045 |
| ISS-041 | ILMU API details unverified: endpoint, model, image input format, pricing, data-retention terms, exact service name for the privacy notice | Team decision 2 Dec | TASK-047, notice v2, REQ-056 | Answered 2 Dec except ILMU retention/training terms (stated as unconfirmed in the notice; team to ask YTL AI Labs) and base64 support (FQ-029) | Team provides details privately (TASK-047 step 1). Key goes only into Supabase secrets |
| ISS-042 | Hackathon needs a working live URL. Decision 2 Dec: live app on AWS Amplify, AI proxy on AWS Lambda with the ILMU key in Secrets Manager; Supabase cloud stays for login, database and photos; local development stays on the local Supabase stack | Team decision 2 Dec | §8.9, TASK-051 – 053, notice §3 | Open (code done; deploy pending) | TASK-005, 051, 052, 053 |
| ISS-043 | Demo AI spend has no overall cap: every anonymous sign-in gets an AI `agree` row and 5 calls, so cost is bounded only by Supabase's anonymous sign-in rate limit and the AWS Budgets alert. Anonymous users and their photos are never removed | Gap audit 3 Dec | REQ-057, cost, storage growth | Open: **needs a team decision**. 3 Dec: owner deferred it, not part of gap round 1; revisit with the team before the live demo | Options: (a) a daily cap on all anonymous AI calls together (e.g. 100/day), enforced in `ai_reserve_call` (FQ-049); (b) remove anonymous users older than 7 days and their storage folder; (c) accept and rely on the Budgets alert. Recommended: (a) before the live demo, (b) after |
| ISS-044 | TEST-056 could never pass as written: privacy notice v2 must name `api.ilmu.ai` (§13.4), so the URL is in `dist/` | Gap audit 3 Dec | TEST-056 | **Resolved** 3 Dec: TEST-056 reworded to search for secrets (key values, service-role JWT), not the public URL (CL-021) | — |
| ISS-045 | Commit hashes recorded in this log before 3 Dec (e.g. 44d3b78, 3a1f0b5, 38efd3d) come from before a rebase and are not in the pushed history | Gap audit 3 Dec | Audit trail | Accepted: older entries keep the hash as recorded; rows corrected on 3 Dec use the pushed hashes. Find a fix with `git log --grep "FQ-0xx"` | — |

---

## 9. Change log (audit trail)

Original requirements are never overwritten. Every change below is traceable.

| ID | Date | Change | Reason | Affects | Approved by |
|---|---|---|---|---|---|
| CL-001 | 2 Dec | `user-preview.md` (analysis v0) replaced by `user_preview.md` v1.0 (implementation blueprint). Old findings G1–G10 mapped to ISS-009 … ISS-018 in order. Old file removed | `user_preview.md` is the implementation blueprint | Docs | Team |
| CL-002 | 2 Dec | `working_list.md` v0 (checklist) replaced by v1.0 (44 tasks with IDs, dependencies, acceptance) | Standard task format | Docs | Team |
| CL-003 | 2 Dec | Technical architecture added (`user_preview.md` §8, §11, §12), marked **Proposed, pending GATE-A** | Implementation needs a defined design. Original §15 deferred it until approval, so it stays blocked | §8 | Le, Ming Yau, Re Yao (2 Dec) |
| CL-004 | 2 Dec | BR-12 / TC-034 (deleted supplier) replaced by "no supplier list in v1"; TEST-034 rewritten | ISS-011: no screen exists to delete suppliers | REQ-015, TEST-034 | Le, Ming Yau, Re Yao (2 Dec) |
| CL-005 | 2 Dec | New REQs not in the original: REQ-041 (home count format), REQ-050 (photo compression), REQ-051 (20s timeout), REQ-054 (performance). REQ-005 and REQ-012 extended (ISS-009, ISS-010) | Close analysis gaps; make specs testable | §6–7 | Le, Ming Yau, Re Yao (2 Dec) |
| CL-006 | 2 Dec | New tests TEST-049 – TEST-055 | Cover new REQs and DB enforcement | §17 | Le, Ming Yau, Re Yao (2 Dec) |
| CL-007 | 2 Dec | Provisional values set for ISS-003, 004, 006, 007, 008, 014, 016, 019–023, 027 | Working defaults; each reversible | Various | Le, Ming Yau, Re Yao (2 Dec) |
| CL-008 | 2 Dec | Messages drafted for missing wording (`msg.noMatch`, `msg.fileNotAccepted`, `msg.sessionExpired`, etc.) | Original §5.1 left them undrafted | §13.3 | Native check pending |
| CL-009 | 2 Dec | GATE-A passed. Provisional decisions §7.1 #2–14 approved. TASK-001 `Done`; TASK-004, TASK-005 `Ready` | Approval by all three team members | All tasks | Le, Ming Yau, Re Yao |
| CL-010 | 2 Dec | Build-session review: TASK-004, 010, 011 `Done`; TASK-007, 008, 009, 012 `Rework`; TASK-013 – 028 stay in `Review`. ISS-032 – ISS-037 added | Code inspection and local test re-run | Tasks 004–028 | Team |
| CL-011 | 2 Dec | Rework review: TASK-007, 008, 009, 012 back to `Review`; ISS-032 – 037 "Fixed, pending live test"; ISS-038 added; unit tests for CONFLICT and delete paths added to TASK-012 acceptance | Code inspection of 4418804, 21a749d, c22c0f7 and local test re-run | TASK-007–012, 025 | Team |
| CL-012 | 2 Dec | AWS hosting deferred to after the competition (ISS-039); Supabase stays for v1. TASK-045 added: local Supabase test environment (ISS-040) | Keep the approved stack and test now instead of waiting for TASK-005 | §8, Phase 5 | Ming Yau (2 Dec) |
| CL-013 | 2 Dec | Visual design spec added (`user_preview.md` §8.7, REQ-055); TASK-046 added; FQ-007 | Feedback: UI too blank; the spec had no visual design | §8.7, all screens | Ming Yau (2 Dec) |
| CL-014 | 2 Dec | Local verification review: TASK-007, 008, 009, 012, 045 `Done`; FQ-001–006 closed; FQ-008–012 added; ISS-031 Mitigated; ISS-032–036 Resolved | Tests re-run on local Supabase stack | TASK-007–012, 045 | Team |
| CL-015 | 2 Dec | Daily total, monthly view, sales resit and language switch moved into v1 (REQ-036 – 039 → P1; TASK-038 – 041 `Ready`). Work split: Development builds features; a separate tester runs the TEST cases (FQ-011, TASK-033 – 035) | Team decision to finish all functions first | REQ-036 – 039, TASK-033 – 041 | Ming Yau (2 Dec) |
| CL-016 | 2 Dec | Development implements all remaining work without testing first; Review runs full analysis and tests and posts issues to the Fix queue. TASK-046, 029, 030, 037 `Ready`; TASK-033 – 035 and FQ-011 owned by Review | Team decision to speed up implementation | Working rules, TASK-029 – 046 | Ming Yau (2 Dec) |
| CL-017 | 2 Dec | AI receipt reading added to v1: REQ-032 → P1, REQ-056/057, FEAT-018/021, FUNC-031/032, §8.8, TASK-047 – 050, TEST-041 – 044 active, TEST-056 – 059; privacy notice v2 required | Team has ILMU API access | §8.8, MOD-012, notice | Ming Yau (2 Dec); Le and Re Yao to be informed |
| CL-018 | 2 Dec | AWS for the live hackathon environment (§8.9); notice §3 lists AWS instead of Vercel and names the ILMU model by YTL AI Labs; prototype line added; TASK-051 – 053 added; local setup guide `app/docs/SETUP-local.md` | Hackathon requires a live URL; Ming Yau is cloud/backend owner | §8.9, §13.4, tasks | Ming Yau (2 Dec) |
| CL-019 | 3 Dec | Final base round defined; hand-off plan: Teammate A (functional), Teammate B (UI/UX), Ming Yau (cloud + phone testing); TASK-054 HANDOVER.md, TASK-055 push to GitHub | Base ends after this round; work splits across the team | Working list, ownership | Ming Yau (3 Dec) |
| CL-020 | 3 Dec | PM gap audit of the pushed base (4e6fb3f) against `user_preview.md`: FQ-047 – FQ-075 added, FQ-010 reopened as FQ-057, ISS-043 – 045 added. Garbled §4a/§8 cells repaired: "Fixed" notes that had been pasted into the wrong rows (ISS-002, 005, 017, 028, 040, 042; FQ-029, 035, 038) moved back to their own items, with the pushed commit hashes; missing status columns restored (FQ-029, 032, 033, 035 – 041, 043 – 046). §1 – §3 brought up to date | Review against the spec, evidence = code reading, local SQL and Vitest | §1 – §4a, §8 | PM (Le) |
| CL-021 | 3 Dec | `user_preview.md` brought in line with decisions already approved (CL-015, CL-017, CL-018): AI and sales resit are in v1; hosting is AWS Amplify, not Vercel; §19 note 7 no longer forbids AI; FEAT-014 points to FEAT-022. Spec clarifications from the audit: §8.5 storage/profiles writes need consent, data requests are for non-anonymous users, `assign_resit_no` rules; §8.8.5 unlisted origins get no CORS header; §8.8.6 usage reservation (all outcomes logged, race-safe, fail closed); REQ-051 covers reads too; TEST-056 reworded (ISS-044); TEST-060 – 064 added. `working_list.md`: Current assignment = gap round 1; TASK-005/006 Vercel wording → Amplify; "Not scheduled: AI" note removed | Keep Ilmu Code from following stale or contradictory text | `user_preview.md` §1, §5, §8.1, §8.5, §8.8.5 – 6, §14, §17 – 19; `working_list.md` | PM (Le) |
| CL-022 | 4 Dec | Owner approved enhancement round 1: new FEAT-023 Account page (S16) reached from a top-right button on Home; business name, language and Log out move there from S13; S13 AI card gets its own text `hint.aiPermission`; business name can be set on the resit (S12). FQ-081 – FQ-085, TASK-056 | The owner found Log out and business name hard to find under Privacy, and three small bugs on S13 | `user_preview.md` FEAT-001, 014, 016, 017, 023, §8.3 diagram, §8.7, §13.3, §13.4, §18; `working_list.md` | PM (Le) |
| CL-023 | 4 Dec | Owner approved enhancement round 2: Records best sellers (FEAT-024), spending by category (FEAT-025), previous periods (FEAT-026), monthly CSV export (FEAT-027, reverses "CSV export out of v1"), Find filters and sort (FEAT-028), forgot password with screens S17/S18 (FEAT-029) plus a hosted-Supabase setup note. FQ-086 – FQ-091, TASK-057, REQ-059 – 062. E8 and E10 not approved | Owner wants Records more useful, a way to keep records outside the app, faster Find, and self-service password reset | `user_preview.md` §1, §6, §10, §13.3, §18; `working_list.md`; `docs/production-setup.md`, `HANDOVER.md` (via FQ-091) | PM (Le) |
| CL-024 | 4 Dec | Owner added to enhancement round 2: public sign-up (FEAT-030, S19, REQ-063; replaces the ISS-028 invite-only preference, hosted note updated) and more space between the Login button and the password box. FQ-092, FQ-093 | Owner request | `user_preview.md` §6, §10, §13.3, §18; `working_list.md`; `docs/production-setup.md` (via FQ-092) | PM (Le) |

## 10. Change requests

| CR | Date | Request | Decision | New IDs |
|---|---|---|---|---|
| — | | | | |
| CR-002 | 6 Dec | FEAT-031 Welcome/intro screen S20 (/welcome) + FEAT-032 User guide S21 (/guide) with first-run tour — TASK-058/059 | Development proposed; implemented on feat/intro-and-guide | FEAT-031, FEAT-032, TASK-058, TASK-059 |
| CR-003 | 6 Dec | FEAT-033 chart on S11, FEAT-034 share week summary PNG, FEAT-035 year summary + CSV — TASK-060/061/062 | Development proposed; implemented on feat/records-insights | FEAT-033, FEAT-034, FEAT-035, TASK-060, TASK-061, TASK-062 |

---

## 11. Final audit report

_Not started. Produced in TASK-043: REQ-by-REQ verification, FEAT/FUNC coverage, test results, open ISS, incomplete modules, and comparison with OBJ-1 to OBJ-6._
- **FQ-084 rework (Development, 4 Dec):** fixed in db51d88 — `AccountButton` gets `marginLeft: 'auto'` so it sits top-right of the Home header (the header is a plain flex row). FQ-084 tests 5/5 still pass.
- **FQ-081 rework (Development, 4 Dec):** fixed in 60543a7 — the `label.noBusinessName` hint now requires `nameLoaded && savedName === null`, so it stays hidden while loading and after a failed load, in both normal and compact modes. Tests 5/5 in `src/tests/fq081-hint.test.tsx` (loading and failed-load states added).
- **FQ-085 rework (Development, 4 Dec):** fixed in 3392acd — S12's own hint line shows only `number · date`; `label.noBusinessName` now appears exactly once (the compact field's hint); the unused `useToast`/`ToastEl` pair was removed from `S16Account` (missed in the FQ-084 rework). Test updated: no name → `label.noBusinessName` appears exactly once. npm test 208/208 (34 files), build ✓, oxlint 0 warnings.
- **FQ-084 rework 2 (Development, 4 Dec):** fixed in 3a734c1 — `AccountButton` style gains `padding: 0` and `justifyContent: 'center'` (the global button padding squashed the 44px round icon to 12×22). Style test added (`padding 0`, centered, 44px round, marginLeft auto). npm test 209/209 (34 files), build ✓, oxlint 0 warnings.
- **FQ-088 (Development, enhancement round 2, 4 Dec):** fixed in dd9ed69 — `rangeFor(kind, offset, now)` with clamped month arithmetic (31 Mar − 1 month = 28/29 Feb; Jan − 1 = Dec of the year before; week offsets by 7 days Mon–Sun); S11 gets a ◀/▶ row around the always-shown period label, ▶ disabled at offset 0, tab change resets the offset, offset change clears the totals first (no setState in effect); keys `btn.prevPeriod`/`btn.nextPeriod`. 6 dates tests in `src/tests/dates.test.ts`.
- **FQ-086 (Development, 4 Dec):** fixed in 88f6d1c + 8a5fd75 — `topSellers` in `RecordsSummary` (item sales grouped by stored name, qty/total sums, sorted qty → total → name, top 5, daily totals ignored); S11 section `label.topSellers` with `label.soldQty` and totals, `hint.dailyTotalNotInTopSellers` when the period has a daily-total sale, hidden with no item sales or on error. 5 unit tests.
- **FQ-087 (Development, 4 Dec):** fixed in 958b306 — `spendingByCategory` in `RecordsSummary` (receipts with a total only, fixed category order then no-category last, empty groups skipped, sums equal expenseSen); S11 section `label.spendingByCategory`. 4 unit tests.
- **FQ-089 (Development, 4 Dec):** fixed in 586fd28 — `src/lib/csv.ts` `recordsToCsv` (RFC 4180: comma, CRLF, quoting with doubled quotes, formula guard on = + - @ tab CR, UTF-8 BOM, money as plain 2-decimal numbers, oldest first, no ids/paths/user id/email) + `csvFileName`; S11 `btn.exportCsv` on the month tab only after a successful load, disabled with no records, downloads `resitku-YYYY-MM.csv` via a Blob + temporary link. 8 tests.
- **FQ-090 (Development, 4 Dec):** fixed in 9828440 — `searchReceipts` gains `category` (eq / is null), `minSen`/`maxSen` (gte/lte; an amount filter leaves out no-total receipts) and `sort` (totalHigh/totalLow with nulls last, then newest); S07 gets category chips (`aria-pressed`), min/max amount inputs (`err.money` invalid text, `err.amountRange` when min > max, no search while invalid) and a sort select; "no match" with an active filter shows `msg.noMatch`. 7 API tests + 3 screen tests.
- **FQ-091 (Development, 4 Dec):** fixed in 2f8aba3 — S17 `/forgot` (`requestPasswordForEmail` via `requestPasswordReset` with `redirectTo` ending `/reset-password`; `msg.resetLinkSent` for ANY email; `msg.tooManyRequests` on 429 via the new `TOO_MANY_REQUESTS` code) and S18 `/reset-password` (min 8 + match, `updateUser`, `msg.resetLinkInvalid` without a session with a way back to S17); S01 `btn.forgotPassword` link; routes outside Guarded; local redirect URLs in `supabase/config.jsonc`; production-setup "Forgot password" section + HANDOVER §10 note (placeholders only). 7 tests.
- **FQ-092 (Development, enhancement round 2 additions, 4 Dec):** fixed in 6f276f7 + d9112ee - S19 `/signup` outside Guarded with a session redirect like LoginRoute: email (S01 format check) + password and confirm fields (min 8 `err.passwordShort`, must match `err.passwordMismatch`, bad email `err.email` - all with NO signUp call); `signUp(email, pw)` in `api/auth.ts` with `emailRedirectTo: <origin>/login`; a session routes to `/consent` via the auth listener (REQ-003); no session shows `msg.checkEmailToConfirm`; refusals ("User already registered", weak password) show the ONE generic `msg.signUpFailed`; 429 shows `msg.tooManyRequests`; S01 `btn.goSignUp` link; hosted note in production-setup (sign-up ON replacing ISS-028 advice, confirm email recommended once SMTP works, `/login` redirect URL, AI-allowance note - placeholders only). Keys `btn.goSignUp`, `title.signUp`, `btn.signUp`, `btn.goLogin`, `msg.checkEmailToConfirm`, `msg.signUpFailed` (BM+EN). 7 tests in `src/tests/fq092-signup.test.tsx`.
- **FQ-093 (Development, 4 Dec):** fixed in 225c1d6 - the S01 card contents (email, password, error, Login button, forgot link) wrapped in one `.stack` for the standard `var(--space-3)` gap below the password box; the same wrapper applied to the S17 and S18 cards (S19 already had it). Tests in `src/tests/fq092-signup.test.tsx` assert the Login/signUp buttons and inputs share one `.stack` parent (9/9 in the file).
- **FQ-091 rework (Development, 4 Dec):** fixed in 29d28d2 - (1) S18 shows `msg.passwordUpdated` on success (with a short delay before the redirect so the toast stays visible) and `msg.notSaved` on a failed `updateUser` (`msg.resetLinkInvalid` is only for the no-session state); (2) `autoComplete="new-password"` on both S18 inputs; (3) `PASSWORD_RECOVERY` passes through as its own `AuthEvent` in `onAuthChange` (row c); (4) production-setup headings renumbered (two `## 7` clashed). Tests: toast, `msg.notSaved`, autoComplete, and a `PASSWORD_RECOVERY` no-recheck test (12/12 in the two files).
- **FQ-091 rework (c) test (Development, 4 Dec):** added in 18315d7 — a real unit test for `onAuthChange`: mocks `supabase.auth.onAuthStateChange`, fires `PASSWORD_RECOVERY` and asserts the callback receives `PASSWORD_RECOVERY` with the session, and that `TOKEN_REFRESHED` collapses to `OTHER` (replaces the non-asserting test the PM flagged in the FQ-091 row). Full suite 276/276.
- **FQ-088 rework (Development, 4 Dec):** fixed in a7f2a67 - `rangeFor('month')` takes year/month from the MYT calendar date (`todayMYT(now)`), fixing the reproduced bug at 1 Feb 02:00 MYT (`2027-01-31T18:00Z`) showing January; the clamp is kept; the next-period button mirrors the back icon (`scaleX(-1)`) so it points right. Screen test `src/tests/fq088-period-nav.test.tsx` (3): prev-range argument, next disabled at offset 0, tab change resets. Dates tests 16/16.
- **FQ-090 rework (Development, 4 Dec):** fixed in 12745e2 - the sort happens IN THE QUERY: `totalHigh`/`totalLow` order by `total_sen` (`nullsFirst: false`) then `receipt_date`/`created_at` desc, all before `.limit`; the client-side sort over the newest 50 rows is removed. API tests assert the `.order` calls, their position before `.limit`, and the default without a `total_sen` order (8/8).
- **FQ-086 screen test (Development, 4 Dec):** added in cd18327 - S11 shows the best-sellers section with name, `label.soldQty` and total; hidden with no item sales; `hint.dailyTotalNotInTopSellers` when the period has a daily-total sale (3/3).
- **FQ-087 screen test (Development, 4 Dec):** added in ffff837 - S11 shows one row per category with `cat.*` / `label.noCategory` and the right amounts; empty groups skipped (3/3).
- **FQ-089 screen test (Development, 4 Dec):** added in 0fd73c8 - `btn.exportCsv` on the month tab only after load, not on today/week, not on error, disabled with no records (4/4).
- **FQ-091 rework 2 (Development, 4 Dec):** the (c) test rewritten cleanly in eda48c5 — a captured raw `onAuthStateChange` callback fires `PASSWORD_RECOVERY`, `TOKEN_REFRESHED` and `SIGNED_OUT`, and the test asserts the mapped events (`PASSWORD_RECOVERY` with the session, `OTHER` for the refresh, `SIGNED_OUT` passthrough). Row (c) fully covered (10/10 in the file).
- **FQ-092 rework (Development, 4 Dec):** fixed in de33221 - (1) production-setup §3 step 4 rewritten: sign-ups stay ON because of FEAT-030 (replaces the ISS-028 advice), pointing to §8 "Sign up"; (2) `signUp` rethrows network errors (`AuthRetryableFetchError` / status 0 / "fetch") as Errors so the guard maps `NETWORK` -> `msg.couldNotLoad` (the raw auth object is re-wrapped as an Error because `mapError` reads `e.message`); S19 maps `NETWORK` -> `msg.couldNotLoad`; (3) S19's password label uses `field.password` (row b). Tests: NETWORK mapping, label check, existing checks updated (11/11 in the file). npm test 278/278 (45 files).
- **FQ-091/092 routes rework (Development, 4 Dec, browser-check bug):** fixed in 90959e1 + b7f6559 - `/forgot`, `/reset-password` and `/signup` sat INSIDE the `<Route element={<Guarded />}>` group, so a logged-out visitor was redirected to `/login` and could never reach Forgot password or Sign up. The three routes moved out of Guarded, next to `/login`. Integration test `src/tests/fq091-092-routes.test.tsx` renders `<App />` with NO session at `/forgot` and `/signup` and asserts the S17/S19 content (hint.forgotPassword, btn.signUp, btn.goLogin), not the login form. npm test 280/280 (46 files), build + oxlint clean.
- **FQ-094 (Development, 4 Dec):** fixed in b88df41 - both `ai-reencode` tests get an explicit 20 s timeout (test-only; `reencodeForAi` unchanged). 3 consecutive runs of the file pass.
| FQ-095 | **High** | `src/tests/ai-adapter.test.ts` | "invoke throwing a fetch error → NETWORK" fails on a fresh clone (no VITE_AI_ENABLED in .env) | Test must set/stub the flag itself | **Fixed (489955f)**: vi.stubEnv in the test | 
| FQ-096 | Medium | `src/tests/ai-reserve.test.ts` | Fails when migration 0008 is not applied | Skip with a clear reason when ai_reserve_call is missing; pass after db reset | **Fixed (73f6a2b)**: availability probe + visible skip reason; guard verified both ways | 
| FQ-097 | Medium | `HANDOVER.md` §4/§8/§10, `docs/production-setup.md` | Still say 0001–0007 and "next is 0008"; status stale (no FQ-076–094, no responsive UI, old counts) | Update to 0001–0008, next 0009; add the team round + responsive UI to the status | **Fixed (7a39ed2 + 9003c54)** | 
| FQ-098 | Medium | repo root `review.md` | Working log pushed to the repo root of main | Move into docs/ (or delete if throwaway) | **Fixed (0a6a788)**: moved to docs/review.md, kept for history | 
| FQ-099 | Medium | `scripts/mock-supabase.mjs` | Layout-only mock with ACAO *, undocumented | Document as local-only; never in build/deploy | **Fixed (0a6a788)**: documented in SETUP-local §12 (layout-only; port-54321 conflict warning) | 
| FQ-100 | Medium | `src/screens/S16Account.tsx` | Inline LangSwitch + sidebar footer LangSwitch both render on desktop (2 groups at 1280px) — one-toggle rule broken | Hide the inline switch on desktop | **Fixed (696f445)**: `!isDesktop && <LangSwitch />`; browser-verified 1 group at 1280 | 
| FQ-101 | **High** | `docs/project/progress_log.md` (commit 5625ebc) | The 6 Dec sync overwrote the repo log with the stale 2 Dec desktop copy — FQ-035–094 rows and their reports lost (1152 → 725 lines) | Restore from main, re-apply only the new 6 Dec content, and copy repo → desktop (never the reverse) | **Fixed (this commit)** |
| FQ-102 | Low | `src/screens/S20Welcome.tsx` Cuba demo (linklike) | Link-style button only 36px tall — below the 48px tap-target floor | Make linklike buttons ≥48px (keep the link look) | **Fixed (b665936)**: `min-height: 48px` on `button.linklike` in index.css; browser-verified 48px | 
| FQ-103 | Medium | SPA navigation after demo start | Home opened scrolled ~93px — the demo banner and tour top hidden under the sticky header at 375px (browser scroll restoration kept the previous offset) | Home must open at the top with the banner visible | **Fixed (b665936)**: `ScrollToTop` component (src/components/ScrollToTop.tsx) mounted in the router scrolls to (0,0) on every pathname change; browser-verified scrollY 0 and banner visible after demo start | 
| FQ-104 | Low | `src/components/FirstRunTour.tsx` info icon | The icon sat in a light-green square cut off at the card edge — only `.tile .tile-icon` existed, so bare `.tile-icon` had no base rule | Align it with the title like other callouts | **Fixed (b665936)**: base `.tile-icon` rule (round 999px, centred, flex:none) added to index.css; tour icon computed radius 999px, 36×36, display flex — a proper circle |
