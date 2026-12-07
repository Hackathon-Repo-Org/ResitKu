<div align="center">

# ResitKu

**Resit & catatan perniagaan kecil anda**<br>
Receipts and sales records for home food sellers, right from the phone.

[![Live app](https://img.shields.io/badge/Live%20app-Open%20ResitKu-1f7a5a?style=for-the-badge)](https://main.d3uub3i71kzxom.amplifyapp.com)

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth-3ECF8E?logo=supabase&logoColor=white)
![AWS](https://img.shields.io/badge/AWS-Amplify%20%2B%20Lambda-FF9900?logo=amazonaws&logoColor=white)
![AI](https://img.shields.io/badge/AI-ILMU%20by%20YTL%20AI%20Labs-6B4FBB)
![Tests](https://img.shields.io/badge/tests-300%20unit%20%2B%2045%20database-brightgreen)

**Live:** https://main.d3uub3i71kzxom.amplifyapp.com &nbsp;·&nbsp; Tap **Cuba demo** to try it instantly with made-up data. No sign-up needed.

*Built for the Ilmucode Jom Bina Hackathon 2026.*

</div>

---

## Table of contents

1. [The problem](#the-problem)
2. [Our solution](#our-solution)
3. [Try it in 60 seconds](#try-it-in-60-seconds)
4. [User flow](#user-flow)
5. [Features](#features)
6. [AI receipt reading](#ai-receipt-reading)
7. [Privacy and security](#privacy-and-security)
8. [Architecture](#architecture)
9. [Engineering quality](#engineering-quality)
10. [Run it locally](#run-it-locally)
11. [Deployment](#deployment)
12. [Project structure](#project-structure)
13. [Limitations and roadmap](#limitations-and-roadmap)

---

## The problem

Thousands of home food and dessert sellers in Malaysia run a real business from their kitchen: kuih, cakes, cookies for Raya, frozen food, catering. Most of them keep their records the same way:

- **Supplier receipts** are thermal paper that fades within months, or get lost.
- **Sales** are written in a notebook, or scattered across WhatsApp chats.
- **"How much did I spend on ingredients this week?"** has no quick answer.

Accounting apps exist, but they are built for registered companies, ask for details a home seller does not have, and take too long to use while cooking and selling.

## Our solution

ResitKu is a **mobile-first web app** that does three things well, in Bahasa Melayu or English:

1. **Keep every supplier receipt**: snap a photo, optionally let AI read it, check, save.
2. **Record sales in seconds**: tap the desserts sold, or type one daily total.
3. **Show the numbers honestly**: today's, this week's and this month's sales and spending at a glance.

There is nothing to install: it runs in the phone's browser.

## Try it in 60 seconds

1. Open **https://main.d3uub3i71kzxom.amplifyapp.com** on your phone.
2. Tap **Cuba demo**. You get a private demo account with 10 receipts and 12 sales.
3. Tap **Ambil Gambar Resit**, photograph any simple receipt, and allow AI to read it. Check the suggestions, then **Simpan**.
4. Tap **Jual** → tap a dessert → **Simpan** → **Buat Resit** to see the sales resit.
5. Open **Rekod** for the week's totals, best sellers and spending by category.
6. **Set semula demo** puts the demo data back to the start at any time.

## User flow

```mermaid
flowchart TD
    A([Open ResitKu]) --> B{Logged in?}
    B -- No --> W[Welcome page<br/>who it is for, how it helps]
    W --> D1[Cuba demo<br/>anonymous, made-up data]
    W --> S1[Sign up]
    W --> L1[Log in]
    L1 -. forgot .-> FP[Reset password]
    D1 --> C
    S1 --> C
    L1 --> C
    B -- Yes --> C{Privacy notice<br/>accepted?}
    C -- No --> N[Read notice] --> NA{Setuju?}
    NA -- No --> X[Declined screen<br/>no data stored]
    NA -- Yes --> H
    C -- Yes --> H[Home<br/>today's count + first-run tour]

    H --> R1[Ambil Gambar Resit]
    H --> SL[Jual]
    H --> FD[Cari resit]
    H --> RC[Rekod]
    H --> PV[Privasi / Akaun]

    R1 --> RF[[Receipt flow<br/>see AI receipt reading]]
    SL --> SL2[Tap desserts or<br/>enter daily total] --> SL3[Simpan] --> SL4[Buat Resit<br/>share R-0001 image]
    FD --> FD2[Search / filter / sort] --> FD3[View photo] --> FD4[Edit or Padam]
    RC --> RC2[Today / week / month<br/>best sellers, categories] --> RC3[Export CSV]
    PV --> PV2[AI on/off, language,<br/>business name, delete my data]
```

## Features

### Receipts
| Feature | Details |
|---|---|
| Photo capture | Camera or gallery. The image is compressed in the browser (longest side 1600 px) and **EXIF data such as GPS location is stripped** before upload. |
| AI suggestions | Optional reading of supplier, date, total, tax and category (see [AI receipt reading](#ai-receipt-reading)). |
| Manual entry | Every field can be typed by hand; AI is never required. |
| Duplicate warning | Warns when a receipt with the same supplier, date and total already exists. |
| Find | Search by supplier or date, filter by category and amount range, sort by newest or amount. |
| View, edit, delete | Zoomable photo, edit with conflict detection, delete removes the record **and** its photo. |

### Sales
| Feature | Details |
|---|---|
| Quick sale | Tap saved desserts to build a sale; prices come from the dessert list. |
| Daily total mode | One amount per day for sellers who do not track each item. |
| Dessert list | Names and usual prices. Editing a price never changes past sales. |
| Sales resit | A numbered resit image (R-0001, R-0002, …) with the business name, ready to share or download. |

### Records
| Feature | Details |
|---|---|
| Today / week / month | Sales, spending, and "sales minus spending" (deliberately not called "profit"). |
| Earlier periods | Step back through previous weeks and months. |
| Best sellers | Top items by quantity and amount. |
| Spending by category | Ingredients, packaging, equipment and more. |
| CSV export | One month of records as a spreadsheet-friendly CSV. |

### Account and onboarding
| Feature | Details |
|---|---|
| Welcome page | Explains who ResitKu is for before anyone signs up. |
| Guide and tour | A step-by-step guide page and a short first-run tour. |
| Sign up, log in, reset password | Email and password, plus an anonymous, isolated judge demo. |
| Bilingual | Every screen in Bahasa Melayu and English, switchable anywhere. |
| Responsive | Phone-first; on desktop a sidebar and split views appear. |

## AI receipt reading

The AI reads a receipt photo and **suggests** the supplier, date, total, tax and category. It runs on **ILMU (`ilmu-vision-v1.3`) by YTL AI Labs**, a Malaysian model.

**Design rules:**
- **AI suggests, the user decides.** Every AI value is labelled *Sila semak* (please check). Nothing is saved until the user taps Simpan. AI never edits or deletes records.
- **Off until allowed.** Photos are sent only after explicit permission, which can be withdrawn at any time in Privasi. The server checks that permission again on every call.
- **Fails gracefully.** On a timeout, an unclear photo or the daily limit, the app falls back to manual entry and keeps the photo.

**Receipt flow:**

```mermaid
flowchart TD
    P[Take or choose photo] --> Q[Compress to 1600 px<br/>strip EXIF / GPS]
    Q --> AIq{AI allowed?}
    AIq -- "Not yet" --> ASK{Allow AI for<br/>this receipt?}
    ASK -- "No, I'll type it" --> M
    ASK -- Yes --> G
    AIq -- Yes --> G[Send to AI gateway]
    G --> V{Login valid, consent on,<br/>under daily limit?}
    V -- No --> M[Manual form<br/>photo kept]
    V -- Yes --> I[ILMU reads image]
    I --> OK{Clear answer<br/>within 20 s?}
    OK -- No --> M
    OK -- Yes --> F[Form pre-filled<br/>every field marked Sila semak]
    F --> U[User checks and edits]
    M --> U
    U --> DUP{Same supplier, date<br/>and total exists?}
    DUP -- Yes --> W2[Warning: save anyway or go back]
    DUP -- No --> SV[Simpan]
    W2 --> SV
    SV --> SC{Server confirmed?}
    SC -- Yes --> DONE([Resit disimpan])
    SC -- "No / offline" --> RT[Try again<br/>same id, no duplicate]
    RT --> SV
```

**Gateway pipeline:**

```mermaid
sequenceDiagram
    participant B as Browser
    participant L as AWS Lambda gateway
    participant S as Supabase
    participant I as ILMU (YTL AI Labs)
    B->>B: Re-encode photo (max 600 KB)
    B->>L: POST image + user JWT
    L->>S: Verify JWT, check AI consent
    L->>S: Reserve call (advisory lock, daily limit)
    alt allowed
        L->>I: Vision request (base64 image)
        I-->>L: JSON answer
        L->>L: Parse + normalise (sen, MYT date)
        L->>S: Log status + duration only
        L-->>B: Suggestions
    else limit reached / no consent / timeout
        L-->>B: Error code, app falls back to manual
    end
```

| Control | Value |
|---|---|
| Daily limit | 50 reads per user per Malaysia-time day; 5 reads per demo account |
| Limit enforcement | Server-side, with a Postgres advisory lock so parallel calls cannot exceed it |
| Timeouts | 20 s to ILMU, 25 s hard stop in the browser |
| Logging | One line per request: id, status, error code, duration. No image, no receipt text, no keys |
| Kill switch | Turning the Lambda off stops all AI calls immediately; the app keeps working |
| Accuracy (20-receipt test set) | Supplier 19/20 · date 20/20 · total 20/20 |

## Privacy and security

| Principle | How it is enforced |
|---|---|
| Your data is yours only | **Row-level security on every table**. Every query is limited to the logged-in user's rows. |
| Private photos | A private storage bucket with per-user folders. Photos are shown through short-lived signed links, and deleting a receipt deletes its photo. |
| Minimum data | No fields for IC number, TIN, address, bank or buyer details, by design. |
| Informed consent | A versioned privacy notice must be accepted before use. It names every processor (Supabase, AWS, ILMU by YTL AI Labs) and what each receives. |
| Separate AI consent | Asked separately, revocable, and checked on the server. |
| Right to deletion | An in-app "delete all my data" request, handled within 7 days. |
| Secrets | API keys live only in AWS Secrets Manager. The browser only ever holds the public anon key. |
| Honest UI | "Resit disimpan" / "Dipadam" appear only **after** the server confirms. |
| Data location | Supabase and AWS, both in Singapore (ap-southeast-1). |

> ResitKu is a record-keeping helper. It is **not** an e-Invoice service and not tax advice. Users are reminded to keep their paper receipts.

## Architecture

```mermaid
flowchart LR
    subgraph Client["Phone browser"]
        APP["React 18 SPA<br/>TypeScript · Vite<br/>BM/EN · drafts in IndexedDB"]
    end
    subgraph AWS["AWS (Singapore)"]
        AMP["Amplify Hosting<br/>static site + SPA rewrite"]
        LAM["Lambda read-receipt<br/>Node 22 · Function URL"]
        SEC[("Secrets Manager<br/>ILMU key, service key")]
        CW[("CloudWatch logs<br/>7 days, no content")]
    end
    subgraph SB["Supabase (Singapore)"]
        AUTH["Auth<br/>email + anonymous demo"]
        DB[("Postgres<br/>row-level security")]
        ST[("Storage<br/>private photo bucket")]
    end
    ILMU["ILMU vision model<br/>YTL AI Labs"]

    AMP -- serves --> APP
    APP -- "anon key + user JWT" --> AUTH
    APP --> DB
    APP -- "signed URLs" --> ST
    APP -- "photo + JWT" --> LAM
    LAM --> SEC
    LAM --> CW
    LAM -- "verify, consent, limit, log" --> DB
    LAM -- "base64 image" --> ILMU
```

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite, React Router 6, plain CSS with design tokens |
| Auth and data | Supabase Auth, Postgres with RLS, Supabase Storage |
| AI gateway | AWS Lambda (Node.js 22, arm64), shared code with a Supabase Edge Function for local development |
| Secrets and monitoring | AWS Secrets Manager, CloudWatch Logs, AWS Budgets alert |
| Hosting | AWS Amplify Hosting with an SPA rewrite rule |

**Data model:** `profiles` · `app_config` · `consents` · `receipts` · `desserts` · `sales` · `ai_usage` · `data_requests`. All money is stored as **integer sen** (never floating point), and all "today / this week" logic uses **Malaysia time (UTC+8)**.

## Engineering quality

| Area | What we did |
|---|---|
| Tests | **300 Vitest tests** (unit, component and integration against a local Supabase) and **45 pgTAP database tests** covering RLS, consent gates, demo isolation and race conditions |
| Static checks | Full TypeScript type check on every build (`tsc -b`), oxlint with 0 warnings |
| Safe retries | Record ids are generated once per form in the browser, so a retry after a lost connection never creates a duplicate |
| Concurrency | Optimistic version checks on edits; advisory locks for resit numbering and AI limits |
| Session expiry | Unsaved forms (including the photo) are kept as drafts and restored after logging in again |
| Process | Every change is tracked by ID (REQ / FEAT / FQ) and reviewed against a written spec before merging |

## Run it locally

**Requirements:** Node.js 22+, Docker Desktop (running) and Git. No cloud account or API key is needed: the AI runs in mock mode.

```bash
git clone https://github.com/Hackathon-Repo-Org/ResitKu.git
cd ResitKu
npm ci
cp .env.example .env
cp supabase/functions/.env.example supabase/functions/.env

npx supabase start          # local Supabase in Docker
npx supabase db reset       # applies migrations 0001–0009
npx supabase status -o env  # copy the local ANON_KEY into .env
```

Then, in separate terminals:

```bash
npx supabase functions serve read-receipt --env-file supabase/functions/.env   # AI gateway (mock)
npm run dev                                                                   # http://localhost:5173
```

The step-by-step guide is in [`docs/SETUP-local.md`](docs/SETUP-local.md).

| Command | Purpose |
|---|---|
| `npm test` | Unit, component and integration tests |
| `npx supabase test db` | pgTAP database tests |
| `npm run build` | Type check and production build |
| `npx oxlint` | Lint (0 warnings expected) |
| `npm run build:lambda` | Bundle the AWS Lambda (`aws/read-receipt/index.cjs`) |
| `node scripts/ai-eval.mjs --mock` | AI accuracy check on the 20-receipt test set |

## Deployment

| Part | Where | Notes |
|---|---|---|
| Web app | AWS Amplify Hosting (Singapore) | Static build of `dist/`, SPA rewrite so deep links work |
| Database, auth, storage | Supabase (Singapore) | `npx supabase db push --remote` applies the migrations |
| AI gateway | AWS Lambda + Function URL | Node 22 arm64, 512 MB, 30 s; keys in Secrets Manager |

The full production checklist (auth settings, storage checks, smoke test and safety tests) is in [`docs/production-setup.md`](docs/production-setup.md), and the Lambda deployment is in [`aws/read-receipt/README.md`](aws/read-receipt/README.md).

**Environment variables (web app):** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_AI_ENABLED`, `VITE_AI_URL`. Never put the service-role key or the ILMU key in the web app or the repo.

## Project structure

```
├── src/
│   ├── screens/        One file per screen: S01 Login … S21 Guide
│   ├── components/     Shared UI: buttons, header, sidebar, cards, toast, icons
│   ├── api/            Data functions; return { ok, data } | { ok, error }, never throw to the UI
│   ├── lib/            Money (integer sen), MYT dates, image compression, drafts, ids
│   ├── i18n/           ms.ts + en.ts (identical key sets, enforced by a test)
│   └── tests/          Vitest suites
├── supabase/
│   ├── migrations/     0001–0009: schema, RLS, storage, demo, resit numbers, AI, grants
│   ├── functions/      read-receipt gateway + shared AI layers (policy, prompt, parse, normalise)
│   └── tests/          pgTAP acceptance tests
├── aws/read-receipt/   Lambda adapter and deployment guide
├── ai-eval/            20 made-up receipts with expected answers
├── docs/               Local setup, production setup, project documents
└── HANDOVER.md         Contributor guide
```

## Limitations and roadmap

**Current limitations**
- Password-reset and sign-up confirmation emails need a custom SMTP sender. Until then, email confirmation is off.
- AI reads only the header fields (supplier, date, total, tax, category), not individual line items.
- Works in the browser and is not yet installable as an app.

**Next steps**
- Installable app (PWA) with a home-screen icon.
- Trend charts for sales and spending, and a shareable weekly summary.
- A year summary to help prepare the seller's own tax filing (as a summary, not tax advice).
- An order list for festive pre-orders, kept free of buyer personal details.

---

<div align="center">

**ResitKu** · Ilmucode Jom Bina Hackathon 2026 · AI by ILMU (YTL AI Labs)

</div>
