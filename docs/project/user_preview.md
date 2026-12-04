# ResitKu (W2): Implementation Blueprint

> **Document:** `user_preview.md` (main implementation specification)
> **Version:** 1.1, 3 Dec 2026 (gap-audit clarifications and stale-text fixes; see `progress_log.md` CL-021)
> **Owners:** Le, Ming Yau, Re Yao
> **Source of truth for requirements:** `W2-functional-blueprint.md` (the "original blueprint"). This document translates it into buildable specifications. If the two disagree, the original wins and the conflict must be logged as an ISS in `progress_log.md`.
> **Companion files:** `working_list.md` (tasks), `progress_log.md` (status, audit trail)

---

## ⚠️ 0. Read first: gates and status

| Gate | Status | Effect |
|---|---|---|
| **GATE-A: Human approval** (Le, Ming Yau, Re Yao) of the original blueprint and of the technical design in §8 | **PASSED** 2 Dec 2026 | §8 to §12 are approved. Provisional values listed in `progress_log.md` §7.1 are approved decisions. |
| **GATE-B: Safety tests** (TEST-003, 004, 005, 012, 013, 014, 019, 020, 028, 029, 032, 049) | Not run | No real user data until all pass (REQ-003, original BR-27). |
| **GATE-C: Competition Terms read by a human** | Not done (ISS-002) | Dates and rules in this file are [Unverified]. |

**Tag meanings** (same as the original): [User] said by the real user · [Proposed] team proposal · [Open] undecided · [Unverified] unchecked claim · **[Provisional]** a working default for an undecided item. A provisional value is used until a human decides otherwise, and every one is linked to an ISS.

---

## 1. Project overview

ResitKu ("Resit & catatan perniagaan kecil anda", name not final, ISS-027) is a **mobile-first web app** opened from a link in a phone or laptop browser, with no install. It lets a home dessert seller:

1. Save supplier receipts (photo and/or typed details).
2. Find old receipts later by supplier or date, and zoom the photo.
3. Record sales quickly using saved desserts.
4. See today's and this week's totals honestly.

It also gives competition judges a safe demo with made-up data.

Out of v1: e-Invoice/MyInvois, WhatsApp, bank links, push reminders, offline saving, buyer details, app-made PDF. CSV export of a month's records was added on 4 Dec (FEAT-027, CL-023). AI receipt reading (§8.8) and sales resit (FEAT-017) **are in v1** (decided 2 Dec: ISS-006, ISS-008; CL-015, CL-017).

## 2. Project objectives

| ID | Objective | Measure [Proposed target, not a result] |
|---|---|---|
| OBJ-1 | Old supplier receipts become findable | She finds an old receipt without help |
| OBJ-2 | Saving a receipt is fast | Under 30 seconds |
| OBJ-3 | Recording a familiar sale is fast | Under 15 seconds |
| OBJ-4 | The app never lies about saving or deleting | 0 false "saved"/"deleted" messages in tests |
| OBJ-5 | She comes back on another day | Observed during real use |
| OBJ-6 | Competition submission | Live link, GitHub repo, video ≤ 2 min, proof of use [Unverified rules] |

## 3. Problem statement

A home dessert seller keeps business records on paper. Her words [User]: *"kalau lupa, the resit tak bisa tengok kalau talok lama"*. Old supplier receipts become hard to find or read. Whether they fade, get lost, or both is [Open] (ISS-005 question list). She has no quick way to see what she sold and spent today or this week.

## 4. Target users

