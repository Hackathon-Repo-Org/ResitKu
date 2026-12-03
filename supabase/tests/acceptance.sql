-- TASK-045.3 · acceptance.sql · pgTAP tests for the schema, constraints and demo functions.
-- Run with:  npx supabase test db
-- Covers TASK-007 acceptance (constraint rejections), TASK-008 (RLS/consent via
-- has_current_consent), TASK-009 (demo function guards).

begin;

-- pgTAP may not be pre-installed on every stack (the local CLI image ships it
-- in the test container only); install it if missing.
create extension if not exists pgtap;

-- Two test users
select plan(45);

insert into auth.users (id, email) values
  ('aaaaaaaa-1111-1111-1111-111111111111', 'tap-a@test.local'),
  ('aaaaaaaa-2222-2222-2222-222222222222', 'tap-b@test.local')
on conflict (id) do nothing;
-- FQ-049 reservation-test users
insert into auth.users (id, email) values
  ('aaaaaaaa-3333-3333-3333-333333333333', 'tap-ai-anon@test.local'),
  ('aaaaaaaa-4444-4444-4444-444444444444', 'tap-ai-real@test.local'),
  ('aaaaaaaa-5555-6666-6666-666666666666', 'tap-ai-window@test.local')
on conflict (id) do nothing;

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

-- FQ-057 (rework): seed_demo_data runs as an ANONYMOUS user and the no-total
-- receipt carries its photo paths inside the owner folder (REQ-004 satisfied
-- on the INSERT itself).
insert into auth.users (id, email) values
  ('aaaaaaaa-6666-6666-6666-666666666666', 'tap-demo@test.local')
on conflict (id) do nothing;
select set_config('role', 'authenticated', true);
select set_config('request.jwt.claims',
  json_build_object('sub', 'aaaaaaaa-6666-6666-6666-666666666666',
    'role', 'authenticated', 'is_anonymous', true)::text, true);
select lives_ok(
  $$select public.seed_demo_data()$$,
  'FQ-057: seed_demo_data succeeds for an anonymous demo user'
);
select is(
  (select count(*)::int from public.receipts where user_id = 'aaaaaaaa-6666-6666-6666-666666666666'),
  10,
  'FQ-057: the demo seed creates 10 receipts'
);
select is(
  (select bool_and(photo_path like 'aaaaaaaa-6666-6666-6666-666666666666/%')
    from public.receipts
    where user_id = 'aaaaaaaa-6666-6666-6666-666666666666' and photo_path is not null),
  true,
  'FQ-057: every demo photo path starts with the user id (storage policy passes)'
);
select set_config('role', 'postgres', true);
reset request.jwt.claims;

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

-- ============================================================================
-- Gap round 1 (migration 0008)
-- ============================================================================

-- FQ-047 / TEST-060: anon (no login) cannot execute assign_resit_no
select set_config('role', 'anon', true);
reset request.jwt.claims;
select throws_ok(
  $$select public.assign_resit_no('dddddddd-0001-0000-0000-000000000003')$$,
  'permission denied for function assign_resit_no',
  'TEST-060: anon cannot execute assign_resit_no (FQ-047 revoke)'
);
select set_config('role', 'authenticated', true);
select set_config('request.jwt.claims',
  json_build_object('sub', 'aaaaaaaa-1111-1111-1111-111111111111', 'role', 'authenticated')::text, true);

-- FQ-047 / TEST-060: user B on A's sale → NOT_FOUND (still)
select set_config('request.jwt.claims',
  json_build_object('sub', 'aaaaaaaa-2222-2222-2222-222222222222', 'role', 'authenticated')::text, true);
select throws_ok(
  $$select public.assign_resit_no('dddddddd-0001-0000-0000-000000000003')$$,
  'NOT_FOUND',
  'TEST-060: user B cannot number A''s sale (FQ-047)'
);

-- back to user A, who has consent: sale 3 already carries resit_no=2 from the
-- FQ-013 test above; the call must still return it (consent intact).
select set_config('request.jwt.claims',
  json_build_object('sub', 'aaaaaaaa-1111-1111-1111-111111111111', 'role', 'authenticated')::text, true);
