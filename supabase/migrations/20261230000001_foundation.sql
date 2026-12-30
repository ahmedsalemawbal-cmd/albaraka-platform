-- =============================================================================
-- 0001 · الأساس: الهوية، الأدوار، الصلاحيات، الإعدادات، سجل العمليات، أدوات مشتركة
-- =============================================================================
-- كل الجداول في public محمية بـ RLS. الدوال الداخلية في مخطط private غير مكشوف عبر API.

-- في Supabase تُثبَّت الإضافات في مخطط extensions
create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;
alter default privileges in schema private revoke execute on functions from public;

-- -----------------------------------------------------------------------------
-- الأنواع الأساسية
-- -----------------------------------------------------------------------------
create type public.app_role as enum (
  'admin',        -- مدير النظام: كل الصلاحيات
  'manager',      -- المدير التنفيذي
  'finance',      -- المحاسب
  'operations',   -- مسؤول العمليات وحفظ النعمة
  'volunteers',   -- منسق التطوع
  'media',        -- الإعلام والمحتوى
  'governance',   -- الحوكمة والسكرتارية
  'viewer'        -- اطلاع (أعضاء المجلس)
);

create type public.app_module as enum (
  'dashboard',
  'content',        -- محتوى الموقع: الصفحات والأخبار والإصدارات
  'media',          -- معرض الصور والوسائط
  'initiatives',    -- المبادرات والبرامج
  'volunteers',     -- المتطوعون
  'beneficiaries',  -- المستفيدون وسجل الاستفادة
  'food',           -- حفظ النعمة: الاستلام والتوزيع
  'partners',       -- الشركاء والاتفاقيات والمراسلات
  'admin_affairs',  -- المهام والخطابات والأرشفة ورسائل التواصل
  'finance',        -- الإيرادات والمصروفات والميزانيات
  'governance',     -- المحاضر والسياسات والمؤشرات والمواعيد
  'reports',        -- التقارير
  'users',          -- المستخدمون والأدوار
  'settings',       -- الإعدادات
  'audit'           -- سجل العمليات
);

-- -----------------------------------------------------------------------------
-- الملفات الشخصية والأدوار
-- -----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  email text,
  phone text check (phone is null or char_length(phone) <= 20),
  job_title text check (job_title is null or char_length(job_title) <= 120),
  avatar_path text,
  is_active boolean not null default true,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.profiles is 'بيانات مستخدمي النظام الداخلي (فريق الجمعية).';

create table public.user_roles (
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.app_role not null,
  granted_at timestamptz not null default now(),
  granted_by uuid references public.profiles (id) on delete set null,
  primary key (user_id, role)
);
comment on table public.user_roles is 'أدوار المستخدمين. يمكن للمستخدم أن يحمل أكثر من دور.';

create table public.role_permissions (
  role public.app_role not null,
  module public.app_module not null,
  can_read boolean not null default false,
  can_create boolean not null default false,
  can_update boolean not null default false,
  can_delete boolean not null default false,
  primary key (role, module)
);
comment on table public.role_permissions is 'مصفوفة الصلاحيات: ماذا يستطيع كل دور في كل وحدة. دور admin يملك كل الصلاحيات دائمًا.';

-- -----------------------------------------------------------------------------
-- دوال الصلاحيات (تُستخدم في سياسات RLS)
-- -----------------------------------------------------------------------------
create or replace function public.has_role(p_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id and p.is_active
    where ur.user_id = auth.uid() and ur.role = p_role
  );
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id and p.is_active
    where ur.user_id = auth.uid()
  );
$$;

create or replace function public.has_permission(p_module public.app_module, p_action text default 'read')
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select bool_or(
      ur.role = 'admin'
      or case p_action
           when 'read'   then rp.can_read
           when 'create' then rp.can_create
           when 'update' then rp.can_update
           when 'delete' then rp.can_delete
           else false
         end
    )
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id and p.is_active
    left join public.role_permissions rp on rp.role = ur.role and rp.module = p_module
    where ur.user_id = auth.uid()
      and p_module is not null
  ), false);
$$;
comment on function public.has_permission is 'هل للمستخدم الحالي صلاحية (read/create/update/delete) على الوحدة؟';

