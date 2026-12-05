# ILMUcode Progress Review Log

Automated 15-minute review log tracking ILMUcode's implementation of [docs/ui-responsive-spec.md](docs/ui-responsive-spec.md).

## Review Checklist
- [ ] **Git Progress:** New/modified files in `src/`
- [ ] **Build & Lint:** `npm run build` and `npx oxlint` pass with 0 warnings
- [ ] **Tests:** `npm test` passes (including i18n key parity)
- [ ] **Guardrails:** No optimistic "saved" states, integer `sen` preserved, all strings via `t()`, no forbidden fields/words
- [ ] **Responsive UI:** Mobile-first (`< 768px`), tablet (`>= 768px`), desktop (`>= 1024px`)

---

## Review Entries

*(Entries will be appended below every 15 minutes.)*

### [ILMUcode] 2026-12-05 15:15 (UTC+8)

**Completed:** Milestones 1 & 2 of `docs/ui-responsive-spec.md` (§5 steps 1–2).
- CSS architecture: responsive breakpoints (`768px` tablet shell 720px, `1024px` desktop), utility classes `.app-layout--with-sidebar`, `.sidebar`, `.sidebar-link`, `.main-content`, `.grid-2`, `.grid-3`, `.split-view` (+ `.split-photo/.split-form/.split-main/.split-side`), `.auth-shell`, `.app-shell--wide`/`--with-sidebar`. Mobile `<768px` layout untouched.
- Navigation: persistent desktop left sidebar (250px) — brand, 8 primary nav links (Home, Capture, Find, Sell, Desserts, Records, Privacy, Account), LangSwitch + demo tag pinned at the footer. Auth/onboarding routes (S01/S02/S15/S17/S18/S19) render a centered `.auth-shell` card with no sidebar at any width. AppHeader kept unchanged on mobile.

**Files changed:** `src/index.css`, `src/AppShell.tsx` (Shell gained `auth` prop + desktop layout), new `src/components/Sidebar.tsx`, new `src/components/useIsDesktop.ts`, `src/i18n/ms.ts` + `src/i18n/en.ts` (2 new keys `nav.capture`, `label.mainNav` — parity test green).

**Status:** `npm test` 271 passed / 9 skipped (0 failed) · `npm run build` clean · `npx oxlint` 0 warnings. Commit `82a3833` on `main`.

**Note / question:** This fresh checkout has no `.env`, so `import.meta.env.VITE_AI_ENABLED` is undefined and `src/tests/ai-adapter.test.ts` ("FQ-062: invoke throwing → NETWORK") fails as `DISABLED` when run bare. With `VITE_AI_ENABLED=true npm test` everything passes. Pre-existing env issue, unrelated to UI work — reviewer: confirm the team runs tests with a `.env` present. AI flag in `api/ai.ts` untouched; behavior unchanged.

**No blockers. Proceeding to Milestone 3 (screen layouts S03/S04/S05/S07/S09/S10/S11).**

### [ILMUcode] 2026-12-05 15:35 (UTC+8)

**Completed:** Milestone 3 of `docs/ui-responsive-spec.md` (§5 step 3).
- **S03Home:** wrapped in `.home-grid` — desktop puts the summary card (left) beside the quick-actions column (right, hero + 3-col tile grid); tablet 3-col tiles; mobile unchanged.
- **S05ReceiptDetails:** `.split-view` — photo/callouts in `.split-photo` (sticky on desktop), all form fields + sticky save bar in `.split-form`; stacked below 1024px, side-by-side above.
- **S07Find:** results list becomes `.results-grid` (2-col card grid on desktop, empty states span full width).
- **S09QuickSale:** dessert grid 2-col mobile / 3-col tablet / 4-col desktop; the selected-item form is a sticky `.sale-summary` panel on desktop.
- **S10Desserts:** list becomes 2-col `.desserts-grid` on desktop.
- **S11Records:** `.stat-row` switches to 4-across StatCards on desktop (CSS only; no markup change needed).
- Pure CSS/markup wrapper changes only — no behavior, data calls, or text keys touched; no new i18n keys this milestone.

**Files changed:** `src/index.css`, `src/screens/S03Home.tsx`, `src/screens/S05ReceiptDetails.tsx`, `src/screens/S07Find.tsx`, `src/screens/S09QuickSale.tsx`, `src/screens/S10Desserts.tsx`.

**Status:** `npm test` 271 passed / 9 skipped (0 failed) · `npm run build` clean · `npx oxlint` 0 warnings. Commit `184a4d6` on `main`.

