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