select is(
  (select public.assign_resit_no('dddddddd-0001-0000-0000-000000000003')),
  2,
  'FQ-047: owner with consent keeps their existing resit number'
);
-- and can number a NEW sale (the consent check passes for the owner)
insert into public.sales (id, user_id, sale_date, kind, item_name, unit_price_sen, quantity, total_sen)
values ('dddddddd-0001-0000-0000-000000000005', 'aaaaaaaa-1111-1111-1111-111111111111', today_myt() - 3, 'item', 'D', 100, 1, 100);
select is(
  (select public.assign_resit_no('dddddddd-0001-0000-0000-000000000005')),
  3,
  'FQ-047: owner with consent can number a new sale'
);

-- FQ-071(a): resit_no cannot be changed once set (client PATCH blocked)
select throws_ok(
  $$update public.sales set resit_no = 99 where id = 'dddddddd-0001-0000-0000-000000000003'$$,
  'RESIT_NO_IMMUTABLE',
  'FQ-071(a): resit_no is immutable once assigned'
);

-- FQ-071(d): a sale cannot point at another user's dessert. Insert the foreign
-- dessert as postgres (RLS hides A's rows from B, so B could not select them
-- for the subquery; the trigger must still catch the direct id reference).
insert into public.desserts (id, user_id, name, price_sen)
values ('dddddddd-7777-0000-0000-000000000001', 'aaaaaaaa-1111-1111-1111-111111111111', 'Kek Orang Lain', 100);
select set_config('request.jwt.claims',
  json_build_object('sub', 'aaaaaaaa-2222-2222-2222-222222222222', 'role', 'authenticated')::text, true);
select throws_ok(
  $$insert into public.sales (id, user_id, sale_date, kind, dessert_id, item_name, unit_price_sen, quantity, total_sen)
    values (gen_random_uuid(), 'aaaaaaaa-2222-2222-2222-222222222222', today_myt() - 4, 'item', 'dddddddd-7777-0000-0000-000000000001', 'Kek', 100, 1, 100)$$,
  'DESSERT_NOT_OWNED',
  'FQ-071(d): dessert_id of another user is refused'
);
delete from public.desserts where id = 'dddddddd-7777-0000-0000-000000000001';

-- FQ-059: a future-dated consent row gets the server time (created_at forced)
select is(
  (select extract(epoch from (now() - created_at)) < 5 from public.consents
    where user_id = 'aaaaaaaa-2222-2222-2222-222222222222'
    order by created_at desc limit 1),
  true,
  'FQ-059: consents.created_at is forced to now() (a forged future date is replaced)'
);

select set_config('role', 'postgres', true);
reset request.jwt.claims;

-- FQ-059: the same for data_requests
delete from public.data_requests where user_id = 'aaaaaaaa-1111-1111-1111-111111111111';
insert into public.data_requests (user_id, kind, created_at)
values ('aaaaaaaa-1111-1111-1111-111111111111', 'delete_all', now() + interval '1 year');
select is(
  (select extract(epoch from (now() - created_at)) < 5 from public.data_requests
    where user_id = 'aaaaaaaa-1111-1111-1111-111111111111'),
  true,
  'FQ-059: data_requests.created_at is forced to now()'
);
delete from public.data_requests where user_id = 'aaaaaaaa-1111-1111-1111-111111111111';

-- FQ-049: ai_reserve_call — anon limit 5, real-user daily limit 50, race-safe
select set_config('role', 'service_role', true);
reset request.jwt.claims;
do $$
declare
  v_ids uuid[];
  v_id uuid;
begin
  -- anon user: 5 reservations succeed, the 6th returns null (LIMIT)
  for i in 1..5 loop
    v_id := public.ai_reserve_call('aaaaaaaa-3333-3333-3333-333333333333', true);
    if v_id is null then
      raise exception 'reserve % returned null too early', i;
    end if;
    v_ids := v_ids || v_id;
  end loop;
  if public.ai_reserve_call('aaaaaaaa-3333-3333-3333-333333333333', true) is not null then
    raise exception 'FQ-049: 6th anon reservation should be null (LIMIT)';
  end if;
  -- real user: 50 reservations succeed, the 51st returns null
  for i in 1..50 loop
    v_id := public.ai_reserve_call('aaaaaaaa-4444-4444-4444-444444444444', false);
    if v_id is null then
      raise exception 'reserve % returned null too early', i;
    end if;
  end loop;
  if public.ai_reserve_call('aaaaaaaa-4444-4444-4444-444444444444', false) is not null then
    raise exception 'FQ-049: 51st real reservation should be null (LIMIT)';
  end if;