| User | Known | Unknown / rules |
|---|---|---|
| **U1 Home dessert seller** (first and only real user) | Sells home-made desserts; records on paper; supplier receipts usually printed, often in Malay; rated buyer receipt, supplier receipt and monthly summary all "sangat penting"; agreed to try the app and to appear in the demo with sensitive details hidden [User] | Phone and browser, preferred language, sales per day, item vs daily total, when she can test [Open]. Do not invent personal details. |
| **U2 Competition judge** | Opens a link; will not install an app; may use a laptop or phone (#188) | Gets made-up data only; may edit or delete demo data |

One user is not a market. Do not describe the app as validated by a market.

## 5. Main use cases

Use case IDs are kept from the original blueprint §6 (full steps are there). Mapping:

| UC | Name | Actor | Features | v1? |
|---|---|---|---|---|
| UC-001 | First use: log in and agree | U1 | FEAT-001, FEAT-002 | Yes |
| UC-002 | Save receipt with photo | U1 | FEAT-004, 005, 006, 020 | Yes |
| UC-003 | Save receipt by manual entry (incl. bank-transfer receipts) | U1 | FEAT-005, 006 | Yes |
| UC-004 | Find and view an old receipt | U1 | FEAT-007, 008 | Yes |
| UC-005 | Edit a receipt | U1 | FEAT-008, 005 | Yes |
| UC-006 | Delete a receipt | U1 | FEAT-008 | Yes |
| UC-007 | Set up saved desserts | U1 | FEAT-011 | Yes |
| UC-008 | Record a sale by item | U1 | FEAT-009 | Yes |
| UC-009 | Record a daily total | U1 | FEAT-010 | Yes (ISS-004 resolved 2 Dec) |
| UC-010 | Edit or delete a sale | U1 | FEAT-019 | Yes |
| UC-011 | See records (today / week) | U1 | FEAT-012 | Yes |
| UC-012 | Use AI to fill a receipt | U1 | FEAT-018, 021 | Yes (ISS-008 reversed 2 Dec, CL-017) |
| UC-013 | Manage privacy | U1 | FEAT-014, 021, 022 | Yes |
| UC-014 | Judge tries the demo | U2 | FEAT-015 | Yes |
| UC-015 | Make a sales resit | U1 | FEAT-017 | Yes (ISS-006 resolved 2 Dec) |

---

## 6. Functional requirements

Priority: **P1** must have for v1 · **P2** next if time · **P3** conditional on a decision · **X** not in v1.
"Orig" = original blueprint rule.

| ID | Requirement | Orig | Priority |
|---|---|---|---|
| REQ-001 | Only the account owner can read or change her records and photos | M7, BR-27 | P1 |
| REQ-002 | She stays logged in on her own device after closing the browser | M7, TC-004 | P1 |
| REQ-003 | A versioned privacy notice must be agreed before any real record can be saved; enforced in the database, not just the UI | M8, BR-27 | P1 |
| REQ-004 | A receipt needs a photo or a total, or both | BR-01 | P1 |
| REQ-005 | Receipt date defaults to today (MYT), is editable, cannot be in the future, and is shown prominently so she confirms it (ISS-010) | BR-02 | P1 |
| REQ-006 | With a photo, supplier and total may be left blank; the receipt is then "incomplete" (supplier or total missing) | BR-03 | P1 |
| REQ-007 | Only receipts with **no total** are left out of the expense total; Records shows how many. Incomplete receipts that have a total are counted | BR-04 | P1 |
| REQ-008 | Category and tax are optional; tax is under "Lagi" | BR-05 | P1 |
| REQ-009 | Supplier names and amounts are kept exactly as typed; never translated or corrected (normalisation is only for matching, never shown) | BR-06 | P1 |
| REQ-010 | Duplicate warning when supplier (normalised), date and total match a saved receipt; choices Buka / Simpan juga; never overwrite | BR-07 | P2 |
| REQ-011 | After saving a receipt, show a reminder to keep the paper original | BR-08 | P1 |
| REQ-012 | Search receipts by supplier text and/or date; state when there is no match; default list shows latest receipts; filter for incomplete receipts (ISS-009) | BR-09 | P1 |
| REQ-013 | Edit keeps the same record; an edit based on an old version is refused with a warning (no silent overwrite) | BR-10 | P1 |
| REQ-014 | Delete needs confirmation, removes record and photo(s), and shows "Dipadam" only when both are gone | BR-11 | P1 |
| REQ-015 | Recent suppliers appear as one-tap buttons, derived from her past receipts. There is no supplier list to delete from in v1, so old receipts always keep their supplier name (resolves ISS-011) | M5, BR-12 | P1 |
| REQ-016 | Saved desserts (name + usual price); price fills in on a sale and can be edited | M5, BR-13 | P1 |
| REQ-017 | Discount optional, cannot exceed quantity × price; no discount on a daily total | BR-14 | P1 |
| REQ-018 | Each sale stores a copy of the dessert name and price; later dessert edits or deletes never change old sales | BR-15 | P1 |
| REQ-019 | One sales method per day: item sales or one daily total, never both; enforced in the database | BR-16 | P3 (with REQ-036) |
| REQ-020 | Quantity > 0 (whole number); money never negative | BR-17 | P1 |
| REQ-021 | Sales can be edited or deleted | BR-18 | P1 |
| REQ-022 | No fields anywhere for buyer details, IC, TIN, address or bank details | BR-19 | P1 |
| REQ-023 | Records shows today and this week (Monday–Sunday, MYT, provisional ISS-014) | BR-20 | P1 |
| REQ-024 | Shows "Jualan tolak perbelanjaan" = recorded sales − recorded expenses. Never the words "profit" or "untung" | BR-21 | P1 |
| REQ-025 | Empty means say empty. No sample or fake data in a real account | BR-22 | P1 |
| REQ-026 | Totals that failed to load are never shown (no fake zero) | BR-23 | P1 |
| REQ-027 | "Saved"/"deleted" messages appear only after the server confirms | BR-24 | P1 |
| REQ-028 | Save/delete buttons are disabled while the action runs | BR-25 | P1 |
| REQ-029 | A retry after failure or timeout never creates a second record, even if the first attempt arrived late | BR-26 | P1 |
| REQ-030 | Nothing is labelled an e-Invoice; no tax-advice or compliance claims | BR-28 | P1 |
| REQ-031 | Judge demo: made-up data only, isolated from real data, resettable, warning not to upload personal receipts | BR-29, M12 | P1 |
| REQ-032 | AI only suggests, never saves; blank when unsure; she checks every field (§8.8) | BR-30 | P1 (decided 2 Dec, ISS-008) |
| REQ-033 | Photo preview with "Boleh baca?"; Ambil semula drops the first photo | S04 | P1 |
| REQ-034 | "Masuk manual" is always available | S04, #140 | P1 |
| REQ-035 | Receipt photo is zoomable (pinch on phone; buttons on laptop) | S08 | P1 |
| REQ-036 | Daily total mode ("Jumlah harian") | M3 | P1 (decided 2 Dec) |
| REQ-037 | Monthly total view | M11 | P1 (decided 2 Dec) |
| REQ-038 | Sales resit (share/download, "Resit ini bukan e-Invois") | M6 | P1 (decided 2 Dec) |
| REQ-039 | All UI text comes from a BM/EN dictionary; language switch UI | M10 | P1 (dictionary and switch, decided 2 Dec) |
| REQ-040 | Privacy notice viewable at any time from Home | M8, S13 | P2 |
| REQ-041 | Home shows today's counts as "{r} resit · {s} jualan", or "Belum rekod hari ini" (ISS-015) | S03 | P1 |
| REQ-042 | A form with entered data warns before being discarded (back button, navigation, closing tab) | §5.5 | P1 |
| REQ-043 | If the session expires mid-entry, the draft (fields and photo) is kept and restored after logging in again | UC-002 E4 | P2 |
| REQ-059 | Records can show earlier days, weeks and months, plus best sellers and spending by category for the period shown (added 4 Dec, CL-023) | new | P2 |
| REQ-060 | She can download one month of records as a CSV file; no ids, photo paths or account details in it (added 4 Dec, CL-023) | new | P2 |
| REQ-061 | Find can filter receipts by category and total range and sort by total (added 4 Dec, CL-023) | new | P2 |
| REQ-062 | She can reset a forgotten password by email without revealing which emails have accounts; on the hosted project this needs SMTP set up (added 4 Dec, CL-023) | new | P2 |
| REQ-063 | Anyone can create an account with email and password; the privacy notice is still agreed before any record (added 4 Dec, CL-024) | new | P2 |

## 7. Non-functional requirements

| ID | Requirement | Priority |
|---|---|---|
| REQ-044 | Web app; no install; works on Android Chrome, iOS Safari, and desktop Chrome/Edge (latest 2 versions) | P1 |
| REQ-045 | Mobile-first single column, max content width 480px centred on laptop; tap targets ≥ 48×48px; main button reachable with one thumb | P1 |
| REQ-046 | No offline saving. With no signal, saving fails clearly and keeps the form | P1 |
| REQ-047 | Security: HTTPS only; Row Level Security on every table; private photo storage; only the public anon key in the client; no service-role key in the frontend or repo | P1 |
| REQ-048 | Minimal personal data: email, business records she enters, receipt photos, consent choices. PDPA items in the original are a checklist only [Unverified] | P1 |
| REQ-049 | Money stored as integer sen; shown as "RM87.40". Dates shown DD/MM/YYYY. All "today/week" logic uses timezone Asia/Kuala_Lumpur | P1 |
| REQ-050 | Photos compressed in the browser before upload (longest side ≤ 1600px, JPEG ≈ 0.8, target ≤ 500KB) plus a 400px thumbnail | P1 |
| REQ-051 | Network actions time out after 20 seconds and show the failure message. This covers **every** network action: saves, edits, deletes, lists, searches, records, counts, the consent check, demo start/reset, data requests and business name (clarified 3 Dec, FQ-051). One 20 s budget per user action | P1 |
| REQ-052 | Plain-language errors next to the field; every screen has a way back to Home; text contrast ≥ 4.5:1 | P1 |
| REQ-053 | Live link must stay up until at least 14 Dec 2026; source in a GitHub repo; tools credited (ILMUcode and others) [Unverified rules] | P1 |
| REQ-054 | First screen interactive in ≤ 3 seconds on a 4G phone | P2 |
| REQ-056 | The AI API key exists only on the server (Supabase Edge Function secret). It never appears in the browser bundle, the repo, or logs | P1 |
| REQ-057 | AI use limits: real user 50 reads/day; demo user 5 reads/session and only after the demo warning; every read is logged (user, time, ok/fail, ms) without storing the image or the AI's raw text | P1 |
| REQ-058 | She can request deletion of all her data inside the app (FEAT-022); no email address is published | P1 |
| REQ-055 | Visual design follows §8.7: warm, friendly, clearly a small home-business app. No plain grey/white screens; every screen has a header, a clear title, and icons on primary actions | P1 |

---

## 8. System architecture [Approved 2 Dec 2026]

The stack below was approved on 2 Dec 2026 (GATE-A). If a different stack becomes necessary, raise an ISS; the functional rules in §6–§7 still apply.

**Future hosting:** a move to AWS is planned after the competition (ISS-039). It is out of scope for v1. To keep that move small, all backend calls stay inside `src/api/*` and `src/lib/supabase.ts`; screens never call `supabase` directly.

### 8.1 Stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | React 18 + TypeScript + Vite, React Router, plain CSS (or Tailwind; pick one and record it) | Small, fast to build, static hosting |
| Hosting | AWS Amplify Hosting (static SPA, HTTPS), set up per §8.9 (changed from Vercel on 2 Dec, CL-018) | Live link with no server to run |
| Backend | Supabase: Postgres + Auth + Storage, region **ap-southeast-1 (Singapore)** | Login, database, private photo storage, Row Level Security without writing a server |
| Auth | Email + password for the real user (provisional, ISS-019); **anonymous sign-in** for judge demo | Magic links on phones often open in a different browser and lose the session |
| Local draft store | `localStorage` (fields) + IndexedDB via `idb-keyval` (photo blob) | REQ-043 |
| Unit tests | Vitest | Utilities and validation |

No custom backend server, except one Supabase Edge Function for AI receipt reading (§8.8).

### 8.2 Architecture diagram

```mermaid
flowchart LR
  subgraph Browser[Phone or laptop browser]
    UI[React screens S01-S16] --> API[src/api/* data functions]
    UI --> I18N[i18n dictionary]
    API --> UTIL[lib: money, dates, image, saveGuard]
    UI --> DRAFT[(localStorage + IndexedDB drafts)]
  end
  API -->|supabase-js, HTTPS| AUTH[Supabase Auth]
  API --> DB[(Postgres + RLS)]
  API --> ST[(Storage: receipt-photos, private)]
  DB --> FN[SQL functions: has_current_consent, seed_demo_data, reset_demo_data]
```

### 8.3 Folder structure (required)

```
/                       README.md (credits, setup, live link)
/supabase/migrations/   0001_init.sql, 0002_rls.sql, 0003_storage.sql, 0004_demo.sql
/public/demo/           sample-receipt.jpg (made-up receipt for judges)
/src/lib/               supabase.ts, money.ts, dates.ts, ids.ts, image.ts, saveGuard.ts, supplier.ts, draft.ts
/src/i18n/              ms.ts, en.ts, index.ts
/src/api/               auth.ts, consent.ts, receipts.ts, desserts.ts, sales.ts, records.ts, demo.ts
/src/screens/           S01Login.tsx … S15Demo.tsx (one file per screen, named by screen ID)
/src/components/        shared UI (Button, MoneyInput, DateInput, PhotoZoom, ConfirmDialog, Banner)
/src/tests/             *.test.ts (Vitest)
```

### 8.4 Data model

All tables have `user_id uuid not null references auth.users on delete cascade`. Money columns are `bigint` sen.

**profiles**: `user_id` PK · `business_name text null` · `created_at timestamptz default now()`

**app_config**: `key text PK` · `value text`. Row: (`notice_version`, `'1'`).

**consents**: `id uuid PK default gen_random_uuid()` · `user_id` · `notice_version int not null` · `choice text check (choice in ('agree','decline'))` · `created_at timestamptz default now()`

**receipts**

| Column | Type | Rule |
|---|---|---|
| id | uuid PK | **Generated in the browser** when the form opens (REQ-029) |
| user_id | uuid | owner |
| receipt_date | date not null | ≤ today MYT, ≥ 2000-01-01 |
| supplier_name | text null | as typed, trimmed, ≤ 80 chars |
| supplier_norm | text, generated | `lower(regexp_replace(trim(supplier_name), '\s+', ' ', 'g'))`; used for search and duplicates only |
| category | text null | check in ('bahan_mentah','pembungkusan','lain_lain') |
| total_sen | bigint null | ≥ 0 |
| tax_sen | bigint null | ≥ 0 |
| photo_path | text null | `{user_id}/{id}.jpg` |
| thumb_path | text null | `{user_id}/{id}_thumb.jpg` |
| version | int not null default 1 | +1 on every update (REQ-013) |
| created_at, updated_at | timestamptz | trigger sets updated_at |
| check | | `photo_path is not null or total_sen is not null` (REQ-004) |

"Incomplete" = `supplier_name is null or total_sen is null` (derived, not stored).

**desserts**: `id uuid PK` · `user_id` · `name text not null (1–60)` · `price_sen bigint not null ≥ 0` · `created_at, updated_at` · unique (`user_id`, `lower(name)`).

**sales**

| Column | Type | Rule |
|---|---|---|
| id | uuid PK | generated in browser (REQ-029) |
| user_id | uuid | owner |
| sale_date | date not null | today MYT by default |
| kind | text | check in ('item','daily_total') |
| dessert_id | uuid null | FK desserts **on delete set null** |
| item_name | text null | copy of dessert name (REQ-018) |
| unit_price_sen | bigint null | copy of price, editable |
| quantity | int null | 1–999 |
| discount_sen | bigint null | ≥ 0 |
| total_sen | bigint not null | ≥ 0 |
| version, created_at, updated_at | | as receipts |
| check (item) | | `kind='item'` → item_name, unit_price_sen, quantity not null; discount_sen ≤ quantity × unit_price_sen; total_sen = quantity × unit_price_sen − coalesce(discount_sen,0) |
| check (daily) | | `kind='daily_total'` → dessert_id, item_name, unit_price_sen, quantity, discount_sen all null |
| unique | | partial unique index on (user_id, sale_date) where kind='daily_total' |
| trigger | | `enforce_one_method_per_day` (REQ-019): reject an insert/update whose kind differs from any other sale for the same user and date. Raise with message `MIXED_SALES_METHOD` |

There is **no suppliers table** in v1. Recent suppliers = distinct `supplier_name` from her receipts ordered by latest `created_at`, limit 6.

### 8.5 Security rules

- RLS on every table: select/insert/update/delete only where `user_id = auth.uid()`.
- Insert and update on `receipts`, `sales`, `desserts` also require `has_current_consent()`: a `security definer` SQL function that returns true when the user's latest consent row is `agree` for the current `notice_version` (REQ-003).
- Storage bucket `receipt-photos`: **private**. Policies allow select/insert/update/delete only when `(storage.foldername(name))[1] = auth.uid()::text`. Insert and update also require `has_current_consent()` (REQ-003; clarified 3 Dec, FQ-056). Bucket limits: `image/jpeg` only, about 2 MB per object (FQ-071).
- `profiles` insert/update also require `has_current_consent()` (business name is personal data; FQ-056).
- `consents.created_at` and `data_requests.created_at` are always set by the server (a trigger ignores client values), so consent history cannot be backdated (FQ-059).
- `data_requests` insert: only for the caller's own `user_id`, only `status='open'` with no `resolved_at`, and **not** for anonymous (demo) users (FEAT-022; FQ-058).
- Every `security definer` function: `set search_path = public`; refuse when `auth.uid()` is null (compare with `is distinct from`, never `<>`); `execute` granted to `authenticated` only, never `anon`/`public` (FQ-047). `assign_resit_no` also requires `has_current_consent()`, and `resit_no` can never be changed by a normal update (FQ-071).
- Photos are displayed with signed URLs (1 hour). After deletion the object no longer exists, so old links stop working (TEST-019).
- Real user account: created by a team member in the Supabase dashboard. The app has **no public sign-up screen**. Verify whether disabling sign-ups in Supabase also blocks anonymous sign-ins; if it does, leave sign-ups enabled but expose no sign-up UI, and log the result in `progress_log.md` (ISS-028).
- `.env` holds `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` only. `.env` is git-ignored; `.env.example` is committed.

### 8.6 Judge demo design

- "Cuba demo / Try demo" button on S01 → anonymous sign-in → `seed_demo_data()` (security definer, acts only on `auth.uid()`, only if the user is anonymous). It inserts: a demo consent row, 4 made-up desserts, about 10 made-up receipts across the past 7 days (totals, no photos, 1 with no total), and about 12 made-up sales.
- Each judge gets their own isolated demo user, so judges cannot affect each other or the real user.
- "Set semula demo / Reset demo" button (demo only): the client deletes the user's photos in storage, then calls `reset_demo_data()`, which deletes that user's rows and re-seeds.
- Demo banner on every screen. `/demo/sample-receipt.jpg` is offered as a download for judges to upload.
- The seeded no-total receipt's `photo_path`/`thumb_path` must be inside the demo user's own folder (`{auth.uid()}/{receipt_id}.jpg`, `_thumb.jpg`), so the client can upload the sample photo there (FQ-057).
- All seeded names are made up. No real supplier names from her receipts.

---

### 8.7 Visual design (REQ-055)

**Feel:** warm, friendly and easy for a home dessert seller, similar to a neat kuih shop label. Clean but not bare. Big touch targets, clear numbers, one main action per screen.

**Colour tokens** (replace the current `:root` values in `src/index.css`):

| Token | Value | Use |
|---|---|---|
| `--bg` | `#FFF8EF` (warm cream) | Page background |
| `--surface` | `#FFFFFF` | Cards, inputs, dialogs |
| `--primary` | `#1F7A5A` (pandan green) | Main buttons, header, active tab |
| `--primary-soft` | `#E3F2EA` | Selected tiles, success toast background |
| `--accent` | `#E07A3F` (gula melaka orange) | Highlights, money totals, icons on Home tiles |
| `--accent-soft` | `#FCEBDD` | Tile and card tints |
| `--text` | `#2B2118` (dark cocoa) | Body text |
| `--text-soft` | `#6B5E52` | Hints, secondary text |
| `--border` | `#EADFD2` | Card and input borders |
| `--danger` | `#B42318` · `--danger-soft` `#FDECEA` | Errors, delete |
| `--warning-soft` | `#FFF4D6` | "Belum lengkap" tag, no-total line, demo banner |

All text/background pairs must keep contrast ≥ 4.5:1 (REQ-052).

**Typography:** system font stack. Screen title 22px/700; section heading 17px/700; body 16px; hint 14px. Money amounts use `font-variant-numeric: tabular-nums` and weight 700.

**Shape and depth:** radius 14px on cards, buttons and inputs; 999px on tags and chips. Card shadow `0 2px 8px rgba(43,33,24,.08)`. Spacing scale 4/8/12/16/24px; screen padding 16px.

**Components (build in `src/components/`):**
- `AppHeader`: green bar (`--primary`, white text) with the app name "ResitKu" on Home and a back arrow + screen title on other screens. Sticky at the top.
- `Icon`: inline SVG icons, 24px, `stroke="currentColor"`, no icon library. Needed: camera, search, cart/sell, chart/records, shield/privacy, receipt, plus, minus, trash, edit, back, check, alert, image, calendar, store.
- `Card`: surface + border + shadow + 16px padding.
- `Tile`: square-ish card with an icon in a tinted circle (`--accent-soft` circle, `--accent` icon) and a label underneath.
- `StatCard`: label (hint size) above a large amount (28px/700). Variants: neutral, positive (`--primary`), cost (`--accent`).
- `Tag`: pill for "Belum lengkap", "Tiada jumlah", "Demo".
- `EmptyState`: a large icon in a soft circle, one line of text, and an optional action button.
- `Toast`: success = `--primary-soft` with check icon; error = `--danger-soft` with alert icon.

**Screen layouts:**
- **S01 Login:** cream background; a centred logo block (a receipt icon in a green circle + "ResitKu" + the tagline "Resit & catatan perniagaan kecil anda"); the form in a card; a "Cuba demo" outline button below the card.
- **S03 Home:** header "ResitKu". A greeting card with today's date and the counts ("2 resit · 5 jualan" as two small stat chips). The full-width hero button "Ambil Gambar Resit" with a camera icon (green, 72px). A 2×2 grid of Tiles: Cari resit (search), Jual (cart), Rekod (chart), Privasi (shield).
- **S04 Photo:** a large rounded preview frame; with no photo yet, a dashed placeholder with a camera icon. Buttons stacked: Teruskan (primary), Ambil semula (outline), Masuk manual (text link with an edit icon).
- **S05 Details:** form sections in cards: "Tarikh resit" card (date large, hint underneath), "Pembekal" card (recent supplier chips above the input), "Jumlah" card (RM prefix inside the input, large digits), "Lagi" collapsible. A sticky bottom bar holds the Save button.
- **S07 Find:** search input with a search icon at the top; filter chips (date, Belum lengkap); results as cards: thumbnail 56px (or a receipt icon placeholder) | supplier + date | total on the right; tags under the supplier.
- **S08 View:** photo in a rounded frame with zoom controls overlaid; details in a card as label/value rows; Edit (outline) and Padam (danger outline) at the bottom.
- **S09 Quick sale:** dessert tiles in a 2-column grid. Each tile shows a coloured initial circle (colour from a fixed 6-colour palette, chosen by name), the name, and the price. The selected tile gets a `--primary` border and `--primary-soft` fill. The quantity stepper uses big round − / + buttons. The total sits in a sticky bottom bar with Save.
- **S10 My desserts:** list cards with the initial circle, name and price; add button at the top.
- **S11 Records:** a segmented control (Hari ini / Minggu ini). Three StatCards: Jualan (green), Perbelanjaan (orange), Jualan tolak perbelanjaan (neutral, full width). The no-total line in a `--warning-soft` box with an alert icon. Below that, a list with a small icon per row (receipt vs sale).
- **S02 / S13 Privacy:** notice text in a card with a shield icon heading; buttons at the bottom.
- **Home header account button (FEAT-023):** a round user-icon button at the right of the green header on Home only, white icon, 44px target, opens **S16 Account** (cards in the same style as S13). Added 4 Dec, CL-022; the design pass may restyle it.
- **Demo banner:** a `--warning-soft` strip under the header with an info icon.
- **Empty and error states:** always use `EmptyState` / an error card with an icon. Never bare text on an empty page.

**Do not:** add an icon or UI library, web fonts, images other than the demo receipt, animations longer than 200ms, or dark mode in v1.

---

### 8.8 AI receipt reading pipeline (REQ-032, 056, 057; FEAT-018, 021; FUNC-031 – 037)

**Goal:** from one receipt photo, suggest supplier, date, total, tax and category, quickly, safely and honestly. The AI only fills the S05 form; she checks and saves. Manual entry must always work without it.

**Service:** ILMU API, endpoint `https://api.ilmu.ai/v1/chat/completions`, model `ilmu-vision-v1.3`, OpenAI-compatible chat completions (confirmed from ILMU's sample request, 2 Dec). **Still unverified:** base64 data-URL images (FQ-029), pricing, data retention, provider company name. **Feature label:** "Ekstrak resit" / "Extract receipt" (i18n key `btn.aiExtract`). The provider sits behind one adapter (layer L6), so a format difference changes one file only.

#### 8.8.1 Layer overview

```mermaid
flowchart LR
  subgraph Browser
    L1[L1 Capture and preprocess] --> L2[L2 AI client service]
    L3[L3 UI: S14 + S05 suggestions] --> L2
  end
  L2 -->|HTTPS, JWT, JPEG base64| L4
  subgraph Edge Function read-receipt
    L4[L4 Gateway: CORS, auth, input checks] --> L5[L5 Policy: consent, limits, flag]
    L5 --> L6[L6 Provider adapter: ILMU call]
    L7[L7 Prompt PROMPT_V1] --> L6
    L6 --> L8[L8 Parse model output]
    L8 --> L9[L9 Normalise and validate]
    L9 --> L10[L10 Response contract]
    L4 & L5 & L6 & L9 --> L11[L11 Usage log]
  end
  L10 --> L2
  L12[L12 Evaluation and mock mode] -.-> L6
```

| Layer | Where | Responsibility |
|---|---|---|
| L1 Capture and preprocess | `src/lib/image.ts` (FUNC-006) | One JPEG used for both storage and AI |
| L2 AI client service | `src/api/ai.ts` (FUNC-031, 032) | Call the function, timeout, cancel, map errors, feature flag |
| L3 UI | `src/screens/S14AiRead.tsx`, `S05ReceiptDetails.tsx`, `S13Privacy.tsx` | Consent prompt, reading state, suggestion tags, fallback |
| L4 Gateway | `supabase/functions/read-receipt/index.ts` | HTTP method, CORS, JWT, size and type checks |
| L5 Policy | `supabase/functions/_shared/policy.ts` (FUNC-037) | AI consent, daily/demo limits, kill switch |
| L6 Provider adapter | `supabase/functions/_shared/ilmu.ts` (FUNC-034) | Build request, call ILMU, timeout, one retry |
| L7 Prompt | `supabase/functions/_shared/prompt.ts` | Versioned prompt text and output schema |
| L8 Parse | `supabase/functions/_shared/parse.ts` (FUNC-035) | Extract JSON from the model reply, reject anything else |
| L9 Normalise and validate | `supabase/functions/_shared/normalise.ts` (FUNC-036) | Dates, money, category, supplier, cross-checks |
| L10 Response contract | `supabase/functions/_shared/types.ts` | One response shape for success and failure |
| L11 Usage log | table `ai_usage` | Count and audit calls; no image, no raw reply |
| L12 Evaluation and mock | `supabase/functions/_shared/mock.ts`, `scripts/ai-eval.mjs`, `ai-eval/` | Offline tests and the TEST-057 accuracy run |

**Rule for `_shared/`:** L7 – L10 and L12's mock are plain TypeScript with no Deno or browser APIs, so Vitest can import and unit-test them directly (`src/tests/ai-*.test.ts`).

#### 8.8.2 L1 Capture and preprocess (browser)
- Reuse FUNC-006: EXIF orientation applied, longest side 1600px, JPEG quality 0.8. The same blob goes to storage (FUNC-007) and to AI, so what she sees is what the AI read.
- If the blob is over 600 KB, re-encode at quality 0.7, then 0.6; if still over 600 KB, skip AI (manual, `msg.aiFailed`).
- Base64-encode in the browser only at call time; never keep a second copy in state.

#### 8.8.3 L2 AI client service (browser) — FUNC-031, FUNC-032
- `readReceiptAI(photo: Blob, signal: AbortSignal): Promise<Result<AiSuggestion>>`
  - Returns `{ ok:false, error:'DISABLED' }` immediately if `VITE_AI_ENABLED !== 'true'`.
  - `supabase.functions.invoke('read-receipt', { body: { image: <base64>, mime: 'image/jpeg', clientRequestId } })`.
  - Hard timeout 25s on the client (the server's own limit is 20s), plus the caller's `AbortSignal` for Batal.
  - Error mapping: network → `NETWORK`; the server's `error` codes pass through; anything else → `UPSTREAM`.
- `getAiConsent()` / `recordAiConsent('agree'|'decline')`: rows in `consents` with `kind='ai'`; latest row wins.
- `AiSuggestion = { supplier: string|null, date: string|null, totalSen: number|null, taxSen: number|null, category: Category|null, mismatch: boolean, missing: Field[], promptVersion: string }`.

#### 8.8.4 L3 UI state machine (browser)

```mermaid
stateDiagram-v2
  [*] --> CheckFlag
  CheckFlag --> Manual: AI disabled
  CheckFlag --> CheckConsent: AI enabled
  CheckConsent --> AskConsent: none
  CheckConsent --> Manual: declined
  CheckConsent --> Reading: agreed
  AskConsent --> Reading: Ya
  AskConsent --> Manual: Tidak
  Reading --> Suggested: ok
  Reading --> ManualWithToast: error / timeout / LIMIT
  Reading --> Manual: Batal
  Suggested --> [*]: S05 with suggestions
  Manual --> [*]: S05 empty
  ManualWithToast --> [*]: S05 empty + msg.aiFailed
```

- **S14 reading screen:** photo thumbnail, spinner, `msg.aiReading`, `btn.cancel`. No other actions.
- **S05 with suggestions:** each field keeps a provenance flag `source: 'ai' | 'user'`. Fields with `source='ai'` show `tag.aiCheck` ("Sila semak"). The tag disappears when she edits the field or taps it and leaves it unchanged.
  - Fields in `missing[]` stay empty, with `hint.aiMissing` ("Maklumat tiada pada resit, sila isi").
  - `mismatch=true` → `warn.aiTotalMismatch` ("Jumlah tidak sepadan, sila semak") above the total.
  - The date suggestion replaces today's default only when it is not null. The date field always shows `hint.checkDate`.
- **Saving** is the normal S05 Save (FUNC-008 duplicate check, then FUNC-007). AI never calls save, delete or update.
- **S13:** row "Kebenaran AI" with on/off. Turning it off records `decline`, and the next photo goes to manual.
- The photo is always kept in every path (REQ-033).

#### 8.8.5 L4 Gateway (Edge Function) — FUNC-033 `handleReadReceipt`
1. Only `POST` and `OPTIONS`. CORS `Access-Control-Allow-Origin` = the request's `Origin` when it is listed in env `ALLOWED_ORIGINS` (local `http://localhost:5173,http://localhost:5199`, production Amplify URL); an unlisted origin gets **no** allow header (§8.9 check 1; FQ-061). Always send `Vary: Origin`.
2. Auth: create a Supabase client with the request's `Authorization` header; `auth.getUser()`; no user → 401 `{ ok:false, error:'AUTH' }`.
3. Body: JSON `{ image: string(base64), mime: 'image/jpeg'|'image/png'|'image/webp', clientRequestId: string }`.
   - Decoded size ≤ 600 KB, else `TOO_LARGE`.
   - Check magic bytes (JPEG `FF D8 FF`, PNG `89 50 4E 47`, WEBP `RIFF....WEBP`), else `BAD_IMAGE`.
4. Start a timer for `ms` (L11). Each request gets a `requestId` (uuid) for logs.

#### 8.8.6 L5 Policy — FUNC-037 `checkAiPolicy(user)`
- **Kill switch:** env `AI_ENABLED` must be `true`, else `DISABLED`. This lets the team stop AI without a redeploy of the web app.
- **Consent:** RPC `has_ai_consent()` with the user's JWT; false → `NO_AI_CONSENT`.
- **Limits** (REQ-057), counted in `ai_usage` with the service role:
  - Anonymous (demo) users: ≤ 5 calls total.
  - Real users: ≤ 50 calls per MYT day.
  - Over the limit → `LIMIT`.
- Limit checks count all calls, including failed ones, so retry loops cannot run up cost.
- **Reservation, not after-the-fact logging (clarified 3 Dec, FQ-048/049):** the limit check and the usage row are one atomic step. A `security definer` SQL function `ai_reserve_call(user, is_anon)` (service role only) takes a per-user advisory lock, counts, and inserts a pending `ai_usage` row only when under the limit; otherwise `LIMIT`. The row is completed after the ILMU call (ok, error, ms, prompt version, model), and a `finally` block completes it even on a crash. Requests refused after auth (`TOO_LARGE`, `BAD_IMAGE`, `NO_AI_CONSENT`) also get a row with their error code. Any database error in this step → `DISABLED` (fail closed).
- **Overall demo cap:** to be decided (ISS-043). If adopted, `ai_reserve_call` also checks a daily total across all anonymous users.

#### 8.8.7 L6 Provider adapter — FUNC-034 `callIlmu(imageB64, mime, prompt)`
- Config from env: `ILMU_API_URL`, `ILMU_API_KEY`, `ILMU_MODEL` (default `ilmu-vision-v1.3`), `ILMU_TIMEOUT_MS` (default 20000).
- **Default request shape (OpenAI-compatible chat completions; confirm in TASK-047 step 1):**
```json
{
  "model": "ilmu-vision-v1.3",
  "temperature": 0,
  "max_tokens": 400,
  "messages": [
    { "role": "system", "content": "<PROMPT_V1.system>" },
    { "role": "user", "content": [
      { "type": "text", "text": "<PROMPT_V1.user>" },
      { "type": "image_url", "image_url": { "url": "data:image/jpeg;base64,<...>" } }
    ] }
  ]
}
```
  If the API supports `response_format: { "type": "json_object" }`, send it. Read the reply text from `choices[0].message.content`. If ILMU uses a different format, change only this file and record the format in `progress_log.md` §7.4.
- `AbortController` timeout = `ILMU_TIMEOUT_MS` → `TIMEOUT` (an abort is never retried and never reported as `UPSTREAM`; FQ-060).
- **Retry once** only on HTTP 429/500/502/503/504 or a network error, after 800 ms, and only if ≥ 6 s of the budget remains. Never retry 400/401/403/422. The retry gets only the **remaining** budget, so both attempts together never exceed `ILMU_TIMEOUT_MS` (FQ-060).
- HTTP 401/403 from ILMU → `UPSTREAM_AUTH` (logged; the user sees `msg.aiFailed`). Other non-2xx → `UPSTREAM`.
- Never log the key, the image, or the full reply text. Log status code and latency only.

#### 8.8.8 L7 Prompt — `PROMPT_V1`
- **System:** "You read Malaysian supplier receipts for a small home business. Reply with JSON only, no other text. Copy text exactly as printed; do not translate, correct or guess. If a value is not clearly visible, use null."
- **User:**
  - "Extract: supplier (the shop or company name at the top), date (the receipt date), total (the final amount paid), tax (SST or service tax amount if printed), category (one of bahan_mentah, pembungkusan, lain_lain, or null), items_sum (sum of the item line amounts if you can read them all, else null)."
  - "Dates on Malaysian receipts are usually DD/MM/YYYY or DD-MM-YY; return YYYY-MM-DD."
  - "Money is in RM; return numbers as strings with 2 decimals, without 'RM'."
  - Then the output schema:
```json
{ "supplier": null, "date": null, "total": null, "tax": null, "category": null, "items_sum": null }
```
- The prompt version string `"v1"` is returned in the response and logged, so accuracy runs can be compared after prompt changes.
- Do not add customer, buyer, IC or bank fields to the prompt (BR-19).

#### 8.8.9 L8 Parse — FUNC-035 `parseModelOutput(text)`
- Strip code fences (```` ```json ````), then take the substring from the first `{` to its matching `}`.
- `JSON.parse`; any failure → `PARSE_FAILED`.
- Keep only the six known keys; ignore extra keys. Each value must be a string or null; numbers are converted to strings; anything else → null.

#### 8.8.10 L9 Normalise and validate — FUNC-036 `normaliseSuggestion(raw, todayMYT)`
| Field | Rule |
|---|---|
| supplier | Trim, collapse spaces, max 80 chars; empty → null. Keep the original casing and language (BR-06) |
| date | Accept `YYYY-MM-DD`, `DD/MM/YYYY`, `DD-MM-YYYY`, `DD/MM/YY` (YY → 20YY). Must be a real calendar date, ≥ 2000-01-01 and ≤ today (MYT); otherwise null |
| total | Remove `RM`, spaces and thousand separators; accept a comma decimal only when it is the single separator with 2 digits after it (`87,40`). Must match `^\d{1,7}(\.\d{1,2})?$` → sen. 0 → null (a zero total is almost always a misread) |
| tax | Same as total; must be ≤ total, else null |
| category | Must be one of the three values, else null |
| items_sum | Same money rule; used only for `mismatch` |
| mismatch | `true` when items_sum and total are both present and differ by more than RM0.05 |
| missing | List of supplier, date, total that ended up null |

Never invent a value: every null stays null.

#### 8.8.11 L10 Response contract
- Success (HTTP 200): `{ "ok": true, "data": { "supplier", "date", "totalSen", "taxSen", "category", "mismatch", "missing", "promptVersion" } }`
- Failure (HTTP 200 for expected cases, so the client handles them the same way): `{ "ok": false, "error": "AUTH" | "TOO_LARGE" | "BAD_IMAGE" | "DISABLED" | "NO_AI_CONSENT" | "LIMIT" | "TIMEOUT" | "UPSTREAM" | "UPSTREAM_AUTH" | "PARSE_FAILED" }`. Only unexpected crashes return 500.
- The raw model text is never sent to the browser.

#### 8.8.12 L11 Usage log and data
- Migration `0006_ai.sql`:
  - `consents.kind text not null default 'notice' check (kind in ('notice','ai'))`. `has_current_consent()` filters `kind='notice'`; new `has_ai_consent()` (security definer) checks that the latest `kind='ai'` row for `auth.uid()` is `agree`.
  - `ai_usage(id uuid pk default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade, created_at timestamptz default now(), ok boolean not null, error text null, ms int not null, prompt_version text not null, model text not null)`. RLS: owner `select` only; inserts with the service role inside the function.
  - Index `(user_id, created_at)`.
  - `app_config.notice_version` → `2`.
  - `seed_demo_data()` also inserts a `kind='ai'` `agree` row for the demo user.
- Nothing about the image or the reply is stored.

#### 8.8.13 L12 Evaluation and mock mode
- **Mock mode:** env `ILMU_MOCK=1` makes L6 return a fixture reply chosen by the image's SHA-256 (fixtures in `supabase/functions/_shared/fixtures.json`), or a default fixture. Local tests and review runs then need no key and cost nothing.
- **Fixtures for unit tests:** at least these cases: clean JSON; JSON in code fences; text before the JSON; invalid JSON; future date; `DD/MM/YY` date; `RM 1,234.50`; comma decimal; tax > total; unknown category; items_sum mismatch; all nulls.
- **Accuracy run (TEST-057):** `ai-eval/receipts/*.jpg` (20 made-up or redacted Malaysian receipts) + `ai-eval/expected.json`. `node scripts/ai-eval.mjs` calls the local function with a real key and prints a per-receipt table and totals:
  - supplier exact-match rate (after normalising case and spaces)
  - date match rate
  - total match rate (pass bar ≥ 16/20)
  - count of "wrong total and no `tag.aiCheck`" (must be 0; always 0 by design, but checked)
  - average latency
- Put no real receipts or personal data in the repo.

#### 8.8.14 Security and privacy checklist
- Key only in Supabase secrets (`supabase secrets set ILMU_API_KEY=…`) and local `supabase/functions/.env` (git-ignored). `supabase/functions/.env.example` lists names only.
- Nothing AI-related uses a `VITE_*` variable except `VITE_AI_ENABLED`.
- TEST-056: `grep` the repo and `dist/` for the key prefix and the ILMU URL → nothing found.
- No image or reply text in logs; usage rows have no content.
- The photo is sent only after `kind='ai'` consent (TEST-041); withdrawing stops it (TEST-044). The server re-checks consent.
- Privacy notice v2 names the service exactly (§13.4 note).

#### 8.8.15 Performance and cost targets
- Upload ≤ 600 KB; target ≤ 8 s from tapping Teruskan to suggestions on 4G; hard stop at 20 s server / 25 s client.
- `max_tokens` 400 and `temperature` 0.
- Limits per REQ-057.

#### 8.8.16 Build order inside TASK-047 / TASK-048
1. `_shared/types.ts`, `prompt.ts`, `parse.ts`, `normalise.ts`, `mock.ts` + Vitest unit tests (no network).
2. `0006_ai.sql`.
3. `_shared/ilmu.ts`, `policy.ts`, `read-receipt/index.ts`; run locally with `npx supabase functions serve read-receipt --env-file supabase/functions/.env`, first with `ILMU_MOCK=1`, then with the real key.
4. `src/api/ai.ts`, then S14, then the S05 suggestion tags, then the S13 toggle, then notice v2 and i18n keys.
5. `scripts/ai-eval.mjs` + `ai-eval/` fixtures (made-up receipts).

---

### 8.9 Hackathon deployment on AWS (decided 2 Dec 2026, ISS-042)

**Two environments:** *local development* (every developer's machine) uses the local Supabase stack in Docker with the Supabase Edge Function and `ILMU_MOCK=1` (setup: `app/docs/SETUP-local.md`). *The live hackathon URL* runs on AWS as below.

The live URL and the AI key run on AWS. Supabase (hosted project, TASK-005) stays for login, database and photo storage. Owner of the AWS side: Ming Yau (cloud/backend).

```mermaid
flowchart LR
  U[Phone / laptop browser] -->|HTTPS| AMP[AWS Amplify Hosting\nReact build, SPA rewrite]
  U -->|supabase-js| SB[(Supabase cloud SG\nAuth + Postgres RLS + Storage)]
  U -->|POST + Supabase JWT| FURL[Lambda Function URL\nresitku-read-receipt]
  FURL --> L[Lambda Node 22\nsame L4–L11 logic as §8.8]
  L -->|GetSecretValue| SM[Secrets Manager\nresitku/ai]
  L -->|verify JWT, consent, limits, usage log| SB
  L -->|HTTPS| ILMU[ILMU API\napi.ilmu.ai]
  L --> CW[CloudWatch Logs\n7-day retention, no content]
```

| Piece | Choice | Settings |
|---|---|---|
| Web app | **AWS Amplify Hosting**, connected to the GitHub repo, region ap-southeast-1 | Build `npm ci && npm run build`, output `dist`, app root `app/` (monorepo setting). Rewrite rule: source `</^[^.]+$\|\.(?!(css\|gif\|ico\|jpg\|js\|png\|txt\|svg\|woff\|woff2\|ttf\|map\|json\|webp)$)([^.]+$)/>`, target `/index.html`, type `200`. Env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_AI_ENABLED=true`, `VITE_AI_URL=<Lambda Function URL>` |
| AI proxy | **AWS Lambda** `resitku-read-receipt`, Node.js 22, arm64, 512 MB, timeout 30 s, region ap-southeast-1 | **Function URL**, auth type `NONE` (the function checks the Supabase JWT itself). Turn **off** the Function URL's own CORS setting; the code sends CORS headers (FQ-025 logic), and having both duplicates the header. Reserved concurrency 5 (caps cost) |
| Secrets | **AWS Secrets Manager** secret `resitku/ai` (JSON) | `{ "ILMU_API_KEY": "…", "SUPABASE_SERVICE_ROLE_KEY": "…" }`. Read once per cold start and cached in memory |
| Plain env vars on the Lambda | — | `SECRET_ID=resitku/ai`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `ILMU_API_URL=https://api.ilmu.ai/v1/chat/completions`, `ILMU_MODEL=ilmu-vision-v1.3`, `ILMU_TIMEOUT_MS=20000`, `AI_ENABLED=true`, `ILMU_MOCK=0`, `ALLOWED_ORIGINS=<Amplify URL>,http://localhost:5173` |
| IAM role | Lambda execution role | `AWSLambdaBasicExecutionRole` + an inline policy allowing only `secretsmanager:GetSecretValue` on the `resitku/ai` ARN |
| Logs | CloudWatch | Retention 7 days. Log only request id, status, error code and ms; never the body, image, key or AI reply |
| Cost guard | AWS Budgets | Monthly budget alert (e.g. USD 10) to Ming Yau's account email |

**Code layout (TASK-051, Development):**
- Make `_shared/policy.ts` and `_shared/ilmu.ts` runtime-neutral: no `https://esm.sh` imports. `policy.ts` receives ready-made Supabase clients as parameters; each entry point creates them.
- New `aws/read-receipt/handler.ts`: a Lambda handler (`APIGatewayProxyEventV2` shape, which Function URLs use) that runs the same steps as `supabase/functions/read-receipt/index.ts` (§8.8.5 – 8.8.12) and imports `_shared/*`. It loads the secrets from Secrets Manager (`@aws-sdk/client-secrets-manager`, cached), creates the Supabase clients with `@supabase/supabase-js`, and returns `{ statusCode, headers, body }`. Handle `OPTIONS` for CORS. Decode the body when `isBase64Encoded` is true.
- `aws/read-receipt/build.mjs`: esbuild bundle to `aws/read-receipt/dist/index.mjs` (platform node, target node22, format esm), then zip. Script `npm run build:lambda`.
- `aws/read-receipt/README.md`: deploy steps (update function code from the zip).
- Client `src/api/ai.ts`: if `VITE_AI_URL` is set, `fetch(VITE_AI_URL, { method:'POST', headers:{ Authorization:'Bearer <session access_token>', 'Content-Type':'application/json' }, body })`; otherwise keep `supabase.functions.invoke('read-receipt')` for local development. Same 25 s timeout and AbortSignal.
- Keep the Supabase Edge Function for local development and tests (with `ILMU_MOCK=1`). Both entry points share one logic module so they cannot drift.

**Verification (TASK-053, Review)** must pass on the deployed URLs before the live demo:
1. `OPTIONS` from the Amplify origin returns the matching `Access-Control-Allow-Origin` once (not duplicated); from another origin, no allow header.
2. No `Authorization` → `{ ok:false, error:'AUTH' }`; a fake token → `AUTH`.
3. A real user without AI consent → `NO_AI_CONSENT`; after consent → suggestions.
4. Oversized or non-image body → `TOO_LARGE` / `BAD_IMAGE`.
5. Demo user: the 6th call → `LIMIT`.
6. `AI_ENABLED=false` → `DISABLED`, and the app falls back to manual.
7. CloudWatch shows no image data, key or reply text.
8. The Amplify bundle and the repo contain no ILMU key and no service-role key (TEST-056).
9. A deep link refresh (e.g. `/records`) on Amplify loads the app (rewrite rule works).
10. The full browser walk passes against the live URLs.

---

## 9. Module breakdown

| ID | Module | Orig | Contains | Priority |
|---|---|---|---|---|
| MOD-001 | Authentication and session | M7 | FEAT-001 | P1 |
| MOD-002 | Consent and privacy | M8 | FEAT-002, FEAT-014 | P1 |
| MOD-003 | Receipt capture | M1 | FEAT-004, 005, 006, 020 | P1 |
| MOD-004 | Receipt search and management | M2 | FEAT-007, 008 | P1 |
| MOD-005 | Sales | M3 | FEAT-009, 010, 019 | P1 |
| MOD-006 | Saved desserts | M5 | FEAT-011 | P1 |
| MOD-007 | Records | M4, M11 | FEAT-003 (counts), 012, 013 | P1 |
| MOD-008 | Judge demo | M12 | FEAT-015 | P1 |
| MOD-009 | App shell, navigation, i18n | M10 | FEAT-016, shell, guards | P1 |
| MOD-010 | Data and storage layer | (new) | schema, RLS, storage, SQL functions | P1 |
| MOD-011 | Sales resit | M6 | FEAT-017 | P3 |
| MOD-012 | AI receipt reading | M9 | FEAT-018, FEAT-021 | P1 |

Dependencies: MOD-010 → everything. MOD-001 → MOD-002 → MOD-003/005/006. MOD-003 → MOD-004, MOD-007. MOD-006 → MOD-005 → MOD-007, MOD-011. MOD-009 wraps all screens.

---

## 10. Feature specifications

Wording keys (e.g. `msg.notSaved`) refer to §13.3. Every Save button: disabled with `msg.saving` while running (REQ-028).

### FEAT-001 Login (S01) · MOD-001 · REQ-001, 002
- Fields: Email, Kata laluan / Password. Button: `btn.login`. Link button: `btn.tryDemo` (FEAT-015).
- Validation: both required; email format.
- Wrong details: `msg.loginWrong`, no data shown.
- Success: if no current consent → S02; else → S03.
- Session persists (supabase-js default `persistSession: true`). Logout button on S16 Account (FEAT-023; moved from S13 on 4 Dec, CL-022).

### FEAT-002 Privacy notice and consent (S02) · MOD-002 · REQ-003, 030
- Shows notice text §13.4 (version from `app_config.notice_version`).
- Buttons `btn.agree` / `btn.decline`. Each writes a consents row (FUNC-005).
- Write fails → `msg.notSaved`, stay on S02.
- Decline → screen with `msg.declined`, buttons `btn.readNoticeAgain` and `btn.logout` (provisional, ISS-021).
- Shown again only when `notice_version` changes.

### FEAT-003 Home (S03) · MOD-007, MOD-009 · REQ-041, 026
- Largest button: `btn.snapReceipt` → S04. Buttons: `btn.findReceipt` → S07, `btn.sell` → S09, `btn.records` → S11, `btn.privacy` → S13.
- Count line: receipts and sales whose `created_at` is today MYT → `"{r} resit · {s} jualan"`; zero of both → `msg.nothingToday`.
- Loading: placeholder. Error: `msg.couldNotLoad` + `btn.retry`; never show 0 on error.

### FEAT-004 Photo and readable check (S04) · MOD-003 · REQ-033, 034, 050
- `<input type="file" accept="image/*" capture="environment">` on phones; plain file picker on laptop (same input; browsers decide).
- On select: FUNC-006 processes the image. Failure or raw file > 20MB → `msg.fileNotAccepted`; nothing kept.
- Shows preview, `msg.canYouRead`, `btn.retake` (drops photo, reopens picker), `btn.continue` → S05 with photo, `btn.manual` (always visible) → S05 without photo.

### FEAT-005 Receipt details and save (S05) · MOD-003 · REQ-004–009, 011, 022, 027–029, 042
- On open: create `receiptId = crypto.randomUUID()` once per form; reuse on every retry.
- Fields in order: **Tarikh resit** (large, default today, with hint `hint.checkDate`), Pembekal (recent supplier buttons FEAT-020 + text input), Jumlah (RM), Kategori (optional select), under `btn.more`: Cukai/SST (RM, jika ada).
- Validation: photo or total required (no photo + no total → error at total field `err.totalRequired`); money via FUNC-026; date ≤ today.
- On Save: FUNC-008 duplicate check (if supplier+total present) → if match, FEAT-006; else FUNC-007.
- Success: toast `msg.receiptSaved` + `hint.keepPaper`, go to S03.
- Failure: `msg.notSaved` + `btn.retry`; form and photo kept.
- In edit mode (from S08): same form, prefilled, Save calls FUNC-012.
- No fields for TIN, IC, buyer, address or bank details.

### FEAT-006 Duplicate warning (S06 dialog) · MOD-003 · REQ-010
- Shows the matching receipt (date, supplier, total, thumbnail) and `msg.possibleDuplicate`.
- `btn.open` → S08 for the existing receipt; the new one is not saved. `btn.saveAnyway` → FUNC-007. Never overwrites.

### FEAT-007 Find receipts (S07) · MOD-004 · REQ-012
- Search input (`placeholder.search`), date picker, chip `chip.incomplete`.
- No query: latest 20 receipts. With query: FUNC-010.
- Row: date, supplier (or `label.noSupplier`), total (or `label.noTotal`), thumbnail, tag `label.incomplete` when incomplete.
- No match: `msg.noMatch`. No receipts at all: `msg.noReceiptsYet`. Error: `msg.couldNotLoad` + retry.

### FEAT-008 Receipt view, edit, delete (S08) · MOD-004 · REQ-013, 014, 035
- Photo with zoom (pinch on touch; + / − buttons and scroll on laptop) and details.
- `btn.edit` → S05 edit mode. Version conflict → `msg.changedElsewhere`, reload record, keep her typed values visible for re-entry.
- `btn.delete` → confirm `msg.confirmDeleteReceipt` → FUNC-013. Success `msg.deleted` → S07. Partial failure `msg.notDeleted`.

### FEAT-009 Quick sale, item mode (S09) · MOD-005 · REQ-016–018, 020, 027–029
- On open: `saleId = crypto.randomUUID()`.
- Dessert tiles (FUNC-014). Tap → quantity stepper (default 1), price prefilled (editable), discount (optional), total shown live.
- Validation: quantity 1–999; discount ≤ qty × price.
- Save → FUNC-017. Success `msg.saleSaved`, reset form, new saleId, counts update. Failure `msg.notSaved`, form kept.
- No desserts → `msg.noDesserts` with `btn.addDessert` → S10 (and `btn.dailyTotal` if FEAT-010 is built).

### FEAT-010 Daily total (S09 tab) · MOD-005 · REQ-019, 036 · P3
- One amount for today, `label.dailyTotal`. FUNC-018.
- `MIXED_SALES_METHOD` from the database → `err.mixedHasItems` or `err.mixedHasDaily`. Nothing saved.

### FEAT-011 My desserts (S10) · MOD-006 · REQ-016, 018
- List, `btn.add`, edit, delete (confirm `msg.confirmDeleteDessert`). Name 1–60 chars, unique per user (`err.dessertExists`); price ≥ 0.
- Edits/deletes never touch sales (FK set null; copies kept).

### FEAT-012 Records (S11) · MOD-007 · REQ-007, 023–026
- Toggle `tab.today` / `tab.thisWeek` (Mon–Sun MYT).
- Shows: Jualan (sales total), Perbelanjaan (expense total = receipts with a total), receipt count, `label.salesMinusExpenses`, and `msg.noTotalCount` when n > 0.
- List of records (receipts and sales, newest first); tap opens S08 or the sale edit view (FEAT-019).
- Empty: `msg.nothingRecorded`. Error: `msg.couldNotLoad`, no totals shown.

### FEAT-013 Monthly total · MOD-007 · REQ-037 · P3
- Third tab `tab.thisMonth` (calendar month MYT), same summary. Build only after ISS-007 is decided.

### FEAT-014 Privacy page (S13) · MOD-002 · REQ-040
- Shows notice §13.4, consent date (from the latest `kind='notice'` row), and the AI permission card (FEAT-021) with the text `hint.aiPermission`. Business name, language and `btn.logout` moved to S16 (FEAT-023, CL-022). Deleting all data: the in-app request in FEAT-022 (replaces the ISS-022 "contact the team" text).

### FEAT-015 Judge demo (S15) · MOD-008 · REQ-031
- See §8.6. Banner `banner.demo` on every screen. Reset button `btn.resetDemo` with confirm. No path from demo to real data.

### FEAT-016 Language switch · MOD-009 · REQ-039 · P3
- Toggle BM/EN on S03/S16, saved in localStorage. Default `ms` (provisional, ISS-003). The dictionary itself is P1.

### FEAT-017 Sales resit (S12) · MOD-011 · REQ-038 · P3
- Only if ISS-006 approves. Number format `R-0001` per user (ISS-016). Shows business name, date, number, item, total, `footer.notEinvoice`. Share (Web Share API) or download PNG. No public link.
- She can set or edit the business name on S12 itself; saving re-renders the image and keeps the same number (FQ-085, CL-022).

### FEAT-018 AI suggestions (S14) · MOD-012 · REQ-032, 056, 057 · P1
- Flow: S04 photo → Teruskan → if AI consent is `agreed` → S14 "reading" state (spinner, `msg.aiReading`, `btn.cancel` → manual) → S05 with suggestions. If AI consent is `none` → the S14 consent prompt first. If `declined`/withdrawn → straight to S05 (manual).
- Calls FUNC-031 with the compressed photo (the same JPEG that will be stored).
- On S05, each filled field shows a small `tag.aiCheck` ("Sila semak") until she edits or confirms it. Fields the AI could not read stay **blank**, with hint `hint.aiMissing`. If the AI's line items do not add up to its total, show `warn.aiTotalMismatch` above the total.
- AI never saves. Saving is the normal S05 Save (FUNC-007), with the normal duplicate check.
- Any failure (error, timeout 20s, limit reached, service down) → S05 manual with the photo kept and the toast `msg.aiFailed`. Never block saving.

### FEAT-021 AI permission · MOD-002, MOD-012 · REQ-003, 032 · P1
- A separate consent from the privacy notice, stored in `consents` with `kind = 'ai'` (the existing rows become `kind = 'notice'`).
- The first time a photo is taken: the prompt `msg.aiConsentPrompt` names the service and says the photo will be sent. Buttons `btn.aiYes` / `btn.aiNo`. "Tidak" goes to manual and is remembered.
- S13 Privacy: shows the AI permission state and a toggle to withdraw or re-allow it (TEST-044).
- The Edge Function refuses requests from users without `ai` consent (server-side check, not just UI).

### FEAT-019 Edit or delete a sale · MOD-005 · REQ-021
- Opened from S11. Same form as S09, prefilled; FUNC-019 / FUNC-020. Version conflict as FEAT-008.

### FEAT-020 Recent supplier buttons · MOD-003 · REQ-015
- Up to 6 buttons from FUNC-009 above the supplier field; tap fills the field. Label `label.recent`.

---

### FEAT-022 Data deletion request · MOD-002 · REQ-058 · P1
- S13 Privacy: button `btn.requestDeleteAll` ("Minta padam semua data" / "Request deletion of all data"). Confirm `msg.confirmRequestDelete` first.
- Inserts one row into `data_requests` (`id`, `user_id`, `kind='delete_all'`, `created_at`, `status='open'`). RLS: owner insert + select own; no update/delete by the user.
- After sending: `msg.requestSent` ("Permintaan dihantar. Pasukan akan padam data anda dalam masa 7 hari."). If an open request exists, show its date instead of the button.
- The team handles it manually in the Supabase dashboard (delete the auth user; cascade removes rows; delete the `receipt-photos/{uid}/` folder), then sets `status='done'`. Steps go in `app/docs/production-setup.md`.
- Not available in demo mode.

---

### FEAT-023 Account page (S16) · MOD-001, MOD-009 · REQ-002, 039 (added 4 Dec, CL-022)
- Opened from a round account button (user icon, `btn.account`) at the right of the Home header. Only Home shows it.
- Shows, top to bottom: `label.signedInAs` with her email (demo: `label.demoAccount`); business name with Save (used on the sales resit, FEAT-017); the BM/EN switch (FEAT-016); `btn.logout`.
- Business name: the hint `label.noBusinessName` shows only when no name is saved; Save shows `msg.businessNameSaved` or `msg.notSaved`.
- Log out: same as before (signOut clears her drafts, FQ-064) → S01.


### FEAT-024 Records: best sellers (S11) · MOD-007 · REQ-059 (added 4 Dec, CL-023)
- Section `label.topSellers` under the stat cards: the period's item sales grouped by stored `item_name`, top 5 by quantity (then total, then name). Each row: name, `label.soldQty`, total.
- Daily-total sales are not counted; if the period has one, show `hint.dailyTotalNotInTopSellers`. Hidden when there are no item sales or the load failed. Detail: FQ-086.

### FEAT-025 Records: spending by category (S11) · MOD-007 · REQ-007, 059 (added 4 Dec, CL-023)
- Section `label.spendingByCategory`: receipts with a total grouped by category (Bahan mentah, Pembungkusan, Lain-lain, then `label.noCategory`). The rows add up exactly to the expense total. Detail: FQ-087.

### FEAT-026 Records: earlier periods (S11) · MOD-007 · REQ-023, 037, 059 (added 4 Dec, CL-023)
- ◀ / ▶ buttons (`btn.prevPeriod`, `btn.nextPeriod`) move the shown day, week (Mon–Sun) or month back and forward, MYT. ▶ is disabled on the current period. The period's dates are always shown. Changing tab goes back to the current period. Detail: FQ-088.

### FEAT-027 Records: CSV export (S11, month tab) · MOD-007 · REQ-060 (added 4 Dec, CL-023)
- `btn.exportCsv` on the month tab, after the summary loads, downloads `resitku-YYYY-MM.csv` for the month shown: one row per sale or receipt, headers in the current language, money as `12.50`, UTF-8 with BOM, RFC 4180 quoting, a formula guard on text cells. No ids, photo paths, user id or email. Built in the browser, no new library. Detail: FQ-089.

### FEAT-028 Find: filters and sort (S07) · MOD-004 · REQ-012, 061 (added 4 Dec, CL-023)
- Category chips (`chip.allCategories`, the three categories, `label.noCategory`), total range (`field.minAmount`, `field.maxAmount`; `err.amountRange` when from > to), sort `field.sort` (`sort.newest`, `sort.totalHigh`, `sort.totalLow`; receipts without a total last). A total filter leaves out receipts with no total. Detail: FQ-090.

### FEAT-029 Forgot password (S17, S18) · MOD-001 · REQ-062 (added 4 Dec, CL-023)
- S01 link `btn.forgotPassword` → S17 `/forgot`: email → reset link sent by Supabase Auth to `<site>/reset-password`. The same message `msg.resetLinkSent` for every email (never reveals which emails have accounts); `msg.tooManyRequests` on rate limit.
- S18 `/reset-password`: new password twice (min 8, must match) → `msg.passwordUpdated` → Home. Expired or used link → `msg.resetLinkInvalid` with a way back to S17.
- **Hosted project:** works for real users only after the team sets Site URL, the `/reset-password` redirect URL and a custom SMTP sender in Supabase Auth (steps in `docs/production-setup.md`, "Forgot password"). Until then the team resets passwords by hand. Detail: FQ-091.

### FEAT-030 Sign up (S19) · MOD-001 · REQ-001, 003, 022, 063 (added 4 Dec, CL-024)
- S01 link `btn.goSignUp` → S19 `/signup`: email, password, confirm password (min 8, must match), `btn.signUp`; `btn.goLogin` back to S01. No other fields (REQ-022).
- With a session after sign-up she goes to the privacy notice (S02) as usual. If email confirmation is on (hosted), `msg.checkEmailToConfirm`. Any refusal shows the generic `msg.signUpFailed` (never reveals existing accounts); rate limit → `msg.tooManyRequests`.
- **Hosted project:** "Allow new users to sign up" on (replaces the ISS-028 invite-only advice), "Confirm email" recommended on once SMTP works, `<site>/login` in Redirect URLs. Steps in `docs/production-setup.md`. Detail: FQ-092; S01 spacing: FQ-093.
---

## 11. Function specifications

All `api/*` functions return `{ ok: true, data }` or `{ ok: false, error: ErrorCode }` and never throw to the UI. `ErrorCode` ∈ `NETWORK | TIMEOUT | AUTH_EXPIRED | NOT_FOUND | CONFLICT | VALIDATION | MIXED_SALES_METHOD | NO_CONSENT | UNKNOWN`.

| ID | Function | Input → Output | Rules |
|---|---|---|---|
| FUNC-001 | `signIn(email, password)` | → session | Wrong details → `VALIDATION` |
| FUNC-002 | `signOut()` | → void | Clears drafts |
| FUNC-003 | `getSession()` / `onAuthChange(cb)` | → session \| null | Used by route guard |
| FUNC-004 | `getConsentStatus()` | → `'agreed' \| 'declined' \| 'none'` for current version | Reads `app_config` + latest consent |
| FUNC-005 | `recordConsent(choice)` | → void | Inserts consents row with current version |
| FUNC-006 | `processImage(file)` | → `{ full: Blob, thumb: Blob }` or `VALIDATION` | `createImageBitmap(file, {imageOrientation:'from-image'})`; resize to 1600 and 400 px longest side; JPEG 0.8; reject non-images and raw > 20MB |
| FUNC-007 | `saveReceipt(draft)` | → saved receipt | 1) upload full + thumb to `{uid}/{id}.jpg` and `{uid}/{id}_thumb.jpg` with `upsert: true`; 2) insert row with client `id` using upsert `onConflict:'id', ignoreDuplicates:true`; 3) **select the row by id**; success only if found. Wrapped in FUNC-030 |
| FUNC-008 | `findDuplicateReceipt(supplier, date, totalSen)` | → receipt \| null | Match on `supplier_norm`, `receipt_date`, `total_sen`; excludes the current id |
| FUNC-009 | `listRecentSuppliers(limit=6)` | → string[] | Distinct by norm, latest first, original spelling |
| FUNC-010 | `searchReceipts({ text?, date?, incompleteOnly?, limit=50 })` | → receipt[] with signed thumb URLs | `supplier_norm ilike %norm(text)%`; order `receipt_date desc, created_at desc` |
| FUNC-011 | `getReceipt(id)` | → receipt + signed photo URL | `NOT_FOUND` if missing |
| FUNC-012 | `updateReceipt(id, version, fields)` | → updated receipt | `update … where id and version = :version`, set version+1; 0 rows → `CONFLICT`. Photo replacement uses same paths |
| FUNC-013 | `deleteReceipt(id)` | → void | 1) remove both storage objects (missing = fine); 2) delete row; 3) confirm row gone. Any step fails → error (UI shows `msg.notDeleted`) |
| FUNC-014 | `listDesserts()` | → dessert[] | Ordered by name |
| FUNC-015 | `saveDessert(d)` | → dessert | Insert or update; duplicate name → `VALIDATION` |
| FUNC-016 | `deleteDessert(id)` | → void | Sales keep copies |
| FUNC-017 | `saveItemSale(draft)` | → sale | Client id; computes total_sen; idempotent insert as FUNC-007 step 2–3 |
| FUNC-018 | `saveDailyTotal(draft)` | → sale | As FUNC-017; maps DB error to `MIXED_SALES_METHOD` |
| FUNC-019 | `updateSale(id, version, fields)` | → sale | Version check as FUNC-012 |
| FUNC-020 | `deleteSale(id)` | → void | Confirm row gone |
| FUNC-021 | `getRecordsSummary(range)` | → `{ salesSen, expenseSen, receiptCount, noTotalCount, netSen, items[] }` | Receipts by `receipt_date`, sales by `sale_date`, within range; integer sums |
| FUNC-022 | `getTodayCounts()` | → `{ receipts, sales }` | By `created_at` within today MYT |
| FUNC-023 | `startDemo()` | → session | `signInAnonymously()` then `rpc('seed_demo_data')` |
| FUNC-024 | `resetDemo()` | → void | Remove own storage folder, then `rpc('reset_demo_data')` |
| FUNC-025 | `t(key, vars?)` | → string | From current language dictionary; missing key → show key and log a warning |
| FUNC-026 | `parseMoney(text)` / `formatMoney(sen)` | "87.4" → 8740; 8740 → "RM87.40" | Strip spaces and commas; regex `^\d{1,7}(\.\d{1,2})?$`; negative or invalid → `VALIDATION` |
| FUNC-027 | `todayMYT()`, `weekRangeMYT()`, `monthRangeMYT()`, `formatDate()` | → ISO date strings / "DD/MM/YYYY" | `Intl` with `timeZone:'Asia/Kuala_Lumpur'`; week = Monday–Sunday |
| FUNC-028 | `normalizeSupplier(s)` | → string | Same rule as `supplier_norm` |
| FUNC-029 | `saveDraft(key, fields, photo?)` / `loadDraft(key)` / `clearDraft(key)` | | Fields in localStorage, photo blob in IndexedDB; cleared on successful save |
| FUNC-031 | `readReceiptAI(photo: Blob)` | → `{ supplier, date, totalSen, taxSen, category, mismatch, missing[] }` | Calls Edge Function `read-receipt` with the user's JWT; 20s timeout; maps errors to `NO_AI_CONSENT`, `LIMIT`, `TIMEOUT`, `UPSTREAM`, `PARSE_FAILED`; never saves |
| FUNC-032 | `getAiConsent()` / `recordAiConsent(choice)` | → `'agreed'\|'declined'\|'none'` | `consents` rows with `kind='ai'` |
| FUNC-033 | `handleReadReceipt(req)` (Edge Function) | HTTP → L10 response | Gateway steps §8.8.5 |
| FUNC-034 | `callIlmu(imageB64, mime, prompt)` | → raw reply text | Adapter §8.8.7: timeout, one retry, no logging of content |
| FUNC-035 | `parseModelOutput(text)` | → raw fields or `PARSE_FAILED` | §8.8.9 |
| FUNC-036 | `normaliseSuggestion(raw, todayMYT)` | → `AiSuggestion` | §8.8.10 |
| FUNC-037 | `checkAiPolicy(user)` | → ok or `DISABLED`/`NO_AI_CONSENT`/`LIMIT` | §8.8.6 |
| FUNC-030 | `withSaveGuard(fn, timeoutMs=20000)` | → result | Sets busy state; rejects with `TIMEOUT` after 20s (late arrival is safe because ids are client-generated) |

---

## 12. Data flow

**DF-1 Save receipt (UC-002):** S04 file → FUNC-006 (compress) → S05 form (id generated) → FUNC-008 duplicate check → FUNC-007: Storage upload (full, thumb) → `receipts` upsert → select by id → UI `msg.receiptSaved` → S03 counts refresh (FUNC-022).

**DF-2 Find receipt (UC-004):** S07 query → FUNC-010 → Postgres (RLS filters to owner) → rows → signed thumb URLs → list → S08 → FUNC-011 → signed full URL → zoom view.

**DF-3 Delete receipt (UC-006):** S08 confirm → FUNC-013: Storage remove → row delete → verify → `msg.deleted`.

**DF-4 Record sale (UC-008):** S09 → FUNC-014 tiles → form (id generated) → FUNC-017 → `sales` upsert (DB checks constraints and REQ-019 trigger) → select → `msg.saleSaved`.

**DF-5 Records (UC-011):** S11 range (FUNC-027) → FUNC-021 → two queries (receipts, sales) → integer sums in browser → display. Any query fails → error state, no totals.

**DF-6 Consent (UC-001):** login → FUNC-004 → S02 → FUNC-005 → `consents` row → RLS function `has_current_consent()` now allows writes.

**DF-7 Demo (UC-014):** S01 Try demo → FUNC-023 → anonymous user → `seed_demo_data()` → S03 with banner → normal flows → FUNC-024 reset.

---

## 13. Input/output definitions

### 13.1 Inputs

| Input | Format | Valid | Error key |
|---|---|---|---|
| Email | text | email format | `err.email` |
| Password | text | required | `err.required` |
| Photo | image file | decodable image, raw ≤ 20MB | `msg.fileNotAccepted` |
| Receipt date | date | 2000-01-01 … today MYT | `err.dateFuture` |
| Supplier | text | 0–80 chars, trimmed | `err.tooLong` |
| Money (total, tax, price, discount, daily total) | text → sen | `^\d{1,7}(\.\d{1,2})?$`, ≥ 0. RM0.00 allowed (provisional, ISS-020) | `err.money` |
| Quantity | integer | 1–999 | `err.quantity` |
| Discount | money | ≤ qty × price | `err.discountTooHigh` |
| Dessert name | text | 1–60, unique per user | `err.required`, `err.dessertExists` |
| Category | select | bahan_mentah / pembungkusan / lain_lain / none | — |

### 13.2 Outputs
- Money: `RM1,234.50` (thousand separator, 2 decimals). Dates: `DD/MM/YYYY`. Week label: `DD/MM – DD/MM`.
- Records summary: sales, expenses, receipt count, net ("Jualan tolak perbelanjaan"), no-total count.

### 13.3 Message dictionary (BM default provisional; native-speaker check pending, ISS-018)

| Key | BM | EN |
|---|---|---|
| msg.notSaved | Belum disimpan. Cuba lagi. | Not saved yet. Try again. |
| btn.retry | Cuba lagi | Try again |
| msg.saving | Sedang menyimpan… | Saving… |
| msg.receiptSaved | Resit disimpan | Receipt saved |
| msg.saleSaved | Jualan disimpan | Sale saved |
| msg.deleted | Dipadam | Deleted |
| msg.notDeleted | Belum dipadam. Cuba lagi. | Not deleted yet. Try again. |
| msg.nothingToday | Belum rekod hari ini | Nothing recorded today |
| msg.canYouRead | Boleh baca? | Can you read it? |
| btn.retake / btn.continue | Ambil semula / Teruskan | Retake / Continue |
| btn.manual | Masuk manual | Enter manually |
| label.recent | Baru guna | Recently used |
| btn.more | Lagi | More |
| placeholder.search | Cari pembekal atau tarikh | Search supplier or date |
| msg.confirmDeleteReceipt | Padam resit dan gambar? | Delete receipt and photo? |
| msg.possibleDuplicate | Mungkin sama dengan resit yang sudah disimpan | May match a saved receipt |
| btn.open / btn.saveAnyway | Buka / Simpan juga | Open / Save anyway |
| msg.noTotalCount | {n} resit tiada jumlah, tidak dikira | {n} receipts have no total, not counted |
| label.salesMinusExpenses | Jualan tolak perbelanjaan | Sales minus expenses |
| label.dailyTotal | Jumlah harian | Daily total |
| footer.notEinvoice | Resit ini bukan e-Invois | This receipt is not an e-Invoice |
| btn.snapReceipt | Ambil Gambar Resit | Snap Receipt |
| btn.findReceipt / btn.sell / btn.records / btn.privacy | Cari resit / Jual / Rekod / Privasi | Find receipt / Sell / Records / Privacy |
| btn.login / btn.logout | Log masuk / Log keluar | Log in / Log out |
| btn.account / title.account | Akaun | Account |
| label.signedInAs | Log masuk sebagai {email} | Signed in as {email} |
| label.demoAccount | Akaun demo (data contoh) | Demo account (sample data) |
| msg.businessNameSaved | Nama perniagaan disimpan | Business name saved |
| hint.aiPermission | see §13.4 "AI permission state text" | see §13.4 |
| *Enhancement round 2 (4 Dec, CL-023):* | | |
| label.topSellers | Paling laris | Best sellers |
| label.soldQty | {n} unit | {n} pcs |
| hint.dailyTotalNotInTopSellers | Jualan jumlah harian tidak dikira dalam senarai ini. | Daily-total sales are not counted in this list. |
| label.spendingByCategory | Perbelanjaan ikut kategori | Spending by category |
| label.noCategory | Tiada kategori | No category |
| btn.prevPeriod / btn.nextPeriod | Tempoh sebelum / Tempoh seterusnya | Previous period / Next period |
| btn.exportCsv | Muat turun CSV | Download CSV |
| csv.type / csv.date / csv.name / csv.category | Jenis / Tarikh / Nama / Kategori | Type / Date / Name / Category |
| csv.quantity / csv.unitPrice / csv.discount / csv.total | Kuantiti / Harga seunit (RM) / Diskaun (RM) / Jumlah (RM) | Quantity / Unit price (RM) / Discount (RM) / Total (RM) |
| csv.sale / csv.expense | Jualan / Perbelanjaan | Sale / Expense |
| chip.allCategories | Semua | All |
| field.minAmount / field.maxAmount | Jumlah dari (RM) / Hingga (RM) | Total from (RM) / To (RM) |
| err.amountRange | Jumlah "dari" mesti tidak lebih daripada "hingga" | "From" must not be more than "to" |
| field.sort | Susun | Sort |
| sort.newest / sort.totalHigh / sort.totalLow | Terbaru / Jumlah tertinggi / Jumlah terendah | Newest / Highest total / Lowest total |
| btn.forgotPassword | Lupa kata laluan? | Forgot password? |
| title.forgotPassword | Lupa kata laluan | Forgot password |
| hint.forgotPassword | Masukkan e-mel akaun anda. Kami akan hantar pautan untuk menetapkan kata laluan baharu. | Enter your account email. We will send a link to set a new password. |
| btn.sendResetLink | Hantar pautan | Send link |
| msg.resetLinkSent | Jika e-mel ini ada akaun ResitKu, pautan telah dihantar. Semak peti masuk dan folder spam. | If this email has a ResitKu account, a link has been sent. Check your inbox and spam folder. |
| msg.tooManyRequests | Terlalu banyak cubaan. Cuba lagi sebentar lagi. | Too many tries. Try again later. |
| title.newPassword / field.newPassword | Kata laluan baharu | New password |
| field.confirmPassword | Taip semula kata laluan | Type the password again |
| err.passwordShort | Sekurang-kurangnya 8 aksara | At least 8 characters |
| err.passwordMismatch | Kata laluan tidak sama | Passwords do not match |
| btn.savePassword | Simpan kata laluan | Save password |
| msg.passwordUpdated | Kata laluan ditukar | Password changed |
| *Sign up (4 Dec, CL-024):* | | |
| btn.goSignUp | Belum ada akaun? Daftar | No account yet? Sign up |
| title.signUp / btn.signUp | Daftar akaun | Create account |
| btn.goLogin | Sudah ada akaun? Log masuk | Already have an account? Log in |
| msg.checkEmailToConfirm | Semak e-mel anda dan tekan pautan untuk mengesahkan akaun, kemudian log masuk. | Check your email and tap the link to confirm your account, then log in. |
| msg.signUpFailed | Akaun tidak dapat dibuat. Jika anda sudah ada akaun, log masuk atau guna Lupa kata laluan. | Could not create the account. If you already have one, log in or use Forgot password. |
| msg.resetLinkInvalid | Pautan ini sudah tamat tempoh atau sudah digunakan. Minta pautan baharu. | This link has expired or was already used. Ask for a new link. |
| btn.tryDemo | Cuba demo | Try demo |
| btn.agree / btn.decline | Setuju / Tidak setuju | Agree / Don't agree |
| btn.save / btn.back / btn.edit / btn.delete / btn.add / btn.cancel | Simpan / Kembali / Edit / Padam / Tambah / Batal | Save / Back / Edit / Delete / Add / Cancel |
| *New (ISS-018), draft wording:* | | |
| msg.noMatch | Tiada padanan | No match |
| msg.noReceiptsYet | Belum ada resit disimpan | No receipts saved yet |
| msg.fileNotAccepted | Fail tidak diterima. Pilih gambar lain. | File not accepted. Choose another photo. |
| msg.sessionExpired | Sila log masuk semula. Butiran anda disimpan. | Please log in again. Your details are kept. |
| msg.loginWrong | Butiran log masuk salah | Wrong login details |
| msg.couldNotLoad | Tidak dapat dimuatkan | Could not load |
| msg.changedElsewhere | Rekod ini telah diubah di tempat lain. Sila semak semula. | This record was changed elsewhere. Please check again. |
| msg.discardConfirm | Buang butiran yang diisi? | Discard the details you entered? |
| msg.declined | Anda belum bersetuju. Rekod sebenar tidak boleh disimpan. | You have not agreed. Real records cannot be saved. |
| btn.readNoticeAgain | Baca notis semula | Read the notice again |
| msg.nothingRecorded | Tiada rekod untuk tempoh ini | Nothing recorded for this period |
| msg.noDesserts | Belum ada pencuci mulut disimpan | No saved desserts yet |
| btn.addDessert | Tambah pencuci mulut | Add dessert |
| msg.confirmDeleteDessert | Padam pencuci mulut ini? Jualan lama tidak berubah. | Delete this dessert? Old sales stay the same. |
| hint.checkDate | Tukar jika tarikh resit bukan hari ini | Change if the receipt date is not today |
| hint.keepPaper | Simpan resit kertas asal juga | Keep the paper original too |
| label.incomplete / chip.incomplete | Belum lengkap | Incomplete |
| label.noSupplier / label.noTotal | Tiada pembekal / Tiada jumlah | No supplier / No total |
| tab.today / tab.thisWeek / tab.thisMonth | Hari ini / Minggu ini / Bulan ini | Today / This week / This month |
| err.required | Wajib diisi | Required |
| err.totalRequired | Masukkan jumlah atau ambil gambar | Enter a total or take a photo |
| err.money | Masukkan amaun seperti 12.50 | Enter an amount like 12.50 |
| err.quantity | Kuantiti mesti 1 atau lebih | Quantity must be 1 or more |
| err.discountTooHigh | Diskaun melebihi jumlah | Discount is more than the total |
| err.dateFuture | Tarikh tidak boleh selepas hari ini | Date cannot be after today |
| err.email | Format e-mel tidak betul | Email format is not right |
| err.tooLong | Terlalu panjang | Too long |
| err.dessertExists | Nama ini sudah ada | This name already exists |
| err.mixedHasDaily | Hari ini sudah ada Jumlah harian. Padam jumlah hari ini dahulu. | Today already has a daily total. Delete it first. |
| err.mixedHasItems | Hari ini sudah ada jualan item. Padam jualan item hari ini dahulu. | Today already has item sales. Delete them first. |
| banner.demo | Mod demo: data rekaan. Jangan muat naik resit peribadi. | Demo mode: made-up data. Do not upload personal receipts. |
| btn.resetDemo | Set semula demo | Reset demo |

"Tidak boleh dikembalikan" may be added to delete prompts (recovery is truly impossible in this design). Never use "untung" or "profit".

### 13.4 Privacy notice v2 (current; `notice_version = 2`)

The notice must be shown in full on S02 and S13, with the **Setuju / Tidak setuju** buttons on S02. No real data can be saved until she taps Setuju (REQ-003, enforced by `has_current_consent()`). AI is a **second, separate** agreement (FEAT-021), asked the first time she uses "Ekstrak resit". She can say no to AI and still use the app.

All placeholders filled on 2 Dec 2026 (team name, ILMU provider). No email address is shown; contact and deletion requests go through the in-app request button (FEAT-022). ILMU's retention terms are unconfirmed, and the notice says so honestly (see §13.4.1).

#### BM (default)

**Notis privasi ResitKu** (versi 2)

*ResitKu ialah prototaip untuk Ilmucode Jom Bina Hackathon. Pengekstrakan gambar resit dilakukan oleh model ILMU oleh YTL AI Labs.*

**1. Siapa kami**
ResitKu dibina oleh pasukan pelajar ResitKu untuk Ilmucode Jom Bina Hackathon. Kami bertanggungjawab ke atas data anda dalam aplikasi ini. Untuk sebarang permintaan, gunakan butang **Minta padam semua data** di **Privasi**, atau hubungi ahli pasukan yang memperkenalkan aplikasi ini kepada anda.

**2. Data yang disimpan**
- E-mel log masuk anda
- Resit pembekal yang anda simpan: gambar resit, tarikh, nama pembekal, jumlah, cukai dan kategori
- Rekod jualan dan senarai pencuci mulut anda
- Nama perniagaan (jika anda isi, untuk resit jualan)
- Pilihan persetujuan anda (notis ini dan kebenaran AI) dan tarikhnya
- Rekod penggunaan AI: masa, berjaya atau gagal, tempoh. **Tiada gambar atau teks resit disimpan dalam rekod ini.**

Kami tidak meminta No. IC, TIN, alamat, butiran bank atau butiran pembeli.

**3. Siapa yang memproses data anda**

| Siapa | Apa yang mereka lakukan | Data yang mereka terima |
|---|---|---|
| Pasukan ResitKu | Membina dan menjaga aplikasi. Boleh mengakses data hanya untuk membaiki masalah teknikal | Semua data di atas, hanya bila perlu |
| Supabase (pelayan di Singapura) | Menyimpan akaun, rekod dan gambar resit anda | Semua data di atas |
| Model ILMU oleh YTL AI Labs (api.ilmu.ai) | **Mengekstrak** butiran resit (pembekal, tarikh, jumlah, cukai) daripada gambar, **hanya jika anda benarkan AI** | Hanya gambar resit yang anda pilih untuk diekstrak |
| Amazon Web Services (AWS, Singapura) | Menghantar halaman aplikasi, dan menghantar gambar yang anda pilih kepada model ILMU untuk diekstrak | Alamat IP dan maklumat pelayar biasa; gambar yang anda pilih hanya semasa diproses (tidak disimpan) |

**4. AI (Ekstrak resit)**
- Gambar dihantar kepada ILMU **hanya selepas anda tekan "Ya"** pada soalan kebenaran AI.
- AI hanya **mencadangkan** butiran. Anda semak dan tekan Simpan sendiri. AI tidak menyimpan, mengubah atau memadam rekod anda.
- Anda boleh tarik balik kebenaran AI pada bila-bila masa di **Privasi**. Selepas itu, tiada gambar dihantar kepada AI.
- **Kami belum dapat mengesahkan** berapa lama YTL AI Labs menyimpan gambar yang dihantar, atau sama ada ia digunakan untuk tujuan lain. Penggunaan ILMU tertakluk kepada terma YTL AI Labs. Jika anda tidak mahu gambar dihantar, pilih **Tidak**. Aplikasi tetap berfungsi sepenuhnya tanpa AI.
- **Pilih resit yang tidak sensitif sahaja untuk diekstrak.** Elakkan resit yang menunjukkan nama penuh, nombor telefon, alamat, No. IC atau butiran bank. Untuk resit seperti itu, pilih **Tidak, isi sendiri**.
- Sebelum dihantar, gambar dikecilkan dan **maklumat tersembunyi dalam fail gambar (seperti lokasi GPS dan model telefon) dibuang**.

**5. Pilihan dan hak anda**
- Anda boleh padam mana-mana resit atau jualan pada bila-bila masa. Gambar resit dipadam bersama.
- Untuk padam akaun dan semua data, tekan **Minta padam semua data** di **Privasi**. Pasukan akan memadam akaun, rekod dan gambar anda dalam masa 7 hari.
- Anda boleh baca notis ini semula di **Privasi**.

**6. Penting**
- Aplikasi ini **bukan** perkhidmatan e-Invois dan **bukan** nasihat cukai. Untuk soalan cukai, hubungi LHDN atau penasihat cukai.
- Simpan resit kertas asal anda.

Dengan menekan **Setuju**, anda bersetuju data anda disimpan dan diproses seperti di atas. Kebenaran AI akan ditanya secara berasingan.

#### EN

**ResitKu privacy notice** (version 2)

*ResitKu is a prototype for the Ilmucode Jom Bina Hackathon. Receipt photo extraction is done by the ILMU model by YTL AI Labs.*

**1. Who we are**
ResitKu is built by the ResitKu student team for the Ilmucode Jom Bina Hackathon. We are responsible for your data in this app. For any request, use the **Request deletion of all data** button in **Privacy**, or contact the team member who introduced this app to you.

**2. What we store**
- Your login email
- Supplier receipts you save: receipt photo, date, supplier name, total, tax and category
- Your sales records and dessert list
- Business name (if you enter it, for sales resits)
- Your consent choices (this notice and AI permission) and their dates
- AI usage records: time, success or failure, duration. **No photo or receipt text is kept in these records.**

We never ask for IC number, TIN, address, bank details or buyer details.

**3. Who processes your data**

| Who | What they do | Data they receive |
|---|---|---|
| ResitKu team | Builds and maintains the app. Accesses data only to fix technical problems | All of the above, only when needed |
| Supabase (servers in Singapore) | Stores your account, records and receipt photos | All of the above |
| ILMU model by YTL AI Labs (api.ilmu.ai) | **Extracts** receipt details (supplier, date, total, tax) from a photo, **only if you allow AI** | Only the receipt photo you choose to extract |
| Amazon Web Services (AWS, Singapore) | Delivers the app's pages, and passes the photo you choose to the ILMU model for extraction | Your IP address and normal browser information; the photo you choose only while it is processed (not stored) |

**4. AI (Extract receipt)**
- A photo is sent to ILMU **only after you tap "Yes"** on the AI permission question.
- AI only **suggests** details. You check them and tap Save yourself. AI never saves, changes or deletes your records.
- You can withdraw AI permission at any time in **Privacy**. After that, no photos are sent to AI.
- **We have not been able to confirm** how long YTL AI Labs keeps photos sent to it, or whether they are used for other purposes. Use of ILMU is subject to YTL AI Labs' terms. If you do not want photos sent, choose **No**. The app works fully without AI.
- **Only extract receipts that are not sensitive.** Avoid receipts that show a full name, phone number, address, IC number or bank details. For those, choose **No, I'll type it**.
- Before sending, the photo is made smaller and **hidden file information (such as GPS location and phone model) is removed**.

**5. Your choices and rights**
- You can delete any receipt or sale at any time. The receipt photo is deleted with it.
- To delete your account and all data, tap **Request deletion of all data** in **Privacy**. The team will delete your account, records and photos within 7 days.
- You can read this notice again in **Privacy**.

**6. Important**
- This app is **not** an e-Invoice service and **not** tax advice. For tax questions, contact LHDN or a tax adviser.
- Keep your paper receipts.

By tapping **Agree**, you agree that your data is stored and processed as described above. AI permission is asked separately.

#### AI permission prompt (S14, `msg.aiConsentPrompt`)
- **BM:** "**Ekstrak resit dengan AI?** Gambar resit ini akan dihantar kepada ILMU oleh YTL AI Labs untuk mengekstrak pembekal, tarikh dan jumlah. Anda akan semak dulu sebelum simpan. Tiada gambar dihantar jika anda pilih Tidak. **Jangan ekstrak resit yang menunjukkan nama penuh, nombor telefon, alamat atau butiran bank.** Anda boleh ubah pilihan ini di Privasi." Buttons: **Ya, benarkan** / **Tidak, isi sendiri**.
- **EN:** "**Extract this receipt with AI?** This receipt photo will be sent to ILMU by YTL AI Labs to extract the supplier, date and total. You check everything before saving. No photo is sent if you choose No. **Do not extract receipts that show a full name, phone number, address or bank details.** You can change this in Privacy." Buttons: **Yes, allow** / **No, I'll type it**.

#### AI permission state text (S13, `hint.aiPermission`, added 4 Dec, CL-022)
- **BM:** "Jika AI dibenarkan, gambar resit yang anda ambil dihantar kepada ILMU oleh YTL AI Labs untuk membaca pembekal, tarikh dan jumlah. Anda semak setiap butiran sebelum simpan. Jika tidak dibenarkan, tiada gambar dihantar dan anda isi resit sendiri. **Jangan guna AI untuk resit yang menunjukkan nama penuh, nombor telefon, alamat atau butiran bank.**"
- **EN:** "When AI is allowed, the receipt photos you take are sent to ILMU by YTL AI Labs to read the supplier, date and total. You check every field before saving. When it is not allowed, no photo is sent and you type receipts yourself. **Do not use AI for receipts that show a full name, phone number, address or bank details.**"
- This is not the notice; changing it does not raise `notice_version`. S14 keeps `msg.aiConsentPrompt`.

#### Rules
- The notice must not claim "only your account can see your records" until TEST-032 passes on the production project (it passed locally on 2 Dec).
- Any change to this text → increase `notice_version` and she agrees again.
- Section 3 must list every service that receives her data. Adding a new service means a new notice version.

---

#### 13.4.1 Safety measures for AI extraction (required)

ILMU's retention and training-use terms are not confirmed, so the build follows the safest setup:

1. **Off by default; her choice.** No photo is sent until she taps "Ya, benarkan" (separate AI consent, checked again on the server). "Tidak" is remembered, and the app works fully without AI.
2. **Send the least possible.** Only the one photo she chose, compressed (≤ 1600 px, ≤ 600 KB). No email, name, user ID or other records go to ILMU. The prompt asks only for supplier, date, total, tax and category.
3. **Strip hidden file data.** The photo is re-encoded through a canvas (FUNC-006), which removes EXIF metadata (GPS location, phone model, time). Add a unit test: a JPEG with EXIF GPS in → output with no EXIF (`FF E1` APP1 segment absent).
4. **Nothing kept by us beyond the record.** The function stores no image and no AI reply. Usage rows hold only time, ok/fail and duration.
5. **Key never exposed.** The ILMU key lives only in Supabase secrets and the git-ignored local `.env` (REQ-056, TEST-056).
6. **Limits and a kill switch.** 50 calls a day for the real user, 5 per demo user; `AI_ENABLED=false` stops all calls at once without redeploying the web app.
7. **Demo safety.** The demo banner says not to upload personal receipts; judges get the made-up sample receipt to try.
8. **Honest notice.** The notice names ILMU by YTL AI Labs, says what is sent, and says plainly that retention is unconfirmed.
9. **Sensitive-receipt advice.** The notice and the AI prompt both tell her to extract only non-sensitive receipts. S14 also shows the short hint `hint.aiSensitive` under the photo: "Hanya ekstrak resit yang tidak sensitif" / "Only extract non-sensitive receipts". Asking YTL AI Labs about retention is optional and can happen later; if they reply, update §4 of the notice with a new `notice_version`.
10. **No public email.** No email address appears in the app, the notice or the repo. Requests go through FEAT-022 (in-app deletion request) or the team member she already knows.

---

## 14. Dependencies

| Type | Item | Status |
|---|---|---|
| Human | GATE-A approval, decisions in §16 | Done 2 Dec 2026 |
| Human | Her answers (ISS list) via Ming Yau | Pending |
| Human | Someone reads the competition Terms | Pending |
| Service | Supabase project (free tier), AWS account (Amplify, Lambda, Secrets Manager; §8.9), GitHub repo | GitHub repo pushed 3 Dec; Supabase and AWS not created yet |
| Library | `@supabase/supabase-js` v2, `react`, `react-router-dom`, `idb-keyval`, `vitest` | — |
| Tool | ILMUcode credit (all three team members have it, #150) | Available |
| Asset | Made-up sample receipt image for demo | To create |
| Device | Her real phone and browser for TEST-039 | Unknown (ISS-005) |

## 15. Technical constraints

- Deadline: plan for **8 Dec 2026, 11:59am MYT**; link live until 14 Dec [Unverified, ISS-002]. About 6 days from this document.
- Free tiers: Supabase free projects pause after a week of inactivity. Keep the project active through 14 Dec (ISS-029).
- iOS Safari: `capture` attribute behaviour varies; the gallery must also work. Some iPhone files are HEIC; if `createImageBitmap` fails, show `msg.fileNotAccepted` (do not add a HEIC library in v1).
- `crypto.randomUUID()` needs HTTPS or localhost.
- No offline mode, no service worker in v1 (avoids stale-cache bugs).
- No third-party analytics or tracking scripts. AI only through the `read-receipt` Edge Function (§8.8).

## 16. Error-handling expectations

| Situation | User sees | System behaviour | REQ | TEST |
|---|---|---|---|---|
| No signal / timeout on save | `msg.notSaved` + retry | Form + photo kept; same id reused | 027–029 | 012, 028, 029 |
| Double tap Save | Button disabled, `msg.saving` | One request | 028 | 013 |
| Bad file | `msg.fileNotAccepted` | Nothing kept | 050 | 014 |
| No photo, no total | `err.totalRequired` at total | Not sent | 004 | 009 |
| Duplicate | S06 | Nothing overwritten | 010 | 011 |
| Delete partly fails | `msg.notDeleted` | Retry completes | 014 | 020 |
| Session expired | `msg.sessionExpired` → login | Draft kept (FUNC-029) | 043 | 035 |
| Edited elsewhere | `msg.changedElsewhere` | Reload, no overwrite | 013 | 038 |
| Mixed sales methods | `err.mixedHas…` | DB refuses | 019 | 027 |
| List/totals fail | `msg.couldNotLoad` + retry | No totals shown | 026 | — |
| No consent | S02 or declined screen | DB refuses writes | 003 | 003, 049 |
| Unknown error | `msg.notSaved` / `msg.couldNotLoad` | `console.error` with code | — | — |

---

## 17. Acceptance criteria (tests)

TEST-001…048 = original TC-001…048 (same numbers). TEST-049+ are new. Run results are recorded in `progress_log.md` with date, device and evidence.

| ID | Feature | Precondition | Action | Expected |
|---|---|---|---|---|
| TEST-001 | FEAT-001 | Account exists | Correct login | S03 shows counts or "Belum rekod hari ini" |
| TEST-002 | FEAT-001 | Account exists | Wrong password | `msg.loginWrong`; no data |
| TEST-003 | FEAT-002 | New account | Log in; decline | Notice shown; after decline no record can be saved |
| TEST-004 | FEAT-001 | Logged in on phone | Close/reopen browser | Still logged in; notice not shown again |
| TEST-005 | FEAT-005 | Consent given | Photo + total, Save | `msg.receiptSaved` only after save; after reload it is in Find with photo |
| TEST-006 | FEAT-005, 012 | — | Photo, no total | Saved, tagged no total; Records "1 resit tiada jumlah, tidak dikira"; expenses unchanged |
| TEST-007 | FEAT-005, 012 | — | Photo + total, no supplier | Incomplete; total counted in expenses |
| TEST-008 | FEAT-005 | — | No photo, RM20.00 | Saved; counted |
| TEST-009 | FEAT-005 | — | No photo, no total | Refused at total field; nothing saved |
| TEST-010 | FEAT-004 | Preview shown | Ambil semula | Picker reopens; first photo not saved |
| TEST-011 | FEAT-006 | Receipt X saved | Same supplier/date/total | Warning shows X; Buka saves nothing; Simpan juga saves second; X unchanged |
| TEST-012 | FEAT-005 | — | Data off, Save, data on, retry | `msg.notSaved` first, form + photo kept; exactly one receipt after |
| TEST-013 | FEAT-005 | — | Double tap Save | One receipt |
| TEST-014 | FEAT-004 | Laptop | Non-image / >20MB | `msg.fileNotAccepted`; nothing saved |
| TEST-015 | FEAT-007, 008 | Receipts exist | Search supplier | Matches; open and zoom on phone and laptop |
| TEST-016 | FEAT-007 | Receipts exist | Pick date | That date's receipts |
| TEST-017 | FEAT-007 | Receipts exist | Unknown supplier | `msg.noMatch` |
| TEST-018 | FEAT-008 | No-total receipt | Add total | Still one receipt; in expenses; no-total count drops |
| TEST-019 | FEAT-008 | Receipt with photo | Delete, confirm | `msg.deleted` after both gone; not in Find; old photo URL fails; others unchanged |
| TEST-020 | FEAT-008 | Receipt with photo | Cut connection during delete | `msg.notDeleted`; retry finishes; no early "Dipadam" |
| TEST-021 | FEAT-008 | Receipt | Delete, cancel | Nothing changes |
| TEST-022 | FEAT-009 | Dessert saved | Tap, qty 2, Save | Price filled; total = 2 × price; `msg.saleSaved`; counts update |
| TEST-023 | FEAT-011 | Sale at RM5.00 | Change price to RM6.00 | Old sale RM5.00 |
| TEST-024 | FEAT-009 | Item RM10.00 | Discount RM12.00 | `err.discountTooHigh` |
| TEST-025 | FEAT-009 | — | Quantity 0 | `err.quantity` |
| TEST-026 | FEAT-010 | No sales today | Daily RM50.00 | Saved; Records shows it (P3) |
| TEST-027 | FEAT-010 | Item sale today | Try daily total | Refused; nothing saved (P3) |
| TEST-028 | FEAT-009 | Form filled | Data off, Save, on, retry | `msg.notSaved`; one sale after |
| TEST-029 | FEAT-009 | Slow connection | Save times out, retry | One sale only |
| TEST-030 | FEAT-012 | New account | Open Records | `msg.nothingRecorded`; no sample numbers |
| TEST-031 | FEAT-012 | 2 sales, 2 receipts with total, 1 without | Today | Correct totals; net label; "1 resit tiada jumlah…"; no "profit" |
| TEST-032 | MOD-010 | Accounts A, B | B requests A's receipt id and photo path | Refused; nothing returned |
| TEST-033 | FEAT-011 | Sales use dessert | Delete dessert | Old sales keep name/price |
| TEST-034 | FEAT-020 | — | — | **Replaced**: no supplier deletion in v1 (ISS-011). Check that old receipts keep supplier name after many new suppliers |
| TEST-035 | REQ-043 | Form half filled | Session ends, Save | Log in again; draft restored |
| TEST-036 | FEAT-005 | — | Manual: supplier, date, total | Saved; no TIN or bank fields |
| TEST-037 | All | — | Inspect every form | No TIN, IC, buyer, address, bank fields |
| TEST-038 | FEAT-008 | Same receipt in 2 tabs | Edit both | Second save gets `msg.changedElsewhere` |
| TEST-039 | All | Her phone + laptop | Run 005, 015, 022 | Camera on phone, picker on laptop; same results |
| TEST-040 | FEAT-016 | — | Switch BM/EN | All labels switch (P3) |
| TEST-041 | FEAT-021 | AI consent `none`/declined | Take a photo, choose Tidak | Photo not sent (no function call in network log); manual form |
| TEST-042 | FEAT-018 | AI consent given | Function times out / returns error | Manual form; photo kept; fields blank; `msg.aiFailed` |
| TEST-043 | FEAT-018 | AI consent given | AI returns suggestions | Nothing saved until Simpan; unread fields blank; "Sila semak" tags shown |
| TEST-044 | FEAT-021 | AI consent given | Withdraw on Privasi | Next photo goes to manual; function refuses the call if forced |
| **TEST-056** | REQ-056 | Production build | Search `dist/` and the repo (all tracked files and history) for secrets: the ILMU key value or its prefix, any service-role JWT (`"role":"service_role"`), `SUPABASE_SERVICE_ROLE_KEY=` with a value. (The public URL `api.ilmu.ai` is allowed: the privacy notice must name it; reworded 3 Dec, ISS-044) | Not found |
| **TEST-057** | FEAT-018 | 20 made-up/redacted receipts | Run AI on each | Total correct ≥ 16/20; every suggestion tagged "Sila semak" |
| **TEST-058** | REQ-057 | Demo user | 6 reads | 6th returns `LIMIT`; manual still works |
| **TEST-059** | FEAT-018 | Receipt with mixed BM/EN, faded corner | Run AI | Supplier kept as printed; unreadable fields blank, not guessed |
| TEST-045 | All | No AI exists | Run core tests | All pass (trivially true in v1; keep for record) |
| TEST-046 | FEAT-015 | Demo | Browse | Only made-up data; banner visible; real data unreachable |
| TEST-047 | FEAT-015 | Judge changed data | Reset | Made-up data restored; real data unchanged |
| TEST-048 | FEAT-017 | Saved sale | Buat Resit | (P3) Shows fields + "Resit ini bukan e-Invois"; share/download; no public link |
| **TEST-049** | MOD-010 | Account without consent | Insert receipt via API directly | Refused by database |
| **TEST-050** | FEAT-006 | "Kedai Ali" saved | New "kedai  ali " same date/total | Duplicate warning shows |
| **TEST-051** | FEAT-005 | — | Set date tomorrow | `err.dateFuture` |
| **TEST-052** | FEAT-015 | Two demo browsers | Add receipt in one | Not visible in the other |
| **TEST-053** | FUNC-026 | — | 0.10 + 0.20 receipts | Expenses RM0.30 exactly |
| **TEST-054** | FEAT-003 | Old-dated receipt saved today | Open Home | Counted in today's count; in Records under its receipt date |
| **TEST-055** | FEAT-007 | Photo-only receipts | Tap "Belum lengkap" | Only incomplete receipts listed |
| **TEST-060** | MOD-010, FEAT-017 | Users A, B; A has a sale | Call `assign_resit_no(A's sale)` with no login, and as B | Both refused; A's sale unchanged (no resit number, same version) |
| **TEST-061** | REQ-003 | Logged-in account with no current consent | Upload a photo to `receipt-photos/{uid}/x.jpg`; save a business name | Both refused by the database |
| **TEST-062** | REQ-057 | Demo user, AI on (mock) | Send 10 AI requests at the same time | Exactly 5 reach the provider adapter; 5 return `LIMIT`; 10 `ai_usage` rows, none left `PENDING` |
| **TEST-063** | REQ-051 | Server that never answers (mocked client or blocked network) | Save, delete, open Records, open Find, start the demo | Each ends within 20 s with `msg.notSaved` / `msg.notDeleted` / `msg.couldNotLoad`; no endless spinner; form kept |
| **TEST-064** | REQ-014, REQ-027 | Receipt and sale exist | Delete; the confirming select fails (connection drops after the delete) | `msg.notDeleted`, never `msg.deleted` |

**Project-level acceptance:** all P1 REQs implemented; GATE-B tests pass on her real phone; she uses it for real; OBJ-1 to OBJ-4 observed; submission items in OBJ-6 done.

---

## 18. ID registry

| Prefix | Range used | Next free | Notes |
|---|---|---|---|
| REQ | REQ-001 – REQ-063 | REQ-064 | 001–043 functional, 044–057 non-functional |
| ISS | ISS-001 – ISS-045 | ISS-046 | Full list in `progress_log.md` |
| MOD | MOD-001 – MOD-012 | MOD-013 | |
| FEAT | FEAT-001 – FEAT-030 | FEAT-031 | |
| FUNC | FUNC-001 – FUNC-037 | FUNC-038 | |
| TASK | TASK-001 – TASK-057 | TASK-058 | In `working_list.md` |
| TEST | TEST-001 – TEST-064 | TEST-065 | 001–048 = original TC-001–048 |
| FQ | FQ-001 – FQ-093 | FQ-094 | Fix-queue items, in `progress_log.md` §4a |
| CL | CL-001 – CL-024 | CL-025 | Change log, `progress_log.md` §9 |
| OBJ | OBJ-1 – OBJ-6 | OBJ-7 | |
| GATE | GATE-A – GATE-C | GATE-D | |
| DF | DF-1 – DF-7 | DF-8 | |

Kept from the original (do not renumber): UC-001–015, BR-01–30, S01–S15, M1–M12, TC-001–048. S16 (Account) added 4 Dec, CL-022. S17 (Forgot password) and S18 (New password) added 4 Dec, CL-023. S19 (Sign up) added 4 Dec, CL-024.

**Rules:** IDs are never reused or renumbered. A dropped item keeps its ID with status "Dropped". New IDs are requested through `progress_log.md` (Change requests) and take the next free number above.

---

## 19. Important implementation notes

1. **GATE-A passed on 2 Dec 2026.** Build tasks start in `working_list.md` order as their dependencies are done.
2. **Truthful UI is the core value.** Never show "saved"/"deleted" from an optimistic update. Show it only after the confirming select (FUNC-007, 013, 017).
3. **Client-generated UUIDs are how retries stay safe.** Generate once per form, reuse on retry, regenerate only after success.
4. **Money is integer sen everywhere.** No floats in storage or sums.
5. **All text through `t()`.** No hard-coded BM or EN strings in components.
6. **Enforce rules in the database too** (consent, ownership, money ≥ 0, sales-method rule). The UI check is for friendliness; the database check is for truth.
7. **Do not add** fields for TIN, IC, buyer, address or bank details; analytics; offline mode; e-Invoice wording; "profit"/"untung". (AI is in v1 only as specified in §8.8; it only suggests.)
13. **Errors are never "success".** Any error from a confirming read (FUNC-007/013/017/020) is a failure, never "row gone" or "saved". Database and cost controls fail closed: when a limit or consent check cannot be read, refuse (FQ-048, FQ-050).
8. **Do not use her real data in the demo or in tests.** Use made-up data until GATE-B passes, and never put her receipts in the repo.
9. **Never commit** `.env`, service-role keys, or real photos.
10. **Scope:** build only tasks assigned in `working_list.md`. Anything extra goes to `progress_log.md` as a change request first.
11. **Reporting:** after each task, add a report in `progress_log.md` (template in `working_list.md` §0).
12. **When the spec is unclear:** log an ISS and wait for a decision before implementing.
