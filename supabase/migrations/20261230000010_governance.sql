-- =============================================================================
-- 0010 · الحوكمة والامتثال: الاجتماعات والمحاضر والقرارات، السياسات، المؤشرات، المواعيد
-- =============================================================================

create table public.meetings (
  id uuid primary key default gen_random_uuid(),
  meeting_type text not null default 'board'
    check (meeting_type in ('board', 'general_assembly', 'committee', 'other')),
  meeting_no text check (meeting_no is null or char_length(meeting_no) <= 40),
  title text not null check (char_length(title) between 2 and 250),
  meeting_date timestamptz not null,
  location text check (location is null or char_length(location) <= 200),
  mode text not null default 'in_person' check (mode in ('in_person', 'online', 'hybrid')),
  attendees text,
  absentees text,
  quorum_met boolean,
  agenda text,
  minutes text,
  status text not null default 'scheduled'
    check (status in ('scheduled', 'held', 'minutes_approved', 'cancelled')),
  notes text,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
create index meetings_date_idx on public.meetings (meeting_date desc);
comment on table public.meetings is 'اجتماعات مجلس الإدارة والجمعية العمومية واللجان ومحاضرها.';
select private.setup_table('public.meetings', 'governance');

create table public.meeting_decisions (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings (id) on delete cascade,
  decision_no text check (decision_no is null or char_length(decision_no) <= 40),
  decision text not null check (char_length(decision) between 2 and 4000),
  responsible text check (responsible is null or char_length(responsible) <= 200),
  due_date date,
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'done', 'cancelled')),
  notes text,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
create index meeting_decisions_meeting_idx on public.meeting_decisions (meeting_id);
comment on table public.meeting_decisions is 'قرارات الاجتماعات ومتابعة تنفيذها.';
select private.setup_table('public.meeting_decisions', 'governance');

create table public.policies (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 250),
  policy_type text not null default 'policy'
    check (policy_type in ('policy', 'regulation', 'procedure', 'charter', 'other')),
  version text not null default '1.0' check (char_length(version) <= 20),
  status text not null default 'draft' check (status in ('draft', 'approved', 'under_review', 'archived')),
  approved_at date,
  approved_meeting_id uuid references public.meetings (id) on delete set null,
  review_due date,
  owner text check (owner is null or char_length(owner) <= 200),
  description text,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
comment on table public.policies is 'السياسات واللوائح والإجراءات المعتمدة.';
select private.setup_table('public.policies', 'governance');

create table public.governance_indicators (
  id uuid primary key default gen_random_uuid(),
  code text check (code is null or char_length(code) <= 30),
  title text not null check (char_length(title) between 2 and 300),
  standard text not null default 'compliance'
    check (standard in ('compliance', 'transparency', 'financial_safety', 'other')),
  period_year integer not null default extract(year from now())::integer check (period_year between 2000 and 2100),
  description text,
  status text not null default 'not_started'
    check (status in ('not_started', 'in_progress', 'met', 'not_met', 'not_applicable')),
  owner_id uuid references public.profiles (id) on delete set null,
  due_date date,
  evidence_notes text,
  score numeric(6, 2) check (score is null or score >= 0),
  max_score numeric(6, 2) check (max_score is null or max_score > 0),
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
create index governance_indicators_year_idx on public.governance_indicators (period_year, standard);
comment on table public.governance_indicators is 'مؤشرات الحوكمة (الامتثال والالتزام، الشفافية والإفصاح، السلامة المالية) وشواهدها.';
select private.setup_table('public.governance_indicators', 'governance');

create table public.compliance_deadlines (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 250),
  authority text check (authority is null or char_length(authority) <= 200),
  description text,
  due_date date not null,
  recurrence text not null default 'none'
    check (recurrence in ('none', 'monthly', 'quarterly', 'semiannual', 'yearly')),
  status text not null default 'pending' check (status in ('pending', 'submitted', 'approved', 'late')),
  submitted_at date,
  responsible_id uuid references public.profiles (id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
create index compliance_deadlines_due_idx on public.compliance_deadlines (due_date);
comment on table public.compliance_deadlines is 'مواعيد التقارير والمتطلبات النظامية (المركز الوطني وغيره). المتكررة تُنشئ الموعد التالي عند التسليم.';

-- عند تسليم موعد متكرر، يُنشأ الموعد التالي تلقائيًا
create or replace function private.next_compliance_deadline()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_next date;
begin
  if new.status in ('submitted', 'approved')
     and old.status not in ('submitted', 'approved')
     and new.recurrence <> 'none' then
    v_next := new.due_date + case new.recurrence
      when 'monthly' then interval '1 month'
      when 'quarterly' then interval '3 months'
      when 'semiannual' then interval '6 months'
      when 'yearly' then interval '1 year'
    end;
    if not exists (
      select 1 from public.compliance_deadlines d
      where d.title = new.title and d.due_date = v_next
    ) then
      insert into public.compliance_deadlines (title, authority, description, due_date, recurrence, status, responsible_id, created_by)
      values (new.title, new.authority, new.description, v_next, new.recurrence, 'pending', new.responsible_id, new.created_by);
    end if;
  end if;
  if new.status in ('submitted', 'approved') and new.submitted_at is null then
    new.submitted_at := current_date;
  end if;
  return new;
end;
$$;

create trigger next_compliance_deadline before update of status on public.compliance_deadlines
  for each row execute function private.next_compliance_deadline();
select private.setup_table('public.compliance_deadlines', 'governance');
