-- =============================================================================
-- 0003 · المبادرات، محتوى الموقع، معرض الوسائط، رسائل التواصل
-- =============================================================================

-- الرابط المختصر (slug) يُولَّد من العنوان تلقائيًا ويقبل العربية
create or replace function private.slugify(p_text text)
returns text
language sql
immutable
as $$
  select nullif(
    trim(both '-' from
      regexp_replace(
        regexp_replace(lower(coalesce(p_text, '')), '[^a-z0-9\u0621-\u064A\u0660-\u0669]+', '-', 'g'),
        '-{2,}', '-', 'g')),
    '');
$$;

create or replace function private.ensure_slug()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_source text := tg_argv[0];
  v_base text;
  v_slug text;
  v_exists boolean;
  v_try integer := 0;
begin
  v_slug := private.slugify(coalesce(nullif(to_jsonb(new) ->> 'slug', ''), to_jsonb(new) ->> v_source));
  if v_slug is null then
    v_slug := substr(md5(gen_random_uuid()::text), 1, 8);
  end if;
  v_base := left(v_slug, 80);
  v_slug := v_base;

  loop
    execute format('select exists (select 1 from %I.%I where slug = $1 and id <> $2)', tg_table_schema, tg_table_name)
      into v_exists using v_slug, new.id;
    exit when not v_exists;
    v_try := v_try + 1;
    v_slug := v_base || '-' || substr(md5(gen_random_uuid()::text), 1, 4);
    if v_try > 10 then
      raise exception 'تعذر توليد رابط فريد';
    end if;
  end loop;

  new := jsonb_populate_record(new, jsonb_build_object('slug', v_slug));
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- المبادرات والبرامج
-- -----------------------------------------------------------------------------
create table public.initiatives (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 200),
  slug text not null unique,
  summary text check (summary is null or char_length(summary) <= 600),
  description text,
  cover_path text,
  category text not null default 'food_rescue'
    check (category in ('food_rescue', 'awareness', 'volunteering', 'community', 'seasonal', 'other')),
  status text not null default 'planned'
    check (status in ('planned', 'active', 'completed', 'suspended')),
  start_date date,
  end_date date,
  location text check (location is null or char_length(location) <= 200),
  target_meals integer check (target_meals is null or target_meals >= 0),
  target_beneficiaries integer check (target_beneficiaries is null or target_beneficiaries >= 0),
  budget_amount numeric(14, 2) check (budget_amount is null or budget_amount >= 0),
  manager_id uuid references public.profiles (id) on delete set null,
  is_public boolean not null default true,
  is_featured boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null,
  constraint initiatives_dates_check check (end_date is null or start_date is null or end_date >= start_date)
);
create index initiatives_status_idx on public.initiatives (status);
create index initiatives_title_trgm on public.initiatives using gin (title extensions.gin_trgm_ops);
comment on table public.initiatives is 'المبادرات والبرامج والأنشطة.';

create trigger ensure_slug before insert or update of slug, title on public.initiatives
  for each row execute function private.ensure_slug('title');
select private.setup_table('public.initiatives', 'initiatives');

-- -----------------------------------------------------------------------------
-- صفحات الموقع الثابتة (عن الجمعية، الرؤية، الأهداف...)
-- -----------------------------------------------------------------------------
create table public.pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null check (char_length(title) between 2 and 200),
  summary text check (summary is null or char_length(summary) <= 600),
  body text not null default '',
  sort_order integer not null default 0,
  is_published boolean not null default false,
  show_in_menu boolean not null default false,
  seo_description text check (seo_description is null or char_length(seo_description) <= 300),
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
comment on table public.pages is 'صفحات الموقع الثابتة.';

create trigger ensure_slug before insert or update of slug, title on public.pages
  for each row execute function private.ensure_slug('title');
select private.setup_table('public.pages', 'content');

