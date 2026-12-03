-- 0008_gap_fixes.sql · gap round 1 (FQ-047, 049, 056, 057, 058, 059, 071)
-- ALL database changes of gap round 1 in ONE migration (never edit 0001–0007).

-- ============================================================================
-- FQ-047 · assign_resit_no hardening
-- NULL v_user passed `v_user <> auth.uid()` when the caller had no login, and
-- role anon could execute the SECURITY DEFINER function. Now: refuse anon/no
-- login, require current consent, and grant to authenticated only.
-- ============================================================================
create or replace function public.assign_resit_no(sale_id uuid)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
  v_no int;
begin
  -- FQ-047: the old `v_user <> auth.uid()` was NULL-true for a no-login caller.
  -- auth.uid() is null → refuse; another user's sale → refuse (NOT_FOUND).
  select user_id into v_user from public.sales where id = sale_id;
  if auth.uid() is null or v_user is distinct from auth.uid() then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  if not public.has_current_consent() then
    raise exception 'NO_CONSENT' using errcode = 'P0001';
  end if;

  select resit_no into v_no from public.sales where id = sale_id;
  if v_no is not null then
    return v_no;  -- already numbered; never renumber
  end if;

  -- FQ-071(g): serialise concurrent first-resit calls per user, so two
  -- simultaneous resits cannot read the same max(resit_no) and collide.
  perform pg_advisory_xact_lock(hashtext(v_user::text));

  select coalesce(max(resit_no), 0) + 1 into v_no
  from public.sales where user_id = v_user;

  update public.sales set resit_no = v_no where id = sale_id;
  return v_no;
end;
$$;

revoke execute on function public.assign_resit_no(uuid) from public, anon;
grant execute on function public.assign_resit_no(uuid) to authenticated;

-- ============================================================================
-- FQ-071(a) · resit_no can only change from null, through the function
-- (a client PATCH can never renumber or overwrite an issued number)
-- ============================================================================
create or replace function public.guard_resit_no()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.resit_no is not null and new.resit_no is distinct from old.resit_no then
    raise exception 'RESIT_NO_IMMUTABLE' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_sales_resit_guard on public.sales;
create trigger trg_sales_resit_guard
  before update of resit_no on public.sales
  for each row execute function public.guard_resit_no();

-- ============================================================================
-- FQ-071(b) · assign_resit_no must not bump `version`
-- (a first resit would otherwise cause a spurious CONFLICT on the next edit)
-- ============================================================================
create or replace function public.bump_version_skip_resit_only()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  -- FQ-071(b): bump the version only when real data changed. A resit_no
  -- assignment (assign_resit_no updates just that column) must not consume
  -- the version, or the next edit would hit a spurious CONFLICT.
  if new.user_id is distinct from old.user_id
     or new.sale_date is distinct from old.sale_date
     or new.kind is distinct from old.kind
     or new.dessert_id is distinct from old.dessert_id
     or new.item_name is distinct from old.item_name
     or new.unit_price_sen is distinct from old.unit_price_sen
     or new.quantity is distinct from old.quantity
     or new.discount_sen is distinct from old.discount_sen
     or new.total_sen is distinct from old.total_sen then
    new.version := old.version + 1;
  else
    new.version := old.version;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_sales_version on public.sales;
create trigger trg_sales_version
  before update on public.sales
  for each row execute function public.bump_version_skip_resit_only();

-- ============================================================================
-- FQ-056 · photo uploads and business_name writes require current consent
-- (a user who declined the notice can no longer store receipt photos, REQ-003)
-- ============================================================================
drop policy if exists receipt_photos_owner_insert on storage.objects;
create policy receipt_photos_owner_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'receipt-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.has_current_consent()
  );

drop policy if exists receipt_photos_owner_update on storage.objects;
create policy receipt_photos_owner_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'receipt-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.has_current_consent()
  )
  with check (
    bucket_id = 'receipt-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.has_current_consent()
  );

drop policy if exists profiles_owner_insert on public.profiles;
create policy profiles_owner_insert on public.profiles
  for insert to authenticated
  with check (user_id = auth.uid() and public.has_current_consent());

drop policy if exists profiles_owner_update on public.profiles;
create policy profiles_owner_update on public.profiles
  for update to authenticated
  using (user_id = auth.uid() and public.has_current_consent())
  with check (user_id = auth.uid() and public.has_current_consent());

-- ============================================================================
-- FQ-057 · demo photo path must be inside the user's own storage folder
-- ({auth.uid()}/{receipt_id}.jpg), otherwise the storage policy refuses the
-- demo's sample upload and FQ-010 reopens.
-- ============================================================================
create or replace function public.seed_demo_data()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_no_total_id uuid := gen_random_uuid();
begin
  if coalesce(auth.jwt() ->> 'is_anonymous', 'false') <> 'true' then
    raise exception 'Demo functions are for anonymous demo users only'
      using errcode = 'P0001';
  end if;

  -- notice consent + AI consent (FQ-023: current notice_version from app_config).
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

  -- FQ-057 (rework): the no-total receipt is inserted WITH a pre-generated id
  -- and its photo paths ({uid}/{id}.jpg) IN THE SAME INSERT — the photo-or-total
  -- CHECK passes on the row's first write (an UPDATE afterwards is too late: the
  -- INSERT itself violated receipts_photo_or_total and failed the whole seed).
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
    (v_no_total_id, auth.uid(), today_myt() - 6, 'Kedai Bahan Contoh', 'bahan_mentah', null,
      auth.uid()::text || '/' || v_no_total_id::text || '.jpg',
      auth.uid()::text || '/' || v_no_total_id::text || '_thumb.jpg');

  -- ~12 made-up item sales (one method per day).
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

