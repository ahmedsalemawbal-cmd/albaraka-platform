-- =============================================================================
-- 0005 · المتطوعون والمشاركات وساعات التطوع
-- =============================================================================

create table public.volunteers (
  id uuid primary key default gen_random_uuid(),
  file_no text unique,
  full_name text not null check (char_length(full_name) between 2 and 120),
  gender text check (gender is null or gender in ('male', 'female')),
  birth_date date check (birth_date is null or birth_date > '1900-01-01'),
  national_id text check (national_id is null or national_id ~ '^[12][0-9]{9}$'),
  phone text not null check (phone ~ '^05[0-9]{8}$'),
  email text check (email is null or char_length(email) <= 200),
  city text not null default 'بيش' check (char_length(city) <= 80),
  district text check (district is null or char_length(district) <= 80),
  education text check (education is null or char_length(education) <= 120),
  occupation text check (occupation is null or char_length(occupation) <= 120),
  skills text[] not null default '{}',
  interests text[] not null default '{}',
  availability text not null default 'flexible'
    check (availability in ('weekdays', 'weekends', 'evenings', 'flexible')),
  status text not null default 'pending' check (status in ('pending', 'active', 'inactive', 'rejected')),
  source text not null default 'manual' check (source in ('website', 'manual')),
  joined_at date,
  emergency_contact_name text check (emergency_contact_name is null or char_length(emergency_contact_name) <= 120),
  emergency_contact_phone text check (emergency_contact_phone is null or char_length(emergency_contact_phone) <= 20),
  notes text,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
create unique index volunteers_phone_key on public.volunteers (phone);
create index volunteers_status_idx on public.volunteers (status);
create index volunteers_name_trgm on public.volunteers using gin (full_name extensions.gin_trgm_ops);
comment on table public.volunteers is 'سجل المتطوعين. التسجيل من الموقع يدخل بحالة pending حتى الاعتماد.';

create or replace function private.volunteer_activation()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'active' and new.joined_at is null then
    new.joined_at := current_date;
  end if;
  return new;
end;
$$;

create trigger assign_file_no before insert on public.volunteers
  for each row execute function private.assign_doc_no('file_no', 'VOL', 'false');
create trigger volunteer_activation before insert or update of status on public.volunteers
  for each row execute function private.volunteer_activation();
select private.setup_table('public.volunteers', 'volunteers');

create table public.volunteer_participations (
  id uuid primary key default gen_random_uuid(),
  volunteer_id uuid not null references public.volunteers (id) on delete cascade,
  initiative_id uuid references public.initiatives (id) on delete set null,
  activity_date date not null default current_date,
  hours numeric(5, 2) not null check (hours > 0 and hours <= 24),
  role text check (role is null or char_length(role) <= 120),
  notes text,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
create index volunteer_participations_volunteer_idx on public.volunteer_participations (volunteer_id, activity_date desc);
create index volunteer_participations_initiative_idx on public.volunteer_participations (initiative_id);
comment on table public.volunteer_participations is 'مشاركات المتطوعين وساعاتهم في المبادرات.';
select private.setup_table('public.volunteer_participations', 'volunteers');
