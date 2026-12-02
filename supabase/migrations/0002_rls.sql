-- TASK-008 · 0002_rls.sql · owner-only access + consent enforced in the database
-- REQ-001 (owner-only), REQ-003 (consent gate in DB, not just UI), REQ-047 (RLS everywhere).

-- has_current_consent(): true when the caller's LATEST consent row for the CURRENT
-- notice_version is 'agree'. Security definer so the consents RLS policy does not
-- block the check. Returns false for null / anonymous sessions.
create or replace function public.has_current_consent()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.consents c
    where c.user_id = auth.uid()
      and c.notice_version = (
        select coalesce(max(value::int), 0) from public.app_config where key = 'notice_version'
      )
    order by c.created_at desc
    limit 1
  ) and (
    select choice from public.consents c
    where c.user_id = auth.uid()
      and c.notice_version = (
        select coalesce(max(value::int), 0) from public.app_config where key = 'notice_version'
      )
    order by c.created_at desc
    limit 1
  ) = 'agree'
$$;

-- RLS: enable on every table ---------------------------------------------------

alter table public.profiles   enable row level security;
alter table public.app_config enable row level security;
alter table public.consents   enable row level security;
alter table public.receipts   enable row level security;
alter table public.desserts   enable row level security;
alter table public.sales      enable row level security;

-- profiles: owner-only ---------------------------------------------------------

drop policy if exists profiles_owner_select on public.profiles;
create policy profiles_owner_select on public.profiles
  for select to authenticated using (user_id = auth.uid());

drop policy if exists profiles_owner_update on public.profiles;
create policy profiles_owner_update on public.profiles
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists profiles_owner_insert on public.profiles;
create policy profiles_owner_insert on public.profiles
  for insert to authenticated with check (user_id = auth.uid());

-- app_config: read-only for authenticated ----------------------------------------

drop policy if exists app_config_read on public.app_config;
create policy app_config_read on public.app_config
  for select to authenticated using (true);

-- consents: owner reads own history, inserts own choices (no update/delete) -------

drop policy if exists consents_owner_select on public.consents;
create policy consents_owner_select on public.consents
  for select to authenticated using (user_id = auth.uid());

drop policy if exists consents_owner_insert on public.consents;
create policy consents_owner_insert on public.consents
  for insert to authenticated with check (user_id = auth.uid());

-- receipts: owner-only + writes require current consent (REQ-003) ----------------

drop policy if exists receipts_owner_select on public.receipts;
create policy receipts_owner_select on public.receipts
  for select to authenticated using (user_id = auth.uid());

drop policy if exists receipts_owner_insert on public.receipts;
create policy receipts_owner_insert on public.receipts
  for insert to authenticated
  with check (user_id = auth.uid() and public.has_current_consent());

drop policy if exists receipts_owner_update on public.receipts;
create policy receipts_owner_update on public.receipts
  for update to authenticated
  using (user_id = auth.uid() and public.has_current_consent())
  with check (user_id = auth.uid() and public.has_current_consent());

drop policy if exists receipts_owner_delete on public.receipts;
create policy receipts_owner_delete on public.receipts
  for delete to authenticated using (user_id = auth.uid());

-- desserts: owner-only + consent-gated writes ------------------------------------

drop policy if exists desserts_owner_select on public.desserts;
create policy desserts_owner_select on public.desserts
  for select to authenticated using (user_id = auth.uid());

drop policy if exists desserts_owner_insert on public.desserts;
create policy desserts_owner_insert on public.desserts
  for insert to authenticated
  with check (user_id = auth.uid() and public.has_current_consent());

drop policy if exists desserts_owner_update on public.desserts;
create policy desserts_owner_update on public.desserts
  for update to authenticated
  using (user_id = auth.uid() and public.has_current_consent())
  with check (user_id = auth.uid() and public.has_current_consent());

drop policy if exists desserts_owner_delete on public.desserts;
create policy desserts_owner_delete on public.desserts
  for delete to authenticated using (user_id = auth.uid());

-- sales: owner-only + consent-gated writes ----------------------------------------

drop policy if exists sales_owner_select on public.sales;
create policy sales_owner_select on public.sales
  for select to authenticated using (user_id = auth.uid());

drop policy if exists sales_owner_insert on public.sales;
create policy sales_owner_insert on public.sales
  for insert to authenticated
  with check (user_id = auth.uid() and public.has_current_consent());

drop policy if exists sales_owner_update on public.sales;
create policy sales_owner_update on public.sales
  for update to authenticated
  using (user_id = auth.uid() and public.has_current_consent())
  with check (user_id = auth.uid() and public.has_current_consent());

drop policy if exists sales_owner_delete on public.sales;
create policy sales_owner_delete on public.sales
  for delete to authenticated using (user_id = auth.uid());