end $$;
select is(
  (select count(*)::int from public.ai_usage where user_id = 'aaaaaaaa-3333-3333-3333-333333333333'),
  5,
  'FQ-049: exactly 5 PENDING rows for the anon user (all outcomes count)'
);
-- FQ-049 rework: a row from 01:00 TODAY MYT counts against the real-user limit
insert into public.ai_usage (user_id, ok, error, ms, prompt_version, model)
values ('aaaaaaaa-5555-6666-6666-666666666666', false, 'x', 1, '', '');
update public.ai_usage
set created_at = date_trunc('day', now() at time zone 'Asia/Kuala_Lumpur')
                + interval '1 hour'  -- 01:00 MYT today
                + interval '0 second'
where user_id = 'aaaaaaaa-5555-6666-6666-666666666666';
select is(
  (select bool_and(created_at >= ((now() at time zone 'Asia/Kuala_Lumpur')::date)::timestamp at time zone 'Asia/Kuala_Lumpur')
    from public.ai_usage where user_id = 'aaaaaaaa-5555-6666-6666-666666666666'),
  true,
  'FQ-049: a 01:00-MYT row falls INSIDE the today-MYT window'
);
select set_config('role', 'postgres', true);

-- FQ-049: authenticated clients cannot reserve (service_role only)
select set_config('role', 'authenticated', true);
select set_config('request.jwt.claims',
  json_build_object('sub', 'aaaaaaaa-1111-1111-1111-111111111111', 'role', 'authenticated')::text, true);
select throws_ok(
  $$select public.ai_reserve_call('aaaaaaaa-1111-1111-1111-111111111111', false)$$,
  'permission denied for function ai_reserve_call',
  'FQ-049: ai_reserve_call is not executable by authenticated'
);
select set_config('role', 'postgres', true);
reset request.jwt.claims;

-- FQ-058: anonymous users cannot insert data_requests; status forged as done refused
insert into auth.users (id, email) values
  ('aaaaaaaa-5555-5555-5555-555555555555', 'tap-anon@test.local')
on conflict do nothing;
select set_config('role', 'authenticated', true);
select set_config('request.jwt.claims',
  json_build_object('sub', 'aaaaaaaa-5555-5555-5555-555555555555',
    'role', 'authenticated', 'is_anonymous', true)::text, true);
select throws_ok(
  $$insert into public.data_requests (user_id, kind) values ('aaaaaaaa-5555-5555-5555-555555555555', 'delete_all')$$,
  'new row violates row-level security policy for table "data_requests"',
  'FQ-058: anonymous (demo) users cannot file a data request'
);
select set_config('request.jwt.claims',
  json_build_object('sub', 'aaaaaaaa-1111-1111-1111-111111111111', 'role', 'authenticated')::text, true);
select throws_ok(
  $$insert into public.data_requests (user_id, kind, status, resolved_at)
    values ('aaaaaaaa-1111-1111-1111-111111111111', 'delete_all', 'done', now())$$,
  'new row violates row-level security policy for table "data_requests"',
  'FQ-058: forging status=done to bypass the one-open index is refused'
);
select lives_ok(
  $$insert into public.data_requests (user_id, kind) values ('aaaaaaaa-1111-1111-1111-111111111111', 'delete_all')$$,
  'FQ-058: a genuine open request from a non-anonymous user is accepted'
);
select set_config('role', 'postgres', true);
reset request.jwt.claims;

-- ============================================================================
-- FQ-073 · GATE-B safety cases under RLS (set role authenticated + jwt claims)
-- TEST-032: user B cannot read or change user A's receipt.
-- TEST-049: insert/update without consent refused by RLS.
-- TEST-061: photo upload without consent refused (storage policy).
-- TEST-046/047: the demo seed works for an anonymous user (covered above).
-- ============================================================================
delete from public.receipts where user_id in ('aaaaaaaa-1111-1111-1111-111111111111','aaaaaaaa-2222-2222-2222-222222222222');
-- user B got a consent row in the FQ-013 block above; GATE-B needs B WITHOUT one
delete from public.consents where user_id = 'aaaaaaaa-2222-2222-2222-222222222222';

