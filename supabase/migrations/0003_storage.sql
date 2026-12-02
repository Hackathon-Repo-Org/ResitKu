-- TASK-008 · 0003_storage.sql · private receipt-photos bucket (REQ-047)
-- Objects live at {user_id}/{receipt_id}.jpg and {user_id}/{receipt_id}_thumb.jpg.
-- Displayed via signed URLs (1 hour) created by the API layer (FUNC-010/011).
-- After deletion the object no longer exists, so old links stop working (TEST-019).

insert into storage.buckets (id, name, public)
values ('receipt-photos', 'receipt-photos', false)
on conflict (id) do nothing;

-- Owners manage objects only inside their own folder.

drop policy if exists receipt_photos_owner_select on storage.objects;
create policy receipt_photos_owner_select on storage.objects
  for select to authenticated
  using (bucket_id = 'receipt-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists receipt_photos_owner_insert on storage.objects;
create policy receipt_photos_owner_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'receipt-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists receipt_photos_owner_update on storage.objects;
create policy receipt_photos_owner_update on storage.objects
  for update to authenticated
  using (bucket_id = 'receipt-photos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'receipt-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists receipt_photos_owner_delete on storage.objects;
create policy receipt_photos_owner_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'receipt-photos' and (storage.foldername(name))[1] = auth.uid()::text);
