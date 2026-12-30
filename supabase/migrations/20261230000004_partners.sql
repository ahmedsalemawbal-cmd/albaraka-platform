-- =============================================================================
-- 0004 · الشركاء والاتفاقيات والمراسلات وطلبات الشراكة
-- =============================================================================

create table public.partners (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 200),
  partner_type text not null default 'company'
    check (partner_type in ('company', 'restaurant', 'hotel', 'caterer', 'government', 'charity', 'individual', 'other')),
  sector text check (sector is null or char_length(sector) <= 120),
  logo_path text,
  website text check (website is null or website ~ '^https?://'),
  contact_name text check (contact_name is null or char_length(contact_name) <= 120),
  contact_title text check (contact_title is null or char_length(contact_title) <= 120),
  phone text check (phone is null or char_length(phone) <= 20),
  email text check (email is null or char_length(email) <= 200),
  city text check (city is null or char_length(city) <= 80),
  address text check (address is null or char_length(address) <= 300),
  status text not null default 'active' check (status in ('prospect', 'active', 'inactive')),
  is_public boolean not null default false,
  sort_order integer not null default 0,
  since_date date,
  notes text,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
create index partners_status_idx on public.partners (status);
create index partners_name_trgm on public.partners using gin (name extensions.gin_trgm_ops);
comment on table public.partners is 'الشركاء والداعمون. is_public = يظهر شعاره في الموقع.';
select private.setup_table('public.partners', 'partners');

create table public.partner_agreements (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners (id) on delete cascade,
  agreement_no text check (agreement_no is null or char_length(agreement_no) <= 60),
  title text not null check (char_length(title) between 2 and 250),
  agreement_type text not null default 'partnership'
    check (agreement_type in ('mou', 'partnership', 'sponsorship', 'service', 'other')),
  start_date date,
  end_date date,
  status text not null default 'draft' check (status in ('draft', 'active', 'expired', 'terminated')),
  value numeric(14, 2) check (value is null or value >= 0),
  terms text,
  signed_by text check (signed_by is null or char_length(signed_by) <= 200),
  notes text,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null,
  constraint partner_agreements_dates_check check (end_date is null or start_date is null or end_date >= start_date)
);
create index partner_agreements_partner_idx on public.partner_agreements (partner_id);
create index partner_agreements_end_idx on public.partner_agreements (end_date) where status = 'active';
comment on table public.partner_agreements is 'اتفاقيات ومذكرات التفاهم مع الشركاء.';
select private.setup_table('public.partner_agreements', 'partners');

create table public.partner_correspondence (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners (id) on delete cascade,
  direction text not null default 'outgoing' check (direction in ('incoming', 'outgoing')),
  channel text not null default 'email'
    check (channel in ('email', 'letter', 'whatsapp', 'phone', 'meeting', 'other')),
  subject text not null check (char_length(subject) between 2 and 250),
  body text,
  corr_date date not null default current_date,
  reference_no text check (reference_no is null or char_length(reference_no) <= 60),
  follow_up_date date,
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
create index partner_correspondence_partner_idx on public.partner_correspondence (partner_id, corr_date desc);
comment on table public.partner_correspondence is 'سجل المراسلات والتواصل مع كل شريك.';
select private.setup_table('public.partner_correspondence', 'partners');

create table public.partnership_requests (
  id uuid primary key default gen_random_uuid(),
  org_name text not null check (char_length(org_name) between 2 and 200),
  contact_name text not null check (char_length(contact_name) between 2 and 120),
  phone text not null check (char_length(phone) <= 20),
  email text check (email is null or char_length(email) <= 200),
  partner_type text not null default 'company'
    check (partner_type in ('company', 'restaurant', 'hotel', 'caterer', 'government', 'charity', 'individual', 'other')),
  message text check (message is null or char_length(message) <= 4000),
  status text not null default 'new' check (status in ('new', 'reviewing', 'accepted', 'rejected')),
  partner_id uuid references public.partners (id) on delete set null,
  internal_notes text,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
create index partnership_requests_status_idx on public.partnership_requests (status, created_at desc);
comment on table public.partnership_requests is 'طلبات الشراكة الواردة من الموقع.';
select private.setup_table('public.partnership_requests', 'partners');
