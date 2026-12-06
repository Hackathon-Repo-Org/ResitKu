# ResitKu · Production Setup Guide (TASK-031 prep)

For the team member creating the hosted backend. Follow in order.
**Never paste real emails, keys or the user's details into the repo or chat** —
this document contains placeholders only.

## 1. Create the Supabase project

1. Sign in at <https://supabase.com> and create a new project.
2. **Region: ap-southeast-1 (Singapore)** — closest to Malaysia; the privacy
   notice says "Supabase, Singapura", so do not pick another region.
3. Choose a strong database password and store it in the team's password
   manager, not in any file here.
4. Wait for provisioning to finish.

## 2. Apply the migrations (in order)

Open **SQL Editor** in the Supabase dashboard and run each file from
`supabase/migrations/`, one at a time, in this exact order:

| # | File | What it creates |
|---|---|---|
| 1 | `0001_init.sql` | tables, constraints, MYT date trigger, indexes |
| 2 | `0002_rls.sql` | row-level security, consent gate, owner-only policies |
| 3 | `0003_storage.sql` | private `receipt-photos` bucket + folder policies |
| 4 | `0004_demo.sql` | `seed_demo_data()` / `reset_demo_data()` (anonymous only) |
| 5 | `0005_resit_no.sql` | persistent resit numbering (`assign_resit_no`) |
| 6 | `0006_ai.sql` | AI consent (`consents.kind`), `has_ai_consent()`, `ai_usage` log, notice_version → 2, demo AI consent |
| 7 | `0007_data_requests.sql` | `data_requests` table + RLS for the in-app "delete all data" request |
| 8 | `0008_gap_fixes.sql` | race-safe `ai_reserve_call` (advisory lock + atomic count) and gap fixes |

All eight were verified together on a local Supabase stack (pgTAP 45/45), so any
error during apply means something is different in the dashboard environment —
stop and note it in `progress_log.md` rather than editing the SQL ad hoc.

**Notice version:** after 0006, `app_config.notice_version` is **2**. All
consent checks (including the demo seed) read the current version from
`app_config`, so no step is needed — but if you ever edit the notice text,
bump the version in a new migration.

**AI (optional in production):** to enable the AI receipt reading:
1. Deploy the edge function: `supabase functions deploy read-receipt` with the
   secrets from `supabase/functions/.env.example` set via
   `supabase secrets set …` (ILMU key, AI_ENABLED=true, ALLOWED_ORIGINS
   including the Amplify URL). Base64 image input is confirmed working
   (progress_log.md §7.4).
2. Set `VITE_AI_ENABLED=true` in Amplify env vars and redeploy the app.
3. The kill switch: `supabase secrets set AI_ENABLED=false` stops all AI calls
   without touching the web app.

**Handling `data_requests` (7-day promise, §13.4):**
1. Check daily: Supabase dashboard → Table Editor → `data_requests`, filter
   `status = 'open'` (or: `select * from data_requests where status='open';`).
2. For each open request, within 7 days of `created_at`:
   - delete the user's photos: Storage → `receipt-photos` → the folder named
     with their user id;
   - delete the user's account: Authentication → Users → delete (cascades to
     receipts, sales, desserts, consents, ai_usage, data_requests);
   - mark the request done: `update data_requests set status='done',
     resolved_at=now() where id='…';` (service role / SQL editor).
3. The in-app button allows only one open request per user; resolving it lets
   them submit a new one if needed.

## 3. Authentication settings (Auth → Providers / Settings)

1. **Email provider: enabled.** This is the real user's login method.
2. **Confirm email: disabled.** The real user's account is created manually in
   the dashboard; she should be able to log in immediately without an email
   round-trip. (If the team later prefers confirmations on, create the account
   first and confirm it from the dashboard.)
