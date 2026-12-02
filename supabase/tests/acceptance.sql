-- TASK-045.3 · acceptance.sql · pgTAP tests for the schema, constraints and demo functions.
-- Run with:  npx supabase test db
-- Covers TASK-007 acceptance (constraint rejections), TASK-008 (RLS/consent via
-- has_current_consent), TASK-009 (demo function guards).

begin;

-- Two test users
select plan(20);

insert into auth.users (id, email) values
  ('aaaaaaaa-1111-1111-1111-111111111111', 'tap-a@test.local'),
  ('aaaaaaaa-2222-2222-2222-222222222222', 'tap-b@test.local')
on conflict do nothing;

-- Clean slate for the users
delete from public.receipts where user_id in ('aaaaaaaa-1111-1111-1111-111111111111','aaaaaaaa-2222-2222-2222-222222222222');
delete from public.sales    where user_id in ('aaaaaaaa-1111-1111-1111-111111111111','aaaaaaaa-2222-2222-2222-222222222222');
delete from public.desserts where user_id in ('aaaaaaaa-1111-1111-1111-111111111111','aaaaaaaa-2222-2222-2222-222222222222');
delete from public.consents where user_id in ('aaaaaaaa-1111-1111-1111-111111111111','aaaaaaaa-2222-2222-2222-222222222222');

-- TASK-007: a receipt needs a photo or a total (REQ-004)
select throws_ok(
  $$insert into public.receipts (id, user_id, receipt_date)
    values (gen_random_uuid(), 'aaaaaaaa-1111-1111-1111-111111111111', today_myt())$$,
  'new row for relation "receipts" violates check constraint "receipts_photo_or_total"',
  'REQ-004: receipt with neither photo nor total is rejected'
);

-- TASK-007: money never negative (REQ-020)
select throws_ok(
  $$insert into public.receipts (id, user_id, receipt_date, total_sen)
    values (gen_random_uuid(), 'aaaaaaaa-1111-1111-1111-111111111111', today_myt(), -1)$$,
  'new row for relation "receipts" violates check constraint "receipts_total_sen_check"',
  'REQ-020: negative total is rejected'
);

-- TASK-007: item sale with discount > qty × price is rejected (REQ-017)
select throws_ok(
  $$insert into public.sales (id, user_id, sale_date, kind, item_name, unit_price_sen, quantity, discount_sen, total_sen)
    values (gen_random_uuid(), 'aaaaaaaa-1111-1111-1111-111111111111', today_myt(), 'item', 'Kek', 1000, 2, 2500, 500)$$,
  'new row for relation "sales" violates check constraint "sales_item_shape"',
  'REQ-017: discount above qty*price is rejected'
);

-- TASK-007 / ISS-033: future receipt date (MYT) is rejected
select throws_like(
  $$insert into public.receipts (id, user_id, receipt_date, total_sen)
    values (gen_random_uuid(), 'aaaaaaaa-1111-1111-1111-111111111111', today_myt() + 1, 100)$$,
  '%RECEIPT_DATE_FUTURE%',
  'REQ-005: future receipt date is rejected (MYT trigger)'
);

-- TASK-007: MIXED_SALES_METHOD — daily after item on the same day (REQ-019)
select lives_ok(
  $$insert into public.sales (id, user_id, sale_date, kind, item_name, unit_price_sen, quantity, total_sen)
    values (gen_random_uuid(), 'aaaaaaaa-1111-1111-1111-111111111111', today_myt(), 'item', 'Kek', 1000, 2, 2000)$$,
  'valid item sale accepted'
);
select throws_ok(
  $$insert into public.sales (id, user_id, sale_date, kind, total_sen)
    values (gen_random_uuid(), 'aaaaaaaa-1111-1111-1111-111111111111', today_myt(), 'daily_total', 5000)$$,
  'MIXED_SALES_METHOD',
  'REQ-019: daily total after item sales the same day is rejected'
);

-- TASK-007 / ISS-032: dessert name uniqueness (case/space-insensitive)
select lives_ok(
  $$insert into public.desserts (user_id, name, price_sen)
    values ('aaaaaaaa-1111-1111-1111-111111111111', 'Kek Lapis', 1200)$$,
  'valid dessert accepted'
);
select throws_like(
  $$insert into public.desserts (user_id, name, price_sen)
    values ('aaaaaaaa-1111-1111-1111-111111111111', '  kek lapis ', 900)$$,
  '%desserts_name_unique%',
  'ISS-032: duplicate dessert name (case/space variant) is rejected'
);

-- TASK-008: has_current_consent is false before agreeing (TEST-049 premise)
select set_config('role', 'authenticated', true);
select set_config('request.jwt.claims',
  json_build_object('sub', 'aaaaaaaa-1111-1111-1111-111111111111', 'role', 'authenticated')::text, true);
select is(
  (select public.has_current_consent()),
  false,
  'TEST-049 premise: no consent row -> has_current_consent() false'
);

-- after agreeing, it is true (FUNC-005 write path)
insert into public.consents (user_id, notice_version, choice)
values ('aaaaaaaa-1111-1111-1111-111111111111',
  (select value::int from public.app_config where key = 'notice_version'), 'agree');
