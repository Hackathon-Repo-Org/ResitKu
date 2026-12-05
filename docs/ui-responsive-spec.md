# ResitKu — Responsive Web App UI Specification (Mobile-First + Desktop/Laptop)

> **Purpose:** Implementation brief for ILMUcode to upgrade ResitKu's UI from a `480px`-only single-column layout to a responsive, mobile-first web app that also feels native and comfortable on tablet, laptop, and desktop screens.

---

## 1. Context & Constraints (Do Not Break)

ResitKu is a React 18 + TypeScript + Vite SPA (`src/`) using React Router v6 and plain CSS (`src/index.css`), backed by Supabase.

**Non-negotiable rules from `HANDOVER.md`:**
1. **Honest saving:** Only show `"Resit disimpan"` / `"Dipadam"` (or EN equivalents) **after** the server confirms—never from an optimistic update.
2. **Client-generated IDs:** Record IDs are generated once per form in the browser and reused on retry.
3. **Money & Dates:** Integer `sen` everywhere; `Asia/Kuala_Lumpur` timezone; week = Monday–Sunday.
4. **i18n:** Every user-visible string must go through `t()` in `src/i18n/ms.ts` and `src/i18n/en.ts` with identical key sets.
5. **Domain rules:** Never add fields for IC, TIN, address, bank, or buyer details; never use the words `"untung"` or `"profit"`.
6. **No new icon libraries:** Continue using inline SVGs in `src/components/Icon.tsx`.

---

## 2. Design System & Tokens (`src/index.css`)

Keep the existing warm, friendly "kuih-shop" palette and tokens in `:root`:
- `--bg: #fff8ef` (warm cream page)
- `--surface: #ffffff` (cards, inputs, dialogs)
- `--primary: #1f7a5a` (pandan green)
- `--primary-soft: #e3f2ea` (selected tiles, success toast bg)
- `--accent: #e07a3f` (gula melaka orange)
- `--accent-soft: #fcebdd` (tile and card tints)
- `--text: #2b2118` (dark cocoa)
- `--text-soft: #6b5e52` (hints)
- `--border: #eadfd2` (card/input borders)
- `--danger: #b42318` / `--danger-soft: #fdecea`
- `--warning-soft: #fff4d6` (tags, demo banner)
- `--radius: 14px`, `--radius-pill: 999px`, `--shadow: 0 2px 8px rgba(43, 33, 24, 0.08)`
- Spacing scale: `4px`, `8px`, `12px`, `16px`, `24px`

---

## 3. Responsive Breakpoints & Layout Architecture

### Breakpoints
- **Mobile (default, `< 768px`):**
  - Keep the current single-column, touch-friendly layout (`padding: 16px`, bottom/top thumb-friendly actions, `min-height: 44px` tap targets).
- **Tablet (`>= 768px`):**
  - Expand `.app-shell` max-width to `720px` (or fluid with `max-width: 960px` where appropriate).
  - Use 2-column grids for summary cards (`StatCard`), dessert tiles, and action tiles.
- **Desktop / Laptop (`>= 1024px`):**
  - Expand `.app-shell` to `max-width: 1200px` with a **persistent left navigation sidebar** (`240px`–`260px` wide) + **main content area** (`1fr`).
  - Keep auth/onboarding screens (`S01Login`, `S02Consent`, `S15Declined`, `S17ForgotPassword`, `S18NewPassword`, `S19SignUp`) centered in a clean `440px`–`480px` card without the sidebar.

### Navigation Shell (`src/AppShell.tsx` & `src/components/AppHeader.tsx`)
- **Mobile (`< 1024px`):** Keep `AppHeader` at the top with back button, title, and language switch (`LangSwitch`).
- **Desktop (`>= 1024px`):**
  - Render a persistent left sidebar inside `.app-shell` containing:
    - ResitKu brand/business name header
    - Primary navigation links:
      - Home (`S03Home`)
      - Capture Receipt (`S04Photo` / `S05ReceiptDetails`)
      - Find Receipts (`S07Find`)
      - Quick Sale (`S09QuickSale`)
      - Desserts (`S10Desserts`)
      - Records (`S11Records`)
      - Account & Privacy (`S16Account` / `S13Privacy`)
    - `LangSwitch` and Demo mode indicator (if active) pinned at the bottom of the sidebar.
  - Main content area shows a clean page header (title + contextual primary action) and scrollable content.

---

## 4. Screen-by-Screen Responsive Enhancements

1. **`S03Home.tsx` (Dashboard):**
   - Mobile: Stacked action tiles + today's/week's summary.
   - Desktop: 2-column or 3-column grid for quick-action tiles (Capture Receipt, Quick Sale, Find Receipts, Records) alongside a prominent Today/Week summary panel.
2. **`S04Photo.tsx` & `S05ReceiptDetails.tsx` / `S14AiRead.tsx` (Receipt Capture & Edit):**
   - Mobile: Stacked photo preview above form fields.
   - Desktop (`>= 1024px`): **2-column split view** — receipt photo (with zoom/rotate) on the left (`1fr`), form fields (supplier, date, total, notes, AI suggestions) on the right (`1fr`).
3. **`S07Find.tsx` & `S08ReceiptView.tsx` (Find & View Receipts):**
   - Mobile: Search/filter bar + vertical card list.
   - Desktop: Filter bar at top + responsive multi-column card grid (or master-detail split view where clicking a receipt shows `S08ReceiptView` details on the right).
4. **`S09QuickSale.tsx` & `S10Desserts.tsx` (Quick Sale & Dessert List):**
   - Mobile: 2-column dessert tap grid + sticky bottom total/save bar.
   - Desktop: 3–4 column dessert tap grid on the left + sticky order/sale summary panel on the right.
5. **`S11Records.tsx` & `S12ResitPreview.tsx` (Records & Sales Receipt):**
   - Desktop: Side-by-side summary `StatCard` row (Today / This Week / This Month) + clean table/list view of entries. `S12ResitPreview` centered as a crisp printable/shareable receipt card.

---

## 5. Implementation Steps for ILMUcode

1. **CSS Architecture (`src/index.css`):**
   - Refactor `.app-shell` from fixed `max-width: 480px` to responsive breakpoints (`768px`, `1024px`).
   - Add utility/layout classes: `.app-layout--with-sidebar`, `.sidebar`, `.main-content`, `.grid-2`, `.grid-3`, `.split-view`, and `.auth-shell` (for centered `480px` auth/consent screens).
2. **Navigation (`src/AppShell.tsx` + `src/components/AppHeader.tsx`):**
   - Add responsive sidebar navigation for authenticated routes on `>= 1024px` while preserving `AppHeader` on mobile.
   - Ensure any new navigation labels are added to both `src/i18n/ms.ts` and `src/i18n/en.ts`.
3. **Screen Layouts (`src/screens/*.tsx`):**
   - Apply `.grid-2` / `.grid-3` / `.split-view` classes to `S03Home`, `S05ReceiptDetails`, `S07Find`, `S09QuickSale`, `S10Desserts`, `S11Records`.
4. **Accessibility & Polish:**
   - Maintain `44px` minimum tap targets on mobile, clear `:focus-visible` outlines for keyboard navigation on desktop, and smooth hover states on desktop without breaking touch interactions.

---

## 6. Verification Checklist

Before finishing, run and confirm all pass:
- `npm test` (Vitest unit + mocked tests pass, including i18n key parity test)
- `npm run build` (`tsc -b && vite build` compiles cleanly)
- `npx oxlint` (0 warnings)
- Manual check in browser at `375px` (mobile), `768px` (tablet), and `1280px` (desktop).
