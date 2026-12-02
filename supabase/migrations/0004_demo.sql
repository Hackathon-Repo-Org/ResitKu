-- TASK-009 · 0004_demo.sql · judge demo seed and reset (REQ-031, §8.6)
-- Both functions refuse to run unless the caller is an anonymous auth user,
-- and act only on auth.uid(). Each judge gets an isolated demo user.
-- All names are made up; no real supplier names.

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

  -- A demo consent row so demo writes pass has_current_consent().
  insert into public.consents (user_id, notice_version, choice)
  values (auth.uid(), 1, 'agree');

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

  delete from public.receipts where user_id = auth.uid();
  delete from public.sales    where user_id = auth.uid();
  delete from public.desserts where user_id = auth.uid();
  delete from public.consents where user_id = auth.uid();

  perform public.seed_demo_data();
end;
$$;
