-- =============================================================================
-- 0008 · الشؤون الإدارية: المهام والمتابعات، الخطابات، الأرشيف
-- =============================================================================

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 250),
  description text,
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done', 'cancelled')),
  assignee_id uuid references public.profiles (id) on delete set null,
  due_date date,
  completed_at timestamptz,
  related_module public.app_module,
  related_id uuid,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
create index tasks_assignee_idx on public.tasks (assignee_id, status);
create index tasks_due_idx on public.tasks (due_date) where status in ('todo', 'in_progress');
comment on table public.tasks is 'المهام والمتابعات. يراها المكلَّف ومنشئها ومن يملك صلاحية الشؤون الإدارية.';

create or replace function private.task_completion()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'done' and (tg_op = 'INSERT' or old.status is distinct from 'done') then
    new.completed_at := now();
  elsif new.status <> 'done' then
    new.completed_at := null;
  end if;
  return new;
end;
$$;

create trigger task_completion before insert or update of status on public.tasks
  for each row execute function private.task_completion();
select private.setup_table('public.tasks', 'admin_affairs', false);

create policy tasks_read on public.tasks for select to authenticated
  using (
    (select public.has_permission('admin_affairs', 'read'))
    or assignee_id = (select auth.uid())
    or created_by = (select auth.uid())
  );
create policy tasks_create on public.tasks for insert to authenticated
  with check ((select public.is_staff()));
create policy tasks_update on public.tasks for update to authenticated
  using (
    (select public.has_permission('admin_affairs', 'update'))
    or assignee_id = (select auth.uid())
    or created_by = (select auth.uid())
  )
  with check (
    (select public.has_permission('admin_affairs', 'update'))
    or assignee_id = (select auth.uid())
    or created_by = (select auth.uid())
  );
create policy tasks_delete on public.tasks for delete to authenticated
  using (
    (select public.has_permission('admin_affairs', 'delete'))
    or created_by = (select auth.uid())
  );

create table public.letters (
  id uuid primary key default gen_random_uuid(),
  letter_no text unique,
  direction text not null default 'outgoing' check (direction in ('incoming', 'outgoing')),
  reference_no text check (reference_no is null or char_length(reference_no) <= 80),
  letter_date date not null default current_date,
  subject text not null check (char_length(subject) between 2 and 250),
  sender text check (sender is null or char_length(sender) <= 200),
  recipient text check (recipient is null or char_length(recipient) <= 200),
  summary text,
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  status text not null default 'registered' check (status in ('registered', 'in_progress', 'replied', 'closed')),
  partner_id uuid references public.partners (id) on delete set null,
  assigned_to uuid references public.profiles (id) on delete set null,
  due_date date,
  archive_ref text check (archive_ref is null or char_length(archive_ref) <= 80),
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
create index letters_date_idx on public.letters (letter_date desc);
create index letters_subject_trgm on public.letters using gin (subject extensions.gin_trgm_ops);
comment on table public.letters is 'الخطابات الواردة والصادرة.';

create trigger assign_letter_no before insert on public.letters
  for each row execute function private.assign_doc_no('letter_no', 'LTR', 'true');
select private.setup_table('public.letters', 'admin_affairs');

create table public.archive_documents (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 250),
  category text not null default 'administrative'
    check (category in ('administrative', 'financial', 'legal', 'hr', 'governance', 'media', 'other')),
  reference_no text check (reference_no is null or char_length(reference_no) <= 80),
  doc_date date,
  description text,
  tags text[] not null default '{}',
  confidentiality text not null default 'normal' check (confidentiality in ('normal', 'confidential')),
  retention_until date,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
create index archive_documents_title_trgm on public.archive_documents using gin (title extensions.gin_trgm_ops);
create index archive_documents_tags_idx on public.archive_documents using gin (tags);
comment on table public.archive_documents is 'الأرشيف الإلكتروني. المستندات السرية لمدير النظام والمدير التنفيذي فقط.';
select private.setup_table('public.archive_documents', 'admin_affairs', false);

create policy archive_read on public.archive_documents for select to authenticated
  using (
    (select public.has_permission('admin_affairs', 'read'))
    and (confidentiality = 'normal' or (select public.has_role('admin')) or (select public.has_role('manager')))
  );
create policy archive_create on public.archive_documents for insert to authenticated
  with check ((select public.has_permission('admin_affairs', 'create')));
create policy archive_update on public.archive_documents for update to authenticated
  using (
    (select public.has_permission('admin_affairs', 'update'))
    and (confidentiality = 'normal' or (select public.has_role('admin')) or (select public.has_role('manager')))
  )
  with check ((select public.has_permission('admin_affairs', 'update')));
create policy archive_delete on public.archive_documents for delete to authenticated
  using (
    (select public.has_permission('admin_affairs', 'delete'))
    and (confidentiality = 'normal' or (select public.has_role('admin')) or (select public.has_role('manager')))
  );