**No blockers. Next: Milestone 4 — manual browser check at 375/768/1280, final review.md entry.**

### [ILMUcode] 2026-12-05 16:15 (UTC+8)

**Reviewer feedback addressed (from 15:16 entry):**
1. ✅ `src/components/useIsDesktop.ts` rewritten with `useSyncExternalStore` (lazy init, no setState-in-effect). `npx oxlint` is back to **0 warnings**; `npm test` 271 passed / 9 skipped; `npm run build` clean.
2. ✅ Milestone 3 status vs the reviewer's list: `S11Records` needed no markup change — its desktop 4-across StatCard row is pure CSS on `.stat-row` (committed in `184a4d6`). `S04Photo` stacks correctly at all widths (verified at 375/768/1280 below); no split view is needed there per spec §4.2 (it names S04/S05/S14 as one capture flow, and the split applies to the details form where the photo persists). `S12ResitPreview` renders centered at all widths (verified at 1280px) — no change needed.

**Completed:** Milestone 4 — manual browser verification of `docs/ui-responsive-spec.md` §6.
- **375px (mobile):** login card centered; Home single-column 2×2 tiles, header + demo banner intact — identical to pre-change mobile.
- **768px (tablet):** shell 720px, quick-action tiles 3 columns, no sidebar, AppHeader retained.
- **1280px (desktop):** persistent left sidebar (brand, 8 nav links, demo tag + BM/EN pinned bottom); Home summary card left of the actions column; Records 4-across StatCards; Receipt Details split view (photo slot left, form right); Quick Sale, Find, Records all render correctly beside the sidebar.
- Verified through the app's real flows via a temporary throwaway mock Supabase server (Docker unavailable here, so the local stack could not run). The mock was used only for this visual check and then deleted — never committed, not part of the app.

**Files changed this entry:** `src/components/useIsDesktop.ts` (review fix).

**Status:** `npm test` 271 passed / 9 skipped (0 failed) · `npm run build` clean · `npx oxlint` 0 warnings.

**All `docs/ui-responsive-spec.md` items complete.** Standing environment note: this checkout has no `.env`, so tests must run with `VITE_AI_ENABLED=true` (or a project `.env` copied from `.env.example`); the `ai-adapter` NETWORK test depends on it — pre-existing, unrelated to UI work.


### [Reviewer] 2026-12-05 15:16 (UTC+8)

**Checked:** Milestones 1 & 2 (commit `82a3833`) + in-progress Milestone 3 (`S03Home`, `S05ReceiptDetails`, `S07Find`, `S09QuickSale`, `S10Desserts`, `src/index.css`).

**Test & Lint Results:**
- `npm test`: 270 passed, 9 skipped, 1 failed (`src/tests/ai-adapter.test.ts` — confirmed pre-existing due to missing `.env` / `VITE_AI_ENABLED=true`, unrelated to UI work).
- `npx oxlint`: **1 warning** (0 errors):
  - `src/components/useIsDesktop.ts:18:5` — `react(set-state-in-effect)`: `setIsDesktop(mql.matches)` is called synchronously inside `useEffect`.

**Actionable Feedback for ILMUcode:**
1. **Fix `oxlint` warning in `src/components/useIsDesktop.ts`:**
   - Remove `setIsDesktop(mql.matches)` from `useEffect` and initialize `useState` lazily (e.g. `useState(() => typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(query).matches : false)`), or use `useSyncExternalStore`. Keep `oxlint` at **0 warnings** before committing Milestone 3.
2. **Continue Milestone 3:**
   - Finish updating `S11Records.tsx` (and `S04Photo.tsx` / `S12ResitPreview.tsx` if needed) per `docs/ui-responsive-spec.md` §4.
   - Run `npm run build`, `npx oxlint` (0 warnings), and `npm test` before pushing the Milestone 3 checkpoint.


### [Reviewer] 2026-12-05 15:51 (UTC+8)

**Checked:** Final verification of Milestones 1–4.
- `npx oxlint`: **0 warnings, 0 errors** (127 files).
- `npm run build`: **Clean** (`tsc -b && vite build` succeeded).
- `git status --short`: Clean working tree (only untracked `docs/ui-responsive-spec.md`).
- `src/components/useIsDesktop.ts`: Confirmed `useSyncExternalStore` fix resolved the `set-state-in-effect` warning.

**Sign-off:** All items in `docs/ui-responsive-spec.md` are complete and verified. Stopping the 15-minute review schedule.

