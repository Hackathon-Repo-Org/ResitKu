-- TASK/FQ-031 · 0007_data_requests.sql · FEAT-022 (REQ-048, ISS-022).
-- In-app "Minta padam semua data" request: no public email needed (§13.4.1
-- rule 10). The team checks this table and deletes the account + data within
-- 7 days. A user may have one open request at a time; a resolved request can
-- be superseded by a new one.

create table if not exists public.data_requests (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users on delete cascade,
  kind          text not null default 'delete_all'
    check (kind in ('delete_all')),
  status        text not null default 'open'
    check (status in ('open', 'done')),
  created_at    timestamptz not null default now(),
  resolved_at   timestamptz null
);

alter table public.data_requests enable row level security;

-- Owner can see their own requests (to know one is already open).
drop policy if exists data_requests_owner_select on public.data_requests;
create policy data_requests_owner_select on public.data_requests
  for select to authenticated using (user_id = auth.uid());

-- Owner can insert a request for themselves. A partial unique index keeps it
-- to one OPEN request per user (insert of a second open request fails).
drop policy if exists data_requests_owner_insert on public.data_requests;
create policy data_requests_owner_insert on public.data_requests
  for insert to authenticated with check (user_id = auth.uid());

-- Only the team (service role, no policy → denied for clients) can resolve.
-- No update/delete policies for authenticated users.

create unique index if not exists data_requests_one_open_per_user
  on public.data_requests (user_id) where status = 'open';

create index if not exists idx_data_requests_open
  on public.data_requests (status, created_at);