create or replace function public.my_access()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'profile', (select to_jsonb(p) from public.profiles p where p.id = auth.uid()),
    'roles', coalesce((select jsonb_agg(ur.role order by ur.role) from public.user_roles ur where ur.user_id = auth.uid()), '[]'::jsonb),
    'permissions', (
      select jsonb_object_agg(m::text, jsonb_build_object(
        'read',   public.has_permission(m, 'read'),
        'create', public.has_permission(m, 'create'),
        'update', public.has_permission(m, 'update'),
        'delete', public.has_permission(m, 'delete')
      ))
      from unnest(enum_range(null::public.app_module)) as m
    )
  );
$$;
comment on function public.my_access is 'الملف الشخصي والأدوار والصلاحيات للمستخدم الحالي، تستخدمها الواجهة لإظهار القوائم.';

create or replace function public.set_user_roles(p_user_id uuid, p_roles public.app_role[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not public.has_permission('users', 'update') then
    raise exception 'لا تملك صلاحية إدارة المستخدمين' using errcode = '42501';
  end if;
  if p_user_id = auth.uid() and public.has_role('admin') and not ('admin' = any (coalesce(p_roles, '{}'))) then
    raise exception 'لا يمكنك إزالة دور مدير النظام عن حسابك' using errcode = 'P0001';
  end if;
  delete from public.user_roles
   where user_id = p_user_id and not (role = any (coalesce(p_roles, '{}')));
  insert into public.user_roles (user_id, role)
  select p_user_id, r from unnest(coalesce(p_roles, '{}')) as r
  on conflict do nothing;
end;
$$;
comment on function public.set_user_roles is 'يستبدل أدوار مستخدم في معاملة واحدة، مع تطبيق صلاحيات المنفّذ وحمايات دور مدير النظام.';

-- -----------------------------------------------------------------------------
-- أدوات مشتركة: الطوابع الزمنية، أرقام المستندات، سجل العمليات
-- -----------------------------------------------------------------------------
create or replace function private.touch_row()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    new.created_at := coalesce(new.created_at, now());
    if auth.uid() is not null then
      new.created_by := auth.uid();
    end if;
  else
    new.created_at := old.created_at;
    new.created_by := old.created_by;
  end if;
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end;
$$;

create or replace function private.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create table private.doc_counters (
  scope text primary key,
  last_value integer not null default 0
);

create or replace function private.next_doc_no(p_prefix text, p_yearly boolean default true)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_scope text;
  v_value integer;
begin
  v_scope := case
    when p_yearly then p_prefix || '-' || to_char(now() at time zone 'Asia/Riyadh', 'YYYY')
    else p_prefix
  end;

  insert into private.doc_counters as c (scope, last_value)
  values (v_scope, 1)
  on conflict (scope) do update set last_value = c.last_value + 1
  returning last_value into v_value;

  return v_scope || '-' || lpad(v_value::text, 4, '0');
end;
$$;

-- يملأ عمود الرقم المرجعي تلقائيًا إذا كان فارغًا. المعاملات: اسم العمود، البادئة، سنوي؟
create or replace function private.assign_doc_no()
returns trigger
language plpgsql
as $$
declare
  v_column text := tg_argv[0];
  v_prefix text := tg_argv[1];
  v_yearly boolean := coalesce(tg_argv[2]::boolean, true);
begin
  if coalesce(to_jsonb(new) ->> v_column, '') = '' then
    new := jsonb_populate_record(new, jsonb_build_object(v_column, private.next_doc_no(v_prefix, v_yearly)));
  end if;
  return new;
end;
$$;

create table public.audit_log (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  actor_id uuid references public.profiles (id) on delete set null,
  table_name text not null,
  record_id text,
  action text not null check (action in ('INSERT', 'UPDATE', 'DELETE')),
  old_data jsonb,
  new_data jsonb,
  changed_fields text[]
);
create index audit_log_occurred_at_idx on public.audit_log (occurred_at desc);
create index audit_log_record_idx on public.audit_log (table_name, record_id);
create index audit_log_actor_idx on public.audit_log (actor_id);
comment on table public.audit_log is 'سجل غير قابل للتعديل لكل إضافة وتعديل وحذف في جداول النظام.';

create or replace function private.audit_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb;
  v_new jsonb;
  v_changed text[];
begin
  if tg_op in ('UPDATE', 'DELETE') then
    v_old := to_jsonb(old);
  end if;
  if tg_op in ('INSERT', 'UPDATE') then
    v_new := to_jsonb(new);
  end if;

  if tg_op = 'UPDATE' then
    select array_agg(n.key order by n.key)
      into v_changed
      from jsonb_each(v_new) as n
     where n.value is distinct from (v_old -> n.key)
       and n.key not in ('updated_at', 'updated_by');
    if v_changed is null then
      return null;
    end if;
  end if;

  insert into public.audit_log (actor_id, table_name, record_id, action, old_data, new_data, changed_fields)
  values (
    auth.uid(),
    tg_table_name,
    coalesce(v_new ->> 'id', v_old ->> 'id', v_new ->> 'key', v_old ->> 'key'),
    tg_op,
    v_old,
    v_new,
    v_changed
  );
  return null;
end;
$$;

-- يفعّل RLS ويضيف المشغلات والسياسات القياسية لجدول تابع لوحدة.
create or replace function private.setup_table(
  p_table regclass,
  p_module public.app_module,
  p_standard_policies boolean default true
)
returns void
language plpgsql
as $$
begin
  execute format('alter table %s enable row level security', p_table);
  execute format('create trigger touch_row before insert or update on %s for each row execute function private.touch_row()', p_table);
  execute format('create trigger audit_row after insert or update or delete on %s for each row execute function private.audit_row()', p_table);
  -- private.cleanup_attachments معرّفة في 0002، وتُستدعى وقت التنفيذ
  execute format('create trigger cleanup_attachments after delete on %s for each row execute function private.cleanup_attachments()', p_table);

  if p_standard_policies then
    execute format(
      'create policy module_read on %s for select to authenticated using ((select public.has_permission(%L::public.app_module, ''read'')))',
      p_table, p_module);
    execute format(
      'create policy module_create on %s for insert to authenticated with check ((select public.has_permission(%L::public.app_module, ''create'')))',
      p_table, p_module);
    execute format(
      'create policy module_update on %s for update to authenticated using ((select public.has_permission(%L::public.app_module, ''update''))) with check ((select public.has_permission(%L::public.app_module, ''update'')))',
      p_table, p_module, p_module);
    execute format(
      'create policy module_delete on %s for delete to authenticated using ((select public.has_permission(%L::public.app_module, ''delete'')))',
      p_table, p_module);
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- ربط مستخدمي Auth بالملفات الشخصية
-- -----------------------------------------------------------------------------
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, phone)
  values (
    new.id,
    new.email,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(coalesce(new.email, ''), '@', 1)),
    nullif(new.raw_user_meta_data ->> 'phone', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- مشغّل إنشاء الملف الشخصي على auth.users في 20261230000015_auth_storage_hooks.sql

create or replace function private.sync_user_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles set email = new.email where id = new.id;
  end if;
  return new;
end;
$$;

-- مشغّل مزامنة البريد على auth.users في 20261230000015_auth_storage_hooks.sql

-- حماية الأعمدة الحساسة في الملف الشخصي
create or replace function private.guard_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null and not public.has_permission('users', 'update') then
    if new.is_active is distinct from old.is_active or new.email is distinct from old.email then
      raise exception 'لا تملك صلاحية تعديل حالة الحساب أو البريد' using errcode = '42501';
    end if;
  end if;

  -- حسابات مدير النظام: إيقافها لمدير النظام فقط، ولا يُوقف آخر مدير نشط
  if old.is_active and not new.is_active
     and exists (select 1 from public.user_roles where user_id = new.id and role = 'admin') then
    if auth.uid() is not null and not public.has_role('admin') then
      raise exception 'إيقاف حساب مدير النظام متاح لمدير النظام فقط' using errcode = '42501';
    end if;
    if not exists (
      select 1 from public.user_roles ur
      join public.profiles p on p.id = ur.user_id and p.is_active
      where ur.role = 'admin' and ur.user_id <> new.id
    ) then
      raise exception 'لا يمكن إيقاف آخر مدير نظام نشط' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

create trigger guard_profile before update on public.profiles
  for each row execute function private.guard_profile();
create trigger touch_profile before update on public.profiles
  for each row execute function private.touch_updated_at();
create trigger audit_row after insert or update or delete on public.profiles
  for each row execute function private.audit_row();

-- منع منح دور admin إلا من admin، ومنع حذف آخر مدير نظام
create or replace function private.guard_user_roles()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.role = 'admin' and auth.uid() is not null and not public.has_role('admin') then
      raise exception 'منح دور مدير النظام متاح لمدير النظام فقط' using errcode = '42501';
    end if;
    new.granted_by := coalesce(new.granted_by, auth.uid());
    return new;
  end if;

  if tg_op = 'DELETE' and old.role = 'admin' then
    if auth.uid() is not null and not public.has_role('admin') then
      raise exception 'إزالة دور مدير النظام متاحة لمدير النظام فقط' using errcode = '42501';
    end if;
    if not exists (
      select 1 from public.user_roles ur
      join public.profiles p on p.id = ur.user_id and p.is_active
      where ur.role = 'admin' and ur.user_id <> old.user_id
    ) then
      raise exception 'لا يمكن إزالة آخر مدير نظام نشط' using errcode = 'P0001';
    end if;
  end if;
  return old;
end;
$$;

create trigger guard_user_roles_insert before insert on public.user_roles
  for each row execute function private.guard_user_roles();
create trigger guard_user_roles_delete before delete on public.user_roles
  for each row execute function private.guard_user_roles();
create trigger audit_row after insert or update or delete on public.user_roles
  for each row execute function private.audit_row();
create trigger audit_row after insert or update or delete on public.role_permissions
  for each row execute function private.audit_row();

-- -----------------------------------------------------------------------------
-- الإعدادات
-- -----------------------------------------------------------------------------
create table public.settings (
  key text primary key check (key ~ '^[a-z0-9_.]+$'),
  value jsonb not null default '{}'::jsonb,
  is_public boolean not null default false,
  description text,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
comment on table public.settings is 'إعدادات الموقع والنظام. is_public = تظهر في الموقع العام.';

create or replace function private.touch_setting()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end;
$$;

create trigger touch_setting before insert or update on public.settings
  for each row execute function private.touch_setting();
create trigger audit_row after insert or update or delete on public.settings
  for each row execute function private.audit_row();

-- -----------------------------------------------------------------------------
-- سياسات RLS للجداول الأساسية
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.role_permissions enable row level security;
alter table public.audit_log enable row level security;
alter table public.settings enable row level security;

create policy profiles_read on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_staff()));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select public.has_permission('users', 'update')))
  with check (id = (select auth.uid()) or (select public.has_permission('users', 'update')));

