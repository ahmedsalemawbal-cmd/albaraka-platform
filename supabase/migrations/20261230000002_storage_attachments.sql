-- =============================================================================
-- 0002 · التخزين والمرفقات
-- =============================================================================
-- حاويتان:
--   public-media : عامة القراءة، لصور الموقع والمعرض وشعارات الشركاء والإصدارات المنشورة.
--   attachments  : خاصة، لمستندات النظام (فواتير، محاضر، اتفاقيات، شواهد...) وتُقرأ بروابط موقّعة.
-- مسار الملف يبدأ دائمًا بنوع الكيان، ومنه تُعرف الوحدة والصلاحية:
--   attachments  : {entity_type}/{entity_id}/{uuid}-{name}
--   public-media : {area}/{uuid}.{ext}   حيث area ∈ (site, news, pages, publications, media, partners, initiatives)

-- خريطة نوع الكيان/المنطقة إلى الوحدة
create or replace function private.entity_module(p_entity text)
returns public.app_module
language sql
immutable
as $$
  select case p_entity
    when 'site'                    then 'content'
    when 'pages'                   then 'content'
    when 'news'                    then 'content'
    when 'publications'            then 'content'
    when 'media'                   then 'media'
    when 'media_items'             then 'media'
    when 'media_albums'            then 'media'
    when 'initiatives'             then 'initiatives'
    when 'volunteers'              then 'volunteers'
    when 'beneficiaries'           then 'beneficiaries'
    when 'benefit_records'         then 'beneficiaries'
    when 'food_receipts'           then 'food'
    when 'food_distributions'      then 'food'
    when 'food_sources'            then 'food'
    when 'partners'                then 'partners'
    when 'partner_agreements'      then 'partners'
    when 'partner_correspondence'  then 'partners'
    when 'tasks'                   then 'admin_affairs'
    when 'letters'                 then 'admin_affairs'
    when 'archive_documents'       then 'admin_affairs'
    when 'revenues'                then 'finance'
    when 'expenses'                then 'finance'
    when 'budgets'                 then 'finance'
    when 'meetings'                then 'governance'
    when 'policies'                then 'governance'
    when 'governance_indicators'   then 'governance'
    when 'compliance_deadlines'    then 'governance'
    when 'avatars'                 then 'users'
    else null
  end::public.app_module;
$$;
grant execute on function private.entity_module(text) to authenticated, service_role;

create or replace function private.can_attach(p_module public.app_module)
returns boolean
language sql
stable
as $$
  select public.has_permission(p_module, 'create') or public.has_permission(p_module, 'update');
$$;
grant execute on function private.can_attach(public.app_module) to authenticated, service_role;

create or replace function private.try_uuid(p_text text)
returns uuid
language plpgsql
immutable
as $$
begin
  return p_text::uuid;
exception when others then
  return null;
end;
$$;
grant execute on function private.try_uuid(text) to authenticated, service_role;

-- هل يستطيع المستخدم الحالي قراءة سجل معيّن؟ (للمرفقات: تراعي السرية وملكية المهام)
-- plpgsql: الجداول المشار إليها تُنشأ في ترحيلات لاحقة، وتُحل أسماؤها وقت التنفيذ.
create or replace function private.can_read_entity(p_type text, p_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_type = 'archive_documents' then
    return public.has_permission('admin_affairs', 'read') and exists (
      select 1 from public.archive_documents d
      where d.id = p_id
        and (d.confidentiality = 'normal' or public.has_role('admin') or public.has_role('manager')));
  elsif p_type = 'tasks' then
    return exists (
      select 1 from public.tasks t
      where t.id = p_id
        and (public.has_permission('admin_affairs', 'read') or t.assignee_id = auth.uid() or t.created_by = auth.uid()));
  end if;
  return public.has_permission(private.entity_module(p_type), 'read');
end;
$$;
grant execute on function private.can_read_entity(text, uuid) to authenticated, service_role;

-- هل يستطيع المستخدم الحالي إرفاق ملف بسجل معيّن؟
create or replace function private.can_attach_entity(p_type text, p_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_type = 'archive_documents' then
    return private.can_attach('admin_affairs') and private.can_read_entity(p_type, p_id);
  elsif p_type = 'tasks' then
    return exists (
      select 1 from public.tasks t
      where t.id = p_id
        and (public.has_permission('admin_affairs', 'update') or t.assignee_id = auth.uid() or t.created_by = auth.uid()));
  elsif p_type in ('site', 'pages', 'news', 'publications', 'media', 'partners', 'initiatives', 'avatars') and p_id is null then
    -- مسارات الحاوية العامة لا تحمل معرّف سجل
    return private.can_attach(private.entity_module(p_type));
  end if;
  return private.can_attach(private.entity_module(p_type));
end;
$$;
grant execute on function private.can_attach_entity(text, uuid) to authenticated, service_role;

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
create policy "attachments: read by module permission" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'attachments'
    and private.can_read_entity((storage.foldername(name))[1], private.try_uuid((storage.foldername(name))[2]))
  );

create policy "attachments: upload by module permission" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'attachments'
    and private.can_attach_entity((storage.foldername(name))[1], private.try_uuid((storage.foldername(name))[2]))
  );