3. **Anonymous sign-ins: enabled.** Required for the judge demo ("Cuba demo").
4. **"Allow new users to sign up": ON.** The app now has a public sign-up
   screen (FEAT-030, FQ-092), so sign-ups must stay **on** — this replaces the
   earlier ISS-028 advice to keep them off. Anonymous sign-ins (step 3, the
   judge demo) are unaffected. See §8 "Sign up" for the related redirect URL
   and the confirm-email recommendation.

## 4. Create the real user's account (only after GATE-B passes)

**Do not create this account before the safety tests (TASK-033) have passed on
production with throwaway accounts.** BR-27: no real data before GATE-B.

When ready (Authentication → Users → Add user):

- Email: the address Ming Yau collects from her (never committed anywhere).
- Password: generate one, share it with her privately (in person or by a
  channel she chooses), not in the group chat.
- Auto-confirm: yes.

## 5. Storage check

After migrating, Storage → Buckets should show **`receipt-photos` (private)**.
Upload a throwaway image from a test account through the app, then confirm:

- the object appears under `Storage/receipt-photos/<user-id>/`;
- the bucket stays **private** (no public URL works);
- deleting the receipt in the app removes the object.

## 6. Environment variables for Amplify

In the Amplify app settings → Environment variables:

- `VITE_SUPABASE_URL` = `https://<project-ref>.supabase.co`
- `VITE_SUPABASE_ANON_KEY` = the **anon public** key from
  Settings → API. **Never the `service_role` key** — it bypasses all row-level
  security and must never reach the browser or the repo.

## 7. First-run smoke test (throwaway account)

1. Create a test user in the dashboard, sign in on the live URL.
2. Consent screen → Setuju → Home.
3. Save a manual receipt → "Resit disimpan" → Find → it appears.
4. Try demo: sign out, "Cuba demo" → demo banner + made-up data.
5. Run the GATE-B list (TEST-003/004/005/012/013/019/020/028/029/032/049) and
   record each result in `progress_log.md` §6.

## 8. Forgot password (FEAT-029, FQ-091)

Password reset emails reach real users only after these Supabase Auth steps.
Until then, the app's "Lupa kata laluan?" link will not deliver email and the
team resets passwords by hand in the Supabase dashboard.

1. **Auth → URL Configuration**: set Site URL to the Amplify URL
   (`https://<amplify-app>.amplifyapp.com`); in Redirect URLs add
   `https://<amplify-app>.amplifyapp.com/reset-password`.
2. **Auth → SMTP**: set up a custom SMTP sender (provider, sender address,
   SMTP credentials in the Supabase secret store). Supabase's built-in email
   only sends to project team members and only a few per hour — real users
   will not get the reset email without this.
3. **Auth → Rate limits**: raise the emails-per-hour limit to a value suitable
   for the team (e.g. a few dozen per hour).
4. **Auth → Email templates → "Reset password"**: optionally replace the
   subject/body with BM text; keep `{{ .ConfirmationURL }}` in the body.
5. **Test** with a throwaway account: request a reset from the app, open the
   email, set a new password, log in with it.

### Sign up (FEAT-030, FQ-092)

1. **Auth → Settings**: "Allow new users to sign up" must be **on** — this
   replaces the earlier ISS-028 advice to keep sign-ups off (the app now has a
   public sign-up screen, FEAT-030).
2. **Auth → Settings**: "Confirm email" recommended **on** once SMTP works, so
   nobody can sign up with someone else's email address.
3. **Auth → URL Configuration**: add `https://<amplify-app>.amplifyapp.com/login`
   to Redirect URLs (the sign-up confirmation link returns to the login screen).
4. Note: every new account gets its own AI allowance — watch AI usage and rate
   limits once sign-up is public.
5. **Test** with a throwaway email: sign up from the app, confirm via the email
   link (if confirmation is on), log in, agree to the notice.

Placeholders only — never real emails, URLs with keys or secrets.

Placeholders only — never put real emails, URLs with keys or secrets in this
file or the repo.

## 9. Keep it alive

Supabase free projects pause after ~1 week of inactivity. Open the app daily
through 14 Dec (TASK-044) so the link stays live for the competition.
