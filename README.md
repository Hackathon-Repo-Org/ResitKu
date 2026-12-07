# ResitKu

**Resit & catatan perniagaan kecil anda.** Receipts and sales records for home food sellers, right from the phone.

### 🔗 Live app: **https://main.d3uub3i71kzxom.amplifyapp.com**

> Tap **Cuba demo** on the welcome screen to try it with made-up data. No account needed.

Built for the **Ilmucode Jom Bina Hackathon 2026**.

---

## The problem

Many home food and dessert sellers in Malaysia run their business from the kitchen and keep records on paper or in WhatsApp. Supplier receipts fade or get lost, sales are scribbled in a notebook, and at the end of the week nobody knows how much came in and how much went out.

## What ResitKu does

| | |
|---|---|
| 📸 **Snap a supplier receipt** | Take a photo (camera or gallery). The photo is shrunk and its hidden location data is removed before upload. |
| 🤖 **Optional AI reading** | The **ILMU** model by **YTL AI Labs** reads the photo and suggests the supplier, date and total. Every suggestion is marked *Sila semak*: the seller checks it and taps Save herself. AI never saves anything on its own, and it is off until she allows it. |
| 🛒 **Record a sale in a few taps** | Tap the desserts sold, or enter one daily total. |
| 🧾 **Sales resit** | Turn a sale into a numbered resit image (R-0001…) to share with the customer. |
| 📊 **Records** | Today, this week and this month: sales, spending, best sellers, spending by category, earlier periods, and CSV export. |
| 🔍 **Find any receipt** | Search by supplier or date, filter by category or amount, open and zoom the photo, edit or delete. |
| 🌐 **BM / EN** | Every screen in Bahasa Melayu and English. |
| 📖 **Built-in guide** | A welcome page for first-time visitors, a short first-run tour and a step-by-step guide. |

**Honest saving:** "Resit disimpan" appears only after the server confirms the save. A retry after a lost connection never creates a duplicate.

## Privacy by design

- Each user sees only their own records (row-level security on every table, private photo storage with short-lived links).
- No IC number, TIN, address, bank or buyer details are ever asked for.
- Receipt photos go to the AI only with the user's explicit permission, which can be withdrawn at any time. The AI usage log stores no photo and no receipt text.
- Users can request deletion of all their data inside the app.
- ResitKu is a record-keeping helper, **not** an e-Invoice service and not tax advice.

## How it works

```
Phone browser (React SPA on AWS Amplify)
   │
   ├── Supabase (Singapore): login, Postgres with row-level security, private photo storage
   │
   └── AWS Lambda "read-receipt" (Singapore): checks the login, consent and daily AI limit
          │   keys kept in AWS Secrets Manager
          └── ILMU vision model (YTL AI Labs): suggests supplier / date / total
```

| Layer | Technology |
|---|---|
| Web app | React 18, TypeScript, Vite, React Router, plain CSS (mobile-first, responsive desktop layout) |
| Backend | Supabase: Auth (email + anonymous demo), Postgres + RLS, Storage |
| AI gateway | AWS Lambda (Node 22, arm64) with a Function URL, Secrets Manager, CloudWatch logs |
| AI model | ILMU `ilmu-vision-v1.3` by YTL AI Labs |
| Hosting | AWS Amplify Hosting |
| Tests | Vitest (300 tests), pgTAP database tests (45), oxlint |

## Run it locally

Full guide: [`docs/SETUP-local.md`](docs/SETUP-local.md). It needs Node 22+ and Docker. No cloud account or API key is needed: the AI runs in mock mode.

```bash
npm ci
cp .env.example .env
cp supabase/functions/.env.example supabase/functions/.env
npx supabase start && npx supabase db reset
npx supabase functions serve read-receipt --env-file supabase/functions/.env   # 2nd terminal
npm run dev                                                                   # 3rd terminal → http://localhost:5173
```

| Command | What |
|---|---|
| `npm test` | Unit and integration tests |
| `npx supabase test db` | Database (pgTAP) tests |
| `npm run build` | Type check and production build |
| `npx oxlint` | Code checker |
| `npm run build:lambda` | Bundle the AWS Lambda |

## Project layout

| Folder | Contents |
|---|---|
| `src/screens/` | One file per screen (S01 login … S21 guide) |
| `src/api/` | Data functions (receipts, sales, desserts, records, AI, …) |
| `src/lib/` | Helpers: money in integer sen, Malaysia-time dates, image compression |
| `src/i18n/` | All BM and EN text |
| `supabase/migrations/` | Database schema and security, 0001–0009 |
| `supabase/functions/read-receipt/` | AI gateway logic (shared by the local function and the Lambda) |
| `aws/read-receipt/` | AWS Lambda adapter |
| `ai-eval/` | 20 sample receipts for the AI accuracy check |
| `docs/` | Setup, production setup and project documents |

More detail for contributors: [`HANDOVER.md`](HANDOVER.md) · Production setup: [`docs/production-setup.md`](docs/production-setup.md)
