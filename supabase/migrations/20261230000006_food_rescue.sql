-- =============================================================================
-- 0006 · حفظ النعمة: مصادر الفائض، الاستلام، التوزيع
-- =============================================================================

create table public.food_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 200),
  source_type text not null default 'restaurant'
    check (source_type in ('restaurant', 'hotel', 'event_hall', 'caterer', 'bakery', 'supermarket', 'household', 'farm', 'other')),
  partner_id uuid references public.partners (id) on delete set null,
  contact_name text check (contact_name is null or char_length(contact_name) <= 120),
  phone text check (phone is null or char_length(phone) <= 20),
  district text check (district is null or char_length(district) <= 80),
  address text check (address is null or char_length(address) <= 300),
  is_active boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
create index food_sources_name_trgm on public.food_sources using gin (name extensions.gin_trgm_ops);
comment on table public.food_sources is 'الجهات التي يُستلم منها فائض الطعام (مطاعم، قاعات، فنادق، أسر...).';
select private.setup_table('public.food_sources', 'food');

create table public.food_receipts (
  id uuid primary key default gen_random_uuid(),
  receipt_no text unique,
  source_id uuid references public.food_sources (id) on delete set null,
  source_name text check (source_name is null or char_length(source_name) <= 200),
  received_at timestamptz not null default now(),
  food_type text not null default 'cooked'
    check (food_type in ('cooked', 'raw', 'packaged', 'bakery', 'fruits_vegetables', 'dairy', 'mixed')),
  description text check (description is null or char_length(description) <= 1000),
  quantity numeric(12, 2) not null check (quantity > 0),
  unit text not null default 'kg' check (unit in ('kg', 'meal', 'box', 'tray', 'item')),
  estimated_meals integer not null default 0 check (estimated_meals >= 0),
  condition text not null default 'good' check (condition in ('good', 'acceptable', 'rejected')),
  storage_location text check (storage_location is null or char_length(storage_location) <= 200),
  expiry_at timestamptz,
  initiative_id uuid references public.initiatives (id) on delete set null,
  received_by text check (received_by is null or char_length(received_by) <= 200),
  status text not null default 'received' check (status in ('received', 'sorted', 'distributed', 'disposed')),
  disposed_quantity numeric(12, 2) not null default 0 check (disposed_quantity >= 0),
  notes text,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null,
  constraint food_receipts_source_check check (source_id is not null or source_name is not null),
  constraint food_receipts_disposed_check check (disposed_quantity <= quantity)
);
create index food_receipts_received_idx on public.food_receipts (received_at desc);
create index food_receipts_status_idx on public.food_receipts (status);
comment on table public.food_receipts is 'عمليات استلام فائض الطعام. estimated_meals = عدد الوجبات المحفوظة.';

create trigger assign_receipt_no before insert on public.food_receipts
  for each row execute function private.assign_doc_no('receipt_no', 'REC', 'true');
select private.setup_table('public.food_receipts', 'food');

create table public.food_distributions (
  id uuid primary key default gen_random_uuid(),
  distribution_no text unique,
  distributed_at timestamptz not null default now(),
  receipt_id uuid references public.food_receipts (id) on delete set null,
  initiative_id uuid references public.initiatives (id) on delete set null,
  location text check (location is null or char_length(location) <= 200),
  district text check (district is null or char_length(district) <= 80),
  beneficiaries_count integer not null default 0 check (beneficiaries_count >= 0),
  families_count integer not null default 0 check (families_count >= 0),
  meals_count integer not null default 0 check (meals_count >= 0),
  quantity numeric(12, 2) check (quantity is null or quantity >= 0),
  unit text check (unit is null or unit in ('kg', 'meal', 'box', 'tray', 'item')),
  distributed_by text check (distributed_by is null or char_length(distributed_by) <= 200),
  status text not null default 'completed' check (status in ('planned', 'completed', 'cancelled')),
  notes text,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
create index food_distributions_date_idx on public.food_distributions (distributed_at desc);
create index food_distributions_receipt_idx on public.food_distributions (receipt_id);
comment on table public.food_distributions is 'عمليات توزيع الطعام على الأسر والمستفيدين.';

-- عند اكتمال توزيع مرتبط باستلام، تتحول حالة الاستلام إلى "موزع"
create or replace function private.mark_receipt_distributed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'completed' and new.receipt_id is not null then
    update public.food_receipts
       set status = 'distributed'
     where id = new.receipt_id
       and status in ('received', 'sorted');
  end if;
  return null;
end;
$$;

create trigger assign_distribution_no before insert on public.food_distributions
  for each row execute function private.assign_doc_no('distribution_no', 'DST', 'true');
create trigger mark_receipt_distributed after insert or update of status, receipt_id on public.food_distributions
  for each row execute function private.mark_receipt_distributed();
select private.setup_table('public.food_distributions', 'food');