select is(
  (select public.has_current_consent()),
  true,
  'TEST-049: agree row -> has_current_consent() true'
);

-- Another user's consent does not leak (TEST-032 premise)
select set_config('request.jwt.claims',
  json_build_object('sub', 'aaaaaaaa-2222-2222-2222-222222222222', 'role', 'authenticated')::text, true);
select is(
  (select public.has_current_consent()),
  false,
  'TEST-032 premise: user B does not inherit user A consent'
);

-- reset role for the demo-function checks
select set_config('role', 'postgres', true);
reset request.jwt.claims;

-- TASK-009: demo functions refuse non-anonymous callers
select throws_ok(
  $$select public.seed_demo_data()$$,
  'Demo functions are for anonymous demo users only',
  'TASK-009: seed_demo_data refuses non-anonymous callers'
);
select throws_ok(
  $$select public.reset_demo_data()$$,
  'Demo functions are for anonymous demo users only',
  'TASK-009: reset_demo_data refuses non-anonymous callers'
);

-- REQ-013: version increments on update
insert into public.receipts (id, user_id, receipt_date, total_sen)
values ('bbbbbbbb-1111-1111-1111-111111111111', 'aaaaaaaa-1111-1111-1111-111111111111', today_myt(), 1000);
update public.receipts set total_sen = 2000
where id = 'bbbbbbbb-1111-1111-1111-111111111111';
select is(
  (select version from public.receipts where id = 'bbbbbbbb-1111-1111-1111-111111111111'),
  2,
  'REQ-013: version increments on update'
);

-- FUNC-007 premise: upsert on the same id does not duplicate
insert into public.receipts (id, user_id, receipt_date, total_sen)
values ('cccccccc-1111-1111-1111-111111111111', 'aaaaaaaa-1111-1111-1111-111111111111', today_myt(), 3000)
on conflict (id) do nothing;
insert into public.receipts (id, user_id, receipt_date, total_sen)
values ('cccccccc-1111-1111-1111-111111111111', 'aaaaaaaa-1111-1111-1111-111111111111', today_myt(), 3000)
on conflict (id) do nothing;
select is(
  (select count(*)::int from public.receipts where id = 'cccccccc-1111-1111-1111-111111111111'),
  1,
  'FUNC-007 premise: idempotent insert keeps exactly one row'
);


-- FQ-013: persistent resit numbering. Deleting an earlier sale must NOT
-- renumber resits already assigned.
insert into public.sales (id, user_id, sale_date, kind, item_name, unit_price_sen, quantity, total_sen)
values
  ('dddddddd-0001-0000-0000-000000000001', 'aaaaaaaa-1111-1111-1111-111111111111', today_myt() - 2, 'item', 'A', 100, 1, 100),
  ('dddddddd-0001-0000-0000-000000000002', 'aaaaaaaa-1111-1111-1111-111111111111', today_myt() - 1, 'item', 'B', 100, 1, 100),
  ('dddddddd-0001-0000-0000-000000000003', 'aaaaaaaa-1111-1111-1111-111111111111', today_myt(), 'item', 'C', 100, 1, 100);

select set_config('role', 'authenticated', true);
select set_config('request.jwt.claims',
  json_build_object('sub', 'aaaaaaaa-1111-1111-1111-111111111111', 'role', 'authenticated')::text, true);

select is(
  (select public.assign_resit_no('dddddddd-0001-0000-0000-000000000002')),
  1,
  'FQ-013: first assigned resit number is 1'
);
select is(
  (select public.assign_resit_no('dddddddd-0001-0000-0000-000000000003')),
  2,
  'FQ-013: second assigned resit number is 2'
);
select is(
  (select public.assign_resit_no('dddddddd-0001-0000-0000-000000000003')),
  2,
  'FQ-013: re-requesting the same sale returns the same number'
);

delete from public.sales where id = 'dddddddd-0001-0000-0000-000000000002';
select is(
  (select resit_no from public.sales where id = 'dddddddd-0001-0000-0000-000000000003'),
  2,
  'FQ-013: deleting an earlier sale does NOT renumber existing resits'
);

-- switch to user B FIRST, consent (RLS requires it for sales writes), then insert
select set_config('request.jwt.claims',
  json_build_object('sub', 'aaaaaaaa-2222-2222-2222-222222222222', 'role', 'authenticated')::text, true);
insert into public.consents (user_id, notice_version, choice)
values ('aaaaaaaa-2222-2222-2222-222222222222',
  (select value::int from public.app_config where key = 'notice_version'), 'agree');
insert into public.sales (id, user_id, sale_date, kind, item_name, unit_price_sen, quantity, total_sen)
values ('dddddddd-0001-0000-0000-000000000004', 'aaaaaaaa-2222-2222-2222-222222222222', today_myt(), 'item', 'X', 100, 1, 100);
select throws_ok(
  $$select public.assign_resit_no('dddddddd-0001-0000-0000-000000000003')$$,
  'NOT_FOUND',
  'FQ-013: another user cannot number someone else sale'
);

select set_config('role', 'postgres', true);
reset request.jwt.claims;

select finish();

rollback;