create policy user_roles_read on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_permission('users', 'read')));
create policy user_roles_insert on public.user_roles for insert to authenticated
  with check ((select public.has_permission('users', 'update')));
create policy user_roles_delete on public.user_roles for delete to authenticated
  using ((select public.has_permission('users', 'update')));

create policy role_permissions_read on public.role_permissions for select to authenticated
  using ((select public.is_staff()));
create policy role_permissions_write on public.role_permissions for all to authenticated
  using ((select public.has_role('admin')))
  with check ((select public.has_role('admin')));

create policy audit_read on public.audit_log for select to authenticated
  using ((select public.has_permission('audit', 'read')));

create policy settings_read on public.settings for select to authenticated
  using (is_public or (select public.has_permission('settings', 'read')));
create policy settings_insert on public.settings for insert to authenticated
  with check ((select public.has_permission('settings', 'update')));
create policy settings_update on public.settings for update to authenticated
  using ((select public.has_permission('settings', 'update')))
  with check ((select public.has_permission('settings', 'update')));
create policy settings_delete on public.settings for delete to authenticated
  using ((select public.has_role('admin')));

-- الدوال الداخلية لا تُستدعى مباشرة
revoke execute on all functions in schema private from public;
grant execute on function private.next_doc_no(text, boolean) to authenticated, service_role;
