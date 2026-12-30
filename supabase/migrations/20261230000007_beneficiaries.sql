-- =============================================================================
-- 0007 · المستفيدون (أفراد وأسر) وأفراد الأسرة وسجل الاستفادة
-- =============================================================================

create table public.beneficiaries (
  id uuid primary key default gen_random_uuid(),
  file_no text unique,
  kind text not null default 'family' check (kind in ('individual', 'family')),
  full_name text not null check (char_length(full_name) between 2 and 120),
  national_id text check (national_id is null or national_id ~ '^[12][0-9]{9}$'),
  gender text check (gender is null or gender in ('male', 'female')),
  birth_date date check (birth_date is null or birth_date > '1900-01-01'),
  phone text check (phone is null or phone ~ '^05[0-9]{8}$'),
  alt_phone text check (alt_phone is null or char_length(alt_phone) <= 20),
  city text not null default 'بيش' check (char_length(city) <= 80),
  district text check (district is null or char_length(district) <= 80),
  address text check (address is null or char_length(address) <= 300),
  members_count integer not null default 1 check (members_count between 1 and 50),
  category text not null default 'low_income'
    check (category in ('needy_family', 'orphans', 'widow', 'elderly', 'disabled', 'low_income', 'other')),
  status text not null default 'active' check (status in ('active', 'suspended', 'closed')),
  housing text check (housing is null or housing in ('owned', 'rented', 'shared', 'other')),
  monthly_income numeric(12, 2) check (monthly_income is null or monthly_income >= 0),
  registered_at date not null default current_date,
  is_verified boolean not null default false,
  verified_at date,
  notes text,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
create unique index beneficiaries_national_id_key on public.beneficiaries (national_id) where national_id is not null;
create index beneficiaries_status_idx on public.beneficiaries (status, kind);
create index beneficiaries_name_trgm on public.beneficiaries using gin (full_name extensions.gin_trgm_ops);
comment on table public.beneficiaries is 'المستفيدون: فرد أو أسرة (full_name = اسم رب الأسرة).';

create or replace function private.beneficiary_verification()
returns trigger
language plpgsql
as $$
begin
  if new.is_verified and new.verified_at is null then
    new.verified_at := current_date;
  elsif not new.is_verified then
    new.verified_at := null;
  end if;
  return new;
end;
$$;

create trigger assign_file_no before insert on public.beneficiaries
  for each row execute function private.assign_doc_no('file_no', 'BEN', 'false');
create trigger beneficiary_verification before insert or update of is_verified on public.beneficiaries
  for each row execute function private.beneficiary_verification();
select private.setup_table('public.beneficiaries', 'beneficiaries');

create table public.beneficiary_members (
  id uuid primary key default gen_random_uuid(),
  beneficiary_id uuid not null references public.beneficiaries (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 120),
  relation text not null default 'son'
    check (relation in ('spouse', 'son', 'daughter', 'father', 'mother', 'brother', 'sister', 'other')),
  gender text check (gender is null or gender in ('male', 'female')),
  birth_date date,
  national_id text check (national_id is null or national_id ~ '^[12][0-9]{9}$'),
  notes text,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
create index beneficiary_members_beneficiary_idx on public.beneficiary_members (beneficiary_id);
select private.setup_table('public.beneficiary_members', 'beneficiaries');

create table public.benefit_records (
  id uuid primary key default gen_random_uuid(),
  beneficiary_id uuid not null references public.beneficiaries (id) on delete cascade,
  benefit_date date not null default current_date,
  benefit_type text not null default 'meals'
    check (benefit_type in ('meals', 'food_basket', 'cooked_food', 'dry_food', 'voucher', 'clothes', 'other')),
  quantity numeric(12, 2) not null default 1 check (quantity > 0),
  unit text not null default 'meal' check (unit in ('meal', 'basket', 'kg', 'item', 'sar')),
  description text check (description is null or char_length(description) <= 500),
  initiative_id uuid references public.initiatives (id) on delete set null,
  distribution_id uuid references public.food_distributions (id) on delete set null,
  delivered_by text check (delivered_by is null or char_length(delivered_by) <= 200),
  notes text,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
create index benefit_records_beneficiary_idx on public.benefit_records (beneficiary_id, benefit_date desc);
create index benefit_records_date_idx on public.benefit_records (benefit_date desc);
comment on table public.benefit_records is 'سجل الاستفادة: كل ما استلمه المستفيد وتاريخه.';
select private.setup_table('public.benefit_records', 'beneficiaries');