create policy "attachments: update by module permission" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'attachments'
    and public.has_permission(private.entity_module((storage.foldername(name))[1]), 'update')
  );

create policy "attachments: delete by module permission or uploader" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'attachments'
    and (
      public.has_permission(private.entity_module((storage.foldername(name))[1]), 'delete')
      or owner_id = (select auth.uid())::text
    )
  );

create policy "public-media: list" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'public-media');

create policy "public-media: upload by module permission" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'public-media'
    and private.can_attach(private.entity_module((storage.foldername(name))[1]))
  );

create policy "public-media: update by module permission" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'public-media'
    and public.has_permission(private.entity_module((storage.foldername(name))[1]), 'update')
  );

create policy "public-media: delete by module permission or uploader" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'public-media'
    and (
      public.has_permission(private.entity_module((storage.foldername(name))[1]), 'delete')
      or owner_id = (select auth.uid())::text
    )
  );

-- -----------------------------------------------------------------------------
-- جدول المرفقات العام (يرتبط بأي سجل في النظام)
-- -----------------------------------------------------------------------------
create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id uuid not null,
  module public.app_module not null,
  bucket text not null default 'attachments' check (bucket in ('attachments', 'public-media')),
  storage_path text not null unique,
  file_name text not null check (char_length(file_name) <= 255),
  mime_type text,
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  description text check (description is null or char_length(description) <= 500),
  uploaded_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index attachments_entity_idx on public.attachments (entity_type, entity_id);
comment on table public.attachments is 'مرفقات السجلات (مستندات، فواتير، محاضر، شواهد). الملف نفسه في التخزين.';

create or replace function private.prepare_attachment()
returns trigger
language plpgsql
as $$
begin
  new.module := private.entity_module(new.entity_type);
  if new.module is null then
    raise exception 'نوع كيان غير معروف للمرفق: %', new.entity_type using errcode = '22023';
  end if;
  if split_part(new.storage_path, '/', 1) <> new.entity_type
     or split_part(new.storage_path, '/', 2) <> new.entity_id::text then
    raise exception 'مسار المرفق لا يطابق السجل' using errcode = '22023';
  end if;
  if auth.uid() is not null then
    new.uploaded_by := auth.uid();
  end if;
  return new;
end;
$$;

create trigger prepare_attachment before insert on public.attachments
  for each row execute function private.prepare_attachment();
create trigger audit_row after insert or update or delete on public.attachments
  for each row execute function private.audit_row();

alter table public.attachments enable row level security;

create policy attachments_read on public.attachments for select to authenticated
  using (private.can_read_entity(entity_type, entity_id));
create policy attachments_insert on public.attachments for insert to authenticated
  with check (private.can_attach_entity(entity_type, entity_id));
create policy attachments_update on public.attachments for update to authenticated
  using (public.has_permission(module, 'update'))
  with check (public.has_permission(module, 'update'));
create policy attachments_delete on public.attachments for delete to authenticated
  using (public.has_permission(module, 'delete') or uploaded_by = (select auth.uid()));

-- عند حذف سجل، تُحذف صفوف مرفقاته (الملفات نفسها تحذفها الواجهة قبل الحذف، وسكربت التنظيف يلتقط أي ملف يتيم)
create or replace function private.cleanup_attachments()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.attachments where entity_type = tg_table_name and entity_id = old.id;
  return null;
end;
$$;