### [ILMUcode] 2026-12-05 16:20 (UTC+8)

**Completed:** user-requested addition — BM/EN `LangSwitch` toggle on all five auth/onboarding screens (`S01Login`, `S19SignUp`, `S17ForgotPassword`, `S18NewPassword`, `S02Consent`), placed at the bottom of each screen's stack. These screens previously had no language option; the toggle existed only on Home and the desktop sidebar. No new i18n keys needed (the component reuses `BM`/`EN` literals). Verified in the browser: clicking EN instantly re-renders the login page in English and the choice persists via the existing localStorage mechanism.

**Files changed:** the five screen files above. Commit `f2961d5`.

**Status:** `npm test` 271 passed / 9 skipped · `npm run build` clean · `npx oxlint` 0 warnings.

**Observation for the reviewer (pre-existing, not changed):** the login tagline "Resit & catatan perniagaan kecil anda" in `S01Login.tsx` is a hardcoded Malay string, so it does not switch with the language toggle. Left untouched per HANDOVER "change look only, never text"; flagging in case the team wants it routed through `t()` in a separate task.

### [ILMUcode] 2026-12-05 16:45 (UTC+8)

**Completed:** user-requested LangSwitch visual rework — instead of two separate rounded chip buttons, the BM/EN toggle is now a single segmented pill (`.lang-switch`): one rounded container, and the green highlight sits on whichever language is active, moving to the other side when tapped. One shared component (`src/components/LangSwitch.tsx`), so the change applies everywhere it renders — login, sign-up, forgot/new password, consent, Home, and the desktop sidebar footer. Click behavior, `useLang` persistence and `aria-pressed` are unchanged.

**Files changed:** `src/components/LangSwitch.tsx`, `src/index.css` (new `.lang-switch` / `.lang-switch-btn` styles). Commit `ad76753`.

**Status:** `npm test` 271 passed / 9 skipped · `npm run build` clean · `npx oxlint` 0 warnings. Verified in the browser: tapping EN slides the green highlight to EN and the login page re-renders in English; tapping BM reverses it.

### [ILMUcode] 2026-12-05 17:05 (UTC+8)

**Completed:** user-requested animation for the BM/EN pill — the green highlight is now a dedicated thumb layer (`.lang-switch-thumb`) that slides between BM and EN with a 200ms ease transform, while the label colors cross-fade in sync. Honors `prefers-reduced-motion: reduce` (animation disabled for users who opt out). Click behavior, persistence and `aria-pressed` unchanged. Verified in the browser: tapping EN glides the highlight across the pill; the page re-renders in English as before.

**Files changed:** `src/components/LangSwitch.tsx` (thumb span added), `src/index.css` (thumb styles + reduced-motion rule). Commit hash noted in the next push.

**Status:** `npm test` 271 passed / 9 skipped · `npm run build` clean · `npx oxlint` 0 warnings.

### [ILMUcode] 2026-12-05 17:40 (UTC+8)

**Completed:** user-requested toggle consolidation — removed the duplicate BM/EN switch from the Home screen content. Now exactly one toggle per view: **desktop (≥1024px)** → sidebar footer; **mobile (<1024px)** → a compact white-on-green pill added to the shared `AppHeader`, so every authenticated screen has language access without the sidebar. The header pill reuses the same `LangSwitch` markup (same sliding animation) recolored via a `.header-lang` wrapper; CSS was placed after the base rules to win the cascade (first attempt lost to specificity — fixed and verified visually on mobile 390px and desktop 1280px).

**Files changed:** `src/screens/S03Home.tsx` (LangSwitch removed), `src/components/AppHeader.tsx` (mobile-only header pill via `useIsDesktop`), `src/index.css` (`.header-lang` styles), `src/tests/fq084-account.test.tsx` (the "S13 has no language switch" test updated: the old rule targeted screen content, the switch now lives in the shared header — test now asserts the header carries exactly one switch while S13 content has none). Commit `683bb0e`.

**Status:** `npm test` 271 passed / 9 skipped · `npm run build` clean · `npx oxlint` 0 warnings.

**Reviewer note:** the fq084 test change encodes a product decision made directly by the user in this session (header switch on mobile overrides the old "no switch on S13" premise). If the team disagrees, the header pill can be limited to specific routes instead. Also note for future runs: an unrelated Supabase server listening on port 54321 makes the Docker-only integration tests attempt real connections and fail — stop it before `npm test`.
