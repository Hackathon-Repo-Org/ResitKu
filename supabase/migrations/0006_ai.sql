-- TASK-047 step 2 · 0006_ai.sql · AI pipeline data (§8.8.12).
-- consents gains kind ('notice' | 'ai'); has_current_consent() filters 'notice';
-- new has_ai_consent(); ai_usage table (no image, no raw reply); notice v2;
-- demo users get an 'ai' agree row so demo-mode AI can run limited by policy.

-- 1) consents.kind ------------------------------------------------------------
alter table public.consents
  add column if not exists kind text not null default 'notice'
  check (kind in ('notice', 'ai'));

-- Existing rows are notice consents by definition.
update public.consents set kind = 'notice' where kind is null;

-- The notice insert policy must keep working: kind defaults to 'notice'.

-- 2) has_current_consent() now filters kind='notice' ---------------------------
create or replace function public.has_current_consent()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  with latest as (
    select choice
    from public.consents c
    where c.user_id = auth.uid()
      and c.kind = 'notice'
      and c.notice_version = (
        select coalesce(max(value::int), 0) from public.app_config where key = 'notice_version'
      )
    order by c.created_at desc
    limit 1
  )
  select exists (select 1 from latest) and (select choice from latest) = 'agree'
$$;

-- 3) has_ai_consent() (security definer) ---------------------------------------
create or replace function public.has_ai_consent()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  with latest as (
    select choice
    from public.consents c
    where c.user_id = auth.uid()
      and c.kind = 'ai'
    order by c.created_at desc
    limit 1
  )
  select exists (select 1 from latest) and (select choice from latest) = 'agree'
$$;

-- 4) ai_usage ------------------------------------------------------------------
-- Count and audit calls only: no image, no raw reply (§8.8.12).
create table if not exists public.ai_usage (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users on delete cascade,
  created_at    timestamptz not null default now(),
  ok            boolean not null,
  error         text null,
  ms            int not null,
  prompt_version text not null,
  model         text not null
);

alter table public.ai_usage enable row level security;

-- Owner can read their own usage; inserts happen with the service role
-- inside the edge function (RLS denies client inserts by default).
drop policy if exists ai_usage_owner_select on public.ai_usage;
create policy ai_usage_owner_select on public.ai_usage
  for select to authenticated using (user_id = auth.uid());

create index if not exists idx_ai_usage_user_time
  on public.ai_usage (user_id, created_at);

-- 5) notice_version -> 2 (AI clause added to the privacy notice) ---------------
update public.app_config set value = '2' where key = 'notice_version';

-- 6) demo seed: anonymous demo users get an 'ai' agree row ---------------------
create or replace function public.seed_demo_data()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.jwt() ->> 'is_anonymous', 'false') <> 'true' then
    raise exception 'Demo functions are for anonymous demo users only'
      using errcode = 'P0001';
  end if;

  -- notice consent + AI consent for the demo flow. FQ-023: both rows use the
  -- CURRENT notice_version from app_config (0006 set it to 2; a hard-coded 1
  -- made judges land on the notice with every demo save refused).
  insert into public.consents (user_id, notice_version, kind, choice)
  values (auth.uid(),
    (select value::int from public.app_config where key = 'notice_version'),
    'notice', 'agree');

  insert into public.consents (user_id, notice_version, kind, choice)
  values (auth.uid(),
    (select value::int from public.app_config where key = 'notice_version'),
    'ai', 'agree');

  insert into public.desserts (id, user_id, name, price_sen) values
    (gen_random_uuid(), auth.uid(), 'Kek Lapis',    1200),
    (gen_random_uuid(), auth.uid(), 'Puding Roti',   500),
    (gen_random_uuid(), auth.uid(), 'Seri Muka',     300),
    (gen_random_uuid(), auth.uid(), 'Brownies',      450);

  -- ~10 made-up receipts across the past 7 days (totals, no photos, 1 with no total).
  -- The no-total receipt needs photo_path set: BR-01/REQ-004 requires a photo or a total.
  -- It points at the public sample receipt; the demo UI offers that image for upload.
  insert into public.receipts (id, user_id, receipt_date, supplier_name, category, total_sen, photo_path, thumb_path) values
    (gen_random_uuid(), auth.uid(), today_myt() - 0, 'Kedai Bahan Contoh',      'bahan_mentah', 8740,   null, null),
    (gen_random_uuid(), auth.uid(), today_myt() - 0, 'Pembekal Demo Sdn Bhd',   'bahan_mentah', 15000,  null, null),
    (gen_random_uuid(), auth.uid(), today_myt() - 1, 'Kedai Bahan Contoh',      'bahan_mentah', 5300,   null, null),
    (gen_random_uuid(), auth.uid(), today_myt() - 1, 'Toko Pembungkusan Demo',  'pembungkusan', 2100,   null, null),
    (gen_random_uuid(), auth.uid(), today_myt() - 2, 'Pembekal Demo Sdn Bhd',   'bahan_mentah', 9900,   null, null),
    (gen_random_uuid(), auth.uid(), today_myt() - 3, 'Kedai Bahan Contoh',      'bahan_mentah', 4750,   null, null),
    (gen_random_uuid(), auth.uid(), today_myt() - 4, 'Toko Pembungkusan Demo',  'pembungkusan', 1800,   null, null),
    (gen_random_uuid(), auth.uid(), today_myt() - 5, 'Pembekal Demo Sdn Bhd',   'lain_lain',    3200,   null, null),
    (gen_random_uuid(), auth.uid(), today_myt() - 6, 'Kedai Bahan Contoh',      'bahan_mentah', 6600,   null, null),
    (gen_random_uuid(), auth.uid(), today_myt() - 6, 'Kedai Bahan Contoh',      'bahan_mentah', null,
      'demo/sample-receipt.jpg', 'demo/sample-receipt.jpg');  -- no total, photo path set (REQ-004)

  -- ~12 made-up item sales (respecting one method per day).
  insert into public.sales (id, user_id, sale_date, kind, dessert_id, item_name, unit_price_sen, quantity, total_sen)
  select gen_random_uuid(), auth.uid(), d.sale_date, 'item', de.id, de.name, de.price_sen, q.qty, q.qty * de.price_sen
  from (values
    (today_myt() - 0, 4),
    (today_myt() - 0, 6),
    (today_myt() - 0, 3),
    (today_myt() - 1, 5),
    (today_myt() - 1, 2),
    (today_myt() - 2, 8),
    (today_myt() - 2, 4),
    (today_myt() - 3, 10),
    (today_myt() - 4, 6),
    (today_myt() - 4, 7),
    (today_myt() - 5, 5),
    (today_myt() - 6, 9)
  ) as d(sale_date, qty)
  cross join lateral (
    select id, name, price_sen from public.desserts
    where user_id = auth.uid()
    order by random() limit 1
  ) de,
  lateral (select d.qty as qty) q;
end;
$$;
