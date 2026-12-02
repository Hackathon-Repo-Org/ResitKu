-- FQ-013 · persistent resit numbering (ISS-016).
-- The number is stored ONCE on the sale when the first resit is made and never
-- recomputed, so deleting an earlier sale cannot renumber resits already given
-- to buyers. assign_resit_no is security definer so the read-then-write is atomic.

alter table public.sales
  add column if not exists resit_no int null;

-- One number per user, no duplicates (unique where set: nulls are allowed many).
create unique index if not exists sales_resit_no_per_user
  on public.sales (user_id, resit_no) where resit_no is not null;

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
  select user_id into v_user from public.sales where id = sale_id;
  if v_user is null then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_user <> auth.uid() then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;

  select resit_no into v_no from public.sales where id = sale_id;
  if v_no is not null then
    return v_no;  -- already numbered; never renumber
  end if;

  select coalesce(max(resit_no), 0) + 1 into v_no
  from public.sales where user_id = v_user;

  update public.sales set resit_no = v_no where id = sale_id;
  return v_no;
end;
$$;
