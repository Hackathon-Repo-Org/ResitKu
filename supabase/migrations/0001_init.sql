-- TASK-007 · 0001_init.sql · schema per user_preview.md §8.4
-- Money is integer sen (bigint). All tables have user_id -> auth.users on delete cascade.
-- No suppliers table in v1 (REQ-015: recent suppliers derive from receipts).

-- helper: current date in MYT. Supabase's current_date is UTC; between 00:00 and
-- 07:59 MYT it lags a day behind (ISS-033).
create or replace function public.today_myt()
returns date
language sql
stable
as $$
  select (now() at time zone 'Asia/Kuala_Lumpur')::date
$$;

-- profiles ------------------------------------------------------------------
create table if not exists public.profiles (
  user_id      uuid primary key references auth.users on delete cascade,
  business_name text null,
  created_at   timestamptz not null default now()
);

-- app_config ----------------------------------------------------------------
create table if not exists public.app_config (
  key   text primary key,
  value text not null
);

insert into public.app_config (key, value) values ('notice_version', '1')
on conflict (key) do nothing;

-- consents ------------------------------------------------------------------
create table if not exists public.consents (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users on delete cascade,
  notice_version int  not null,
  choice         text not null check (choice in ('agree', 'decline')),
  created_at     timestamptz not null default now()
);

-- receipts ------------------------------------------------------------------
create table if not exists public.receipts (
  id            uuid primary key,                -- generated in the browser (REQ-029)
  user_id       uuid not null references auth.users on delete cascade,
  receipt_date  date not null,
  supplier_name text null,
  supplier_norm text generated always as (
    lower(regexp_replace(trim(supplier_name), '\s+', ' ', 'g'))
  ) stored,
  category      text null check (category in ('bahan_mentah', 'pembungkusan', 'lain_lain')),
  total_sen     bigint null check (total_sen >= 0),
  tax_sen       bigint null check (tax_sen >= 0),
  photo_path    text null,
  thumb_path    text null,
  version       int not null default 1,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint receipts_photo_or_total check (photo_path is not null or total_sen is not null),  -- REQ-004
  constraint receipts_date_sane      check (receipt_date >= date '2000-01-01'),
  constraint receipts_supplier_len   check (supplier_name is null or char_length(supplier_name) <= 80)
);

-- REQ-005: receipt_date must not be in the future, judged in MYT (ISS-033).
-- A CHECK cannot call now() (not immutable), so this is a trigger.
create or replace function public.check_receipt_date_myts()
returns trigger
language plpgsql
as $$
begin
  if new.receipt_date > (now() at time zone 'Asia/Kuala_Lumpur')::date then
    raise exception 'RECEIPT_DATE_FUTURE: %', new.receipt_date using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_receipts_date on public.receipts;
create trigger trg_receipts_date
  before insert or update of receipt_date on public.receipts
  for each row execute function public.check_receipt_date_myts();

-- desserts ------------------------------------------------------------------
create table if not exists public.desserts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users on delete cascade,
  name       text not null check (char_length(btrim(name)) between 1 and 60),
  price_sen  bigint not null check (price_sen >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Uniqueness on lower(trim(name)) needs an index, not a table constraint
-- (Postgres table CHECK/UNIQUE constraints cannot contain expressions — ISS-032).
create unique index if not exists desserts_name_unique
  on public.desserts (user_id, lower(btrim(name)));   -- REQ-016 / err.dessertExists

-- sales ---------------------------------------------------------------------
create table if not exists public.sales (
  id               uuid primary key,             -- generated in the browser (REQ-029)
  user_id          uuid not null references auth.users on delete cascade,
  sale_date        date not null default (now() at time zone 'Asia/Kuala_Lumpur')::date,  -- MYT, not UTC (ISS-033)
  kind             text not null check (kind in ('item', 'daily_total')),
  dessert_id       uuid null references public.desserts on delete set null,  -- REQ-018
  item_name        text null,
  unit_price_sen   bigint null,
  quantity         int    null check (quantity between 1 and 999),
  discount_sen     bigint null check (discount_sen >= 0),
  total_sen        bigint not null check (total_sen >= 0),
  version          int not null default 1,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

alter table public.sales
  add constraint sales_item_shape check (
    kind <> 'item'
    or (
      item_name is not null
      and unit_price_sen is not null
      and unit_price_sen >= 0
      and quantity is not null
      and discount_sen <= quantity * unit_price_sen          -- REQ-017
      and total_sen = quantity * unit_price_sen - coalesce(discount_sen, 0)
    )
  );

alter table public.sales
  add constraint sales_daily_shape check (
    kind <> 'daily_total'
    or (
      dessert_id is null and item_name is null
      and unit_price_sen is null and quantity is null and discount_sen is null
    )
  );

-- One daily total per user per day (REQ-019)
create unique index if not exists sales_one_daily_per_day
  on public.sales (user_id, sale_date) where kind = 'daily_total';

-- One sales method per day: item or daily_total, never both (REQ-019 / BR-16)
create or replace function public.enforce_one_method_per_day()
returns trigger
language plpgsql
as $$
begin
  if exists (
    select 1 from public.sales s
    where s.user_id = new.user_id
      and s.sale_date = new.sale_date
      and s.id <> new.id
      and s.kind <> new.kind
  ) then
    raise exception 'MIXED_SALES_METHOD'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_sales_one_method on public.sales;
create trigger trg_sales_one_method
  before insert or update of user_id, sale_date, kind on public.sales
  for each row execute function public.enforce_one_method_per_day();

-- updated_at maintenance ------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_receipts_touch on public.receipts;
create trigger trg_receipts_touch
  before update on public.receipts
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_desserts_touch on public.desserts;
create trigger trg_desserts_touch
  before update on public.desserts
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_sales_touch on public.sales;
create trigger trg_sales_touch
  before update on public.sales
  for each row execute function public.touch_updated_at();

-- Version increment on every update (REQ-013). The API filters on the old
-- version and sets it; this trigger guarantees version strictly increases.
create or replace function public.bump_version()
returns trigger
language plpgsql
as $$
begin
  new.version := old.version + 1;
  return new;
end;
$$;

drop trigger if exists trg_receipts_version on public.receipts;
create trigger trg_receipts_version
  before update on public.receipts
  for each row execute function public.bump_version();

drop trigger if exists trg_sales_version on public.sales;
create trigger trg_sales_version
  before update on public.sales
  for each row execute function public.bump_version();

-- Indexes (TASK-007 instruction list)
create index if not exists idx_receipts_user_date   on public.receipts (user_id, receipt_date);
create index if not exists idx_receipts_user_norm   on public.receipts (user_id, supplier_norm);
create index if not exists idx_sales_user_date      on public.sales (user_id, sale_date);
create index if not exists idx_consents_user        on public.consents (user_id, created_at desc);
