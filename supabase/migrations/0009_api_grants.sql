-- 0009 · FQ-106: explicit table privileges for the Data API roles.
--
-- Newer hosted Supabase projects no longer grant table privileges on new
-- public tables to anon / authenticated / service_role automatically (the
-- local Docker stack still does). Without these grants every request on the
-- live project failed with "permission denied for table app_config" (403).
--
-- Row-level security (0002, 0006, 0007, 0008) still decides WHICH rows a user
-- may touch; these grants only allow the roles to reach the tables at all.
-- All policies are written "to authenticated" (the judge demo signs in
-- anonymously but still has the authenticated role), so anon gets nothing.
-- ai_reserve_call stays service_role-only (0008); no function grants change.

grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete on
  public.profiles,
  public.app_config,
  public.consents,
  public.receipts,
  public.desserts,
  public.sales,
  public.ai_usage,
  public.data_requests
to authenticated;

grant all privileges on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;

-- Tables added by later migrations get the same treatment automatically.
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant all privileges on tables to service_role;
alter default privileges in schema public
  grant usage, select on sequences to authenticated, service_role;