-- -----------------------------------------------------------------------------
-- الأخبار والتوعية
-- -----------------------------------------------------------------------------
create table public.news (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 250),
  slug text not null unique,
  excerpt text check (excerpt is null or char_length(excerpt) <= 500),
  body text not null default '',
  cover_path text,
  category text not null default 'news'
    check (category in ('news', 'awareness', 'event', 'announcement')),
  status text not null default 'draft'
    check (status in ('draft', 'published', 'archived')),
  published_at timestamptz,
  is_featured boolean not null default false,
  initiative_id uuid references public.initiatives (id) on delete set null,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
create index news_published_idx on public.news (status, published_at desc);
create index news_title_trgm on public.news using gin (title extensions.gin_trgm_ops);
comment on table public.news is 'الأخبار والفعاليات ومقالات ركن التوعية.';

create or replace function private.set_published_at()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;

create trigger ensure_slug before insert or update of slug, title on public.news
  for each row execute function private.ensure_slug('title');
create trigger set_published_at before insert or update of status on public.news
  for each row execute function private.set_published_at();
select private.setup_table('public.news', 'content');

-- -----------------------------------------------------------------------------
-- الإصدارات والتقارير المنشورة (تقارير سنوية، مالية، أدلة توعوية)
-- -----------------------------------------------------------------------------
create table public.publications (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 250),
  pub_type text not null default 'annual_report'
    check (pub_type in ('annual_report', 'financial_report', 'governance_report', 'awareness_guide', 'other')),
  year integer check (year is null or year between 2000 and 2100),
  summary text check (summary is null or char_length(summary) <= 600),
  file_path text,
  cover_path text,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
comment on table public.publications is 'التقارير والإصدارات المنشورة في الموقع.';
select private.setup_table('public.publications', 'content');

-- -----------------------------------------------------------------------------
-- معرض الصور والوسائط
-- -----------------------------------------------------------------------------
create table public.media_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 2 and 80),
  slug text not null unique,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
create trigger ensure_slug before insert or update of slug, name on public.media_categories
  for each row execute function private.ensure_slug('name');
select private.setup_table('public.media_categories', 'media');

create table public.media_albums (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 200),
  slug text not null unique,
  description text check (description is null or char_length(description) <= 1000),
  cover_path text,
  category_id uuid references public.media_categories (id) on delete set null,
  initiative_id uuid references public.initiatives (id) on delete set null,
  event_date date,
  is_public boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
create trigger ensure_slug before insert or update of slug, title on public.media_albums
  for each row execute function private.ensure_slug('title');
select private.setup_table('public.media_albums', 'media');

create table public.media_items (
  id uuid primary key default gen_random_uuid(),
  album_id uuid references public.media_albums (id) on delete set null,
  category_id uuid references public.media_categories (id) on delete set null,
  title text check (title is null or char_length(title) <= 200),
  caption text check (caption is null or char_length(caption) <= 1000),
  media_type text not null default 'image' check (media_type in ('image', 'video')),
  storage_path text,
  video_url text check (video_url is null or video_url ~ '^https://'),
  thumbnail_path text,
  width integer check (width is null or width > 0),
  height integer check (height is null or height > 0),
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  tags text[] not null default '{}',
  is_public boolean not null default true,
  taken_at date,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null,
  constraint media_items_source_check check (
    (media_type = 'image' and storage_path is not null)
    or (media_type = 'video' and (video_url is not null or storage_path is not null))
  )
);
create index media_items_album_idx on public.media_items (album_id, sort_order);
create index media_items_tags_idx on public.media_items using gin (tags);
select private.setup_table('public.media_items', 'media');

-- -----------------------------------------------------------------------------
-- رسائل التواصل من الموقع
-- -----------------------------------------------------------------------------
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  phone text check (phone is null or char_length(phone) <= 20),
  email text check (email is null or char_length(email) <= 200),
  subject text check (subject is null or char_length(subject) <= 200),
  message text not null check (char_length(message) between 5 and 4000),
  status text not null default 'new' check (status in ('new', 'in_progress', 'closed')),
  handled_by uuid references public.profiles (id) on delete set null,
  handled_at timestamptz,
  internal_notes text,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
create index contact_messages_status_idx on public.contact_messages (status, created_at desc);
select private.setup_table('public.contact_messages', 'admin_affairs');
