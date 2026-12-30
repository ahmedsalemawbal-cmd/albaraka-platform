-- =============================================================================
-- كائنات تعيش في مخططات Supabase المُدارة (auth و storage):
-- مشغّلات حسابات الدخول، والحاويات، وسياسات التخزين.
--
-- الملف مكتوب ليُعاد تشغيله بأمان (idempotent)؛ لأن أداة النسخ الاحتياطي (supabase db dump)
-- لا تصدّر هذه المخططات، فيُطبَّق هذا الملف مرة أخرى بعد الاستعادة (انظر scripts/backup/restore-db.sh).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- حسابات الدخول
-- -----------------------------------------------------------------------------
create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create or replace trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute function private.sync_user_email();

-- -----------------------------------------------------------------------------
-- الحاويات
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('public-media', 'public-media', true, 10485760,
    array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'application/pdf']),
  ('attachments', 'attachments', false, 26214400, null)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- -----------------------------------------------------------------------------
-- سياسات التخزين
-- -----------------------------------------------------------------------------
drop policy if exists "attachments: read by module permission" on storage.objects;
create policy "attachments: read by module permission" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'attachments'
    and private.can_read_entity((storage.foldername(name))[1], private.try_uuid((storage.foldername(name))[2]))
  );

drop policy if exists "attachments: upload by module permission" on storage.objects;
create policy "attachments: upload by module permission" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'attachments'
    and private.can_attach_entity((storage.foldername(name))[1], private.try_uuid((storage.foldername(name))[2]))
  );

drop policy if exists "attachments: update by module permission" on storage.objects;
create policy "attachments: update by module permission" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'attachments'
    and public.has_permission(private.entity_module((storage.foldername(name))[1]), 'update')
  );

drop policy if exists "attachments: delete by module permission or uploader" on storage.objects;
create policy "attachments: delete by module permission or uploader" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'attachments'
    and (
      public.has_permission(private.entity_module((storage.foldername(name))[1]), 'delete')
      or owner_id = (select auth.uid())::text
    )
  );

drop policy if exists "public-media: list" on storage.objects;
create policy "public-media: list" on storage.objects
  for select to authenticated
  using (bucket_id = 'public-media' and public.is_staff());

drop policy if exists "public-media: upload by module permission" on storage.objects;
create policy "public-media: upload by module permission" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'public-media'
    and private.can_attach(private.entity_module((storage.foldername(name))[1]))
  );

drop policy if exists "public-media: update by module permission" on storage.objects;
create policy "public-media: update by module permission" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'public-media'
    and public.has_permission(private.entity_module((storage.foldername(name))[1]), 'update')
  );

drop policy if exists "public-media: delete by module permission or uploader" on storage.objects;
create policy "public-media: delete by module permission or uploader" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'public-media'
    and (
      public.has_permission(private.entity_module((storage.foldername(name))[1]), 'delete')
      or owner_id = (select auth.uid())::text
    )
  );