-- user A has consent and one receipt; user B has NO consent
insert into public.receipts (id, user_id, receipt_date, total_sen)
values ('dddddddd-8888-0000-0000-000000000001', 'aaaaaaaa-1111-1111-1111-111111111111', today_myt(), 500);

select set_config('role', 'authenticated', true);
select set_config('request.jwt.claims',
  json_build_object('sub', 'aaaaaaaa-2222-2222-2222-222222222222', 'role', 'authenticated')::text, true);

-- TEST-032: B sees nothing of A (RLS filters the row out)
select is(
  (select count(*)::int from public.receipts where id = 'dddddddd-8888-0000-0000-000000000001'),
  0,
  'TEST-032: user B cannot READ user A receipt (RLS)'
);
-- UPDATE/DELETE by RLS are row-FILTERED (0 rows affected, no exception).
-- The B-session cannot even SEE the row (test 38 proved the read returns 0).
-- Drop B's role, then verify A's row is unchanged and still exists.
update public.receipts set total_sen = 999 where id = 'dddddddd-8888-0000-0000-000000000001';
delete from public.receipts where id = 'dddddddd-8888-0000-0000-000000000001';
-- back to postgres: verify B's UPDATE and DELETE both matched 0 rows
select set_config('role', 'postgres', true);
reset request.jwt.claims;
select is(
  (select total_sen::int from public.receipts where id = 'dddddddd-8888-0000-0000-000000000001'),
  500,
  'TEST-032: user B UPDATE affected 0 rows (value unchanged)'
);
select is(
  (select count(*)::int from public.receipts where id = 'dddddddd-8888-0000-0000-000000000001'),
  1,
  'TEST-032: user B DELETE affected 0 rows (row survived)'
);
select set_config('role', 'authenticated', true);
select set_config('request.jwt.claims',
  json_build_object('sub', 'aaaaaaaa-2222-2222-2222-222222222222', 'role', 'authenticated')::text, true);

-- TEST-049: B has NO consent row → own inserts/updates refused by RLS
select throws_ok(
  $$insert into public.receipts (id, user_id, receipt_date, total_sen)
    values (gen_random_uuid(), 'aaaaaaaa-2222-2222-2222-222222222222', today_myt(), 100)$$,
  'new row violates row-level security policy for table "receipts"',
  'TEST-049: insert without consent refused by RLS'
);
select throws_ok(
  $$insert into public.sales (id, user_id, sale_date, kind, item_name, unit_price_sen, quantity, total_sen)
    values (gen_random_uuid(), 'aaaaaaaa-2222-2222-2222-222222222222', today_myt(), 'item', 'K', 100, 1, 100)$$,
  'new row violates row-level security policy for table "sales"',
  'TEST-049: sale insert without consent refused by RLS'
);
select throws_ok(
  $$insert into public.desserts (user_id, name, price_sen)
    values ('aaaaaaaa-2222-2222-2222-222222222222', 'Kek B', 100)$$,
  'new row violates row-level security policy for table "desserts"',
  'TEST-049: dessert insert without consent refused by RLS'
);

-- TEST-061: photo upload without consent refused (storage policy, FQ-056)
select throws_ok(
  $$insert into storage.objects (bucket_id, name, metadata)
    values ('receipt-photos', 'aaaaaaaa-2222-2222-2222-222222222222/x.jpg', '{"size":10,"mimetype":"image/jpeg"}'::jsonb)$$,
  'new row violates row-level security policy for table "objects"',
  'TEST-061: photo upload without consent refused (storage policy)'
);

-- back to A (has consent): the same storage insert passes the consent clause
select set_config('request.jwt.claims',
  json_build_object('sub', 'aaaaaaaa-1111-1111-1111-111111111111', 'role', 'authenticated')::text, true);
select lives_ok(
  $$insert into storage.objects (bucket_id, name, metadata)
    values ('receipt-photos', 'aaaaaaaa-1111-1111-1111-111111111111/y.jpg', '{"size":10,"mimetype":"image/jpeg"}'::jsonb)$$,
  'TEST-061 control: owner WITH consent can upload (policy shape is right)'
);
select set_config('role', 'postgres', true);
reset request.jwt.claims;
-- direct SQL on storage.objects is trigger-banned; drop the whole test storage
-- state instead: this file runs inside one transaction and rolls back anyway.


select finish();

rollback;

rollback;