-- FQ-071(e) · reset also clears profiles and data_requests
create or replace function public.reset_demo_data()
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

  delete from public.receipts       where user_id = auth.uid();
  delete from public.sales          where user_id = auth.uid();
  delete from public.desserts       where user_id = auth.uid();
  delete from public.consents       where user_id = auth.uid();
  delete from public.profiles       where user_id = auth.uid();
  delete from public.data_requests  where user_id = auth.uid();

  perform public.seed_demo_data();
end;
$$;

-- ============================================================================
-- FQ-058 · data_requests: insert only genuinely open, non-anonymous requests;
-- demo (anonymous) users cannot file one (FEAT-022 "not available in demo"),
-- and a client cannot forge status='done'/resolved_at to bypass the index.
-- ============================================================================
drop policy if exists data_requests_owner_insert on public.data_requests;
create policy data_requests_owner_insert on public.data_requests
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and status = 'open'
    and resolved_at is null
    and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
  );

-- ============================================================================
-- FQ-059 · created_at on consents / data_requests is always server time
-- (a future-dated "agree" must never beat a later withdrawal)
-- ============================================================================
create or replace function public.force_created_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.created_at := now();
  return new;
end;
$$;

drop trigger if exists trg_consents_created_at on public.consents;
create trigger trg_consents_created_at
  before insert on public.consents
  for each row execute function public.force_created_at();

drop trigger if exists trg_data_requests_created_at on public.data_requests;
create trigger trg_data_requests_created_at
  before insert on public.data_requests
  for each row execute function public.force_created_at();

-- ============================================================================
-- FQ-071(c) · bucket size/MIME limits (REQ-050 gets a server-side backstop)
-- ============================================================================
update storage.buckets
set file_size_limit = 2097152,        -- ~2 MB (client compresses to ≤ ~500 KB)
    allowed_mime_types = array['image/jpeg']
where id = 'receipt-photos';

-- ============================================================================
-- FQ-071(d) · sales.dessert_id must point at the same user's dessert
-- ============================================================================
create or replace function public.guard_dessert_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- SECURITY DEFINER: the subquery must see the dessert's owner even when the
  -- caller's RLS hides it (as authenticated, another user's desserts are
  -- invisible — the trigger would otherwise silently pass).
  if new.dessert_id is not null and exists (
    select 1 from public.desserts d
    where d.id = new.dessert_id and d.user_id <> new.user_id
  ) then
    raise exception 'DESSERT_NOT_OWNED' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_sales_dessert_owner on public.sales;
create trigger trg_sales_dessert_owner
  before insert or update of dessert_id on public.sales
  for each row execute function public.guard_dessert_owner();

-- ============================================================================
-- FQ-071(f) · set search_path on the remaining trigger functions — including
-- 0001's check_receipt_date_myts() and bump_version(), which 0008's first
-- pass only patched for the other functions.
-- ============================================================================
create or replace function public.check_receipt_date_myts()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.receipt_date > today_myt() then
    raise exception 'RECEIPT_DATE_FUTURE' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create or replace function public.bump_version()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.version := old.version + 1;
  new.updated_at := now();
  return new;
end;
$$;
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- FQ-071(g) · advisory locks against check-then-insert races: one sales method
-- per day and resit numbering take an xact lock keyed on (user, date) / (user).
create or replace function public.enforce_one_method_per_day()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  perform pg_advisory_xact_lock(hashtext(new.user_id::text || ':' || new.sale_date::text));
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

-- ============================================================================
-- FQ-049 · ai_reserve_call(p_user, p_is_anon) returns uuid
-- Race-safe usage reservation: counts rows in the window under an advisory
-- xact lock and inserts a PENDING row only when under the limit; returns null
-- at the limit. Executable by service_role only. (Handler wiring: FQ-049 row.)
-- All outcomes get a row (§8.8.6): the handler updates it after the call; a
-- crash finalises it with error='CRASH'.
-- ============================================================================
create or replace function public.ai_reserve_call(p_user uuid, p_is_anon boolean)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count int;
  v_row_id uuid;
  v_limit int;
begin
  perform pg_advisory_xact_lock(hashtext(p_user::text));

  if p_is_anon then
    select count(*) into v_count from public.ai_usage where user_id = p_user;
    v_limit := 5;
  else
    -- FQ-049 rework: the day window is today MYT 00:00 expressed as a proper
    -- timestamptz. ((date)::timestamptz at time zone 'MYT') yields 08:00 UTC
    -- (= 16:00 MYT), which made the window start in the future and count 0 —
    -- fail open. `::timestamp at time zone 'MYT'` says "this wall-clock MYT
    -- time IS MYT", giving 16:00 UTC the day before = 00:00 MYT today.
    select count(*) into v_count from public.ai_usage
    where user_id = p_user
      and created_at >= ((now() at time zone 'Asia/Kuala_Lumpur')::date)::timestamp
                        at time zone 'Asia/Kuala_Lumpur';
    v_limit := 50;
  end if;

  if v_count >= v_limit then
    return null;
  end if;

  insert into public.ai_usage (user_id, ok, error, ms, prompt_version, model)
  values (p_user, false, 'PENDING', 0, '', '')
  returning id into v_row_id;
  return v_row_id;
end;
$$;

revoke execute on function public.ai_reserve_call(uuid, boolean) from public, anon, authenticated;
grant execute on function public.ai_reserve_call(uuid, boolean) to service_role;
