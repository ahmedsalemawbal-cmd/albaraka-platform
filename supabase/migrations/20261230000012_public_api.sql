-- =============================================================================
-- 0012 · واجهة الموقع العام (Public API)
-- =============================================================================
-- الموقع العام (دور anon) لا يملك أي صلاحية مباشرة على الجداول.
-- كل ما يعرضه الموقع يمر عبر دوال محددة تُرجع الحقول الآمنة للنشر فقط،
-- وكل ما يستقبله (تطوع، شراكة، تواصل) يمر عبر دوال تتحقق من المدخلات وتحد من التكرار.

-- -----------------------------------------------------------------------------
-- أدوات داخلية
-- -----------------------------------------------------------------------------
create table private.form_submissions (
  id bigint generated always as identity primary key,
  kind text not null,
  fingerprint text not null,
  created_at timestamptz not null default now()
);
create index form_submissions_lookup_idx on private.form_submissions (kind, fingerprint, created_at desc);

create or replace function private.client_fingerprint()
returns text
language plpgsql
stable
as $$
declare
  v_headers jsonb;
  v_ip text;
begin
  begin
    v_headers := nullif(current_setting('request.headers', true), '')::jsonb;
  exception when others then
    v_headers := null;
  end;
  v_ip := coalesce(
    nullif(trim(split_part(v_headers ->> 'x-forwarded-for', ',', 1)), ''),
    nullif(v_headers ->> 'cf-connecting-ip', ''),
    nullif(v_headers ->> 'x-real-ip', ''),
    'unknown');
  return encode(sha256(convert_to(v_ip || '|albaraka', 'UTF8')), 'hex');
end;
$$;

create or replace function private.check_rate_limit(p_kind text, p_max integer, p_window interval)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_fp text := private.client_fingerprint();
  v_count integer;
begin
  select count(*) into v_count
    from private.form_submissions
   where kind = p_kind and fingerprint = v_fp and created_at > now() - p_window;
  if v_count >= p_max then
    raise exception 'تم تجاوز عدد المحاولات المسموح به، حاول بعد قليل' using errcode = 'P0001';
  end if;
  insert into private.form_submissions (kind, fingerprint) values (p_kind, v_fp);
  delete from private.form_submissions where created_at < now() - interval '2 days';
end;
$$;

create or replace function private.normalize_phone(p_phone text)
returns text
language sql
immutable
as $$
  select case
    when d ~ '^9665[0-9]{8}$' then '0' || substr(d, 4)
    when d ~ '^009665[0-9]{8}$' then '0' || substr(d, 6)
    when d ~ '^5[0-9]{8}$' then '0' || d
    else d
  end
  from (
    select regexp_replace(translate(coalesce(p_phone, ''), '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789'), '[^0-9]', '', 'g') as d
  ) s;
$$;

create or replace function private.clean_text(p_value text, p_max integer)
returns text
language sql
immutable
as $$
  select nullif(left(trim(regexp_replace(coalesce(p_value, ''), '[\x00-\x08\x0B\x0C\x0E-\x1F]', '', 'g')), p_max), '');
$$;

create or replace function private.valid_email(p_email text)
returns boolean
language sql
immutable
as $$
  select p_email is null or p_email ~* '^[^@\s]+@[^@\s]+\.[a-z]{2,}$';
$$;

create or replace function private.try_date(p_value text)
returns date
language plpgsql
immutable
as $$
begin
  return nullif(p_value, '')::date;
exception when others then
  return null;
end;
$$;

create or replace function private.jsonb_text_array(p_value jsonb, p_max_items integer default 20)
returns text[]
language sql
immutable
as $$
  select coalesce(
    (select array_agg(private.clean_text(e, 60))
       from (select jsonb_array_elements_text(p_value) as e limit p_max_items) x
      where private.clean_text(e, 60) is not null),
    '{}'::text[])
  where jsonb_typeof(p_value) = 'array'
  union all
  select '{}'::text[] where p_value is null or jsonb_typeof(p_value) <> 'array'
  limit 1;
$$;

create or replace function private.public_settings()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_object_agg(s.key, s.value), '{}'::jsonb)
  from public.settings s
  where s.is_public;
$$;

-- -----------------------------------------------------------------------------
-- القراءة العامة
-- -----------------------------------------------------------------------------
create or replace function public.public_stats()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with base as (
    select coalesce((select value from public.settings where key = 'site.stats_baseline'), '{}'::jsonb) as b
  )
  select jsonb_build_object(
    'meals_saved', coalesce((b ->> 'meals_saved')::bigint, 0)
      + coalesce((select sum(estimated_meals) from public.food_receipts where condition <> 'rejected'), 0),
    'families', coalesce((b ->> 'families')::bigint, 0)
      + (select count(*) from public.beneficiaries where kind = 'family' and status <> 'closed'),
    'volunteers', coalesce((b ->> 'volunteers')::bigint, 0)
      + (select count(*) from public.volunteers where status = 'active'),
    'partners', coalesce((b ->> 'partners')::bigint, 0)
      + (select count(*) from public.partners where status = 'active'),
    'kg_saved', coalesce((b ->> 'kg_saved')::numeric, 0)
      + coalesce((select sum(quantity - disposed_quantity) from public.food_receipts
                   where unit = 'kg' and condition <> 'rejected'), 0),
    'distributions', (select count(*) from public.food_distributions where status = 'completed')
  )
  from base;
$$;

create or replace function private.pick(p_row jsonb, p_keys text[])
returns jsonb
language sql
immutable
as $$
  select coalesce(jsonb_object_agg(k, p_row -> k), '{}'::jsonb)
  from unnest(p_keys) as k
  where p_row ? k;
$$;

create or replace function private.public_initiative_json(p_row jsonb)
returns jsonb
language sql
immutable
as $$
  select private.pick(p_row, array['id', 'title', 'slug', 'summary', 'cover_path', 'category', 'status',
                                   'start_date', 'end_date', 'location', 'target_meals', 'is_featured']);
$$;

create or replace function private.public_news_json(p_row jsonb)
returns jsonb
language sql
immutable
as $$
  select private.pick(p_row, array['id', 'title', 'slug', 'excerpt', 'cover_path', 'category',
                                   'published_at', 'is_featured']);
$$;

create or replace function public.public_site()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'settings', private.public_settings(),
    'menu_pages', coalesce((
      select jsonb_agg(jsonb_build_object('slug', p.slug, 'title', p.title) order by p.sort_order, p.title)
      from public.pages p where p.is_published and p.show_in_menu
    ), '[]'::jsonb),
    -- كل الصفحات المنشورة (ليعرف الموقع ما يظهر في القوائم الفرعية دون طلبات إضافية)
    'pages', coalesce((
      select jsonb_agg(jsonb_build_object('slug', p.slug, 'title', p.title) order by p.sort_order, p.title)
      from public.pages p where p.is_published
    ), '[]'::jsonb)
  );
$$;

create or replace function public.public_home()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'stats', public.public_stats(),
    'initiatives', coalesce((
      select jsonb_agg(private.public_initiative_json(to_jsonb(i)) || jsonb_build_object('meals_saved', coalesce((select sum(r.estimated_meals) from public.food_receipts r where r.initiative_id = i.id and r.condition <> 'rejected'), 0)) order by i.is_featured desc, i.sort_order, i.start_date desc nulls last)
      from (
        select * from public.initiatives
        where is_public and status in ('active', 'planned', 'completed')
        order by is_featured desc, (status = 'active') desc, sort_order, start_date desc nulls last
        limit 6
      ) i
    ), '[]'::jsonb),
    'news', coalesce((
      select jsonb_agg(private.public_news_json(to_jsonb(n)) order by n.published_at desc)
      from (
        select * from public.news
        where status = 'published' and published_at <= now()
        order by published_at desc
        limit 3
      ) n
    ), '[]'::jsonb),
    'partners', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'logo_path', p.logo_path, 'website', p.website,
                                          'partner_type', p.partner_type)
                       order by p.sort_order, p.name)
      from public.partners p where p.is_public and p.status = 'active'
    ), '[]'::jsonb),
    'gallery', coalesce((
      select jsonb_agg(jsonb_build_object('id', m.id, 'title', m.title, 'storage_path', m.storage_path,
                                          'media_type', m.media_type, 'video_url', m.video_url,
                                          'thumbnail_path', m.thumbnail_path)
                       order by m.taken_at desc nulls last, m.created_at desc)
      from (
        select mi.* from public.media_items mi
        left join public.media_albums a on a.id = mi.album_id
        where mi.is_public and (a.id is null or a.is_public) and mi.media_type = 'image'
        order by mi.taken_at desc nulls last, mi.created_at desc
        limit 8
      ) m
    ), '[]'::jsonb)
  );
$$;

create or replace function public.public_initiatives(p_status text default null)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(private.public_initiative_json(to_jsonb(i)) || jsonb_build_object('meals_saved', coalesce((select sum(r.estimated_meals) from public.food_receipts r where r.initiative_id = i.id and r.condition <> 'rejected'), 0))
           order by (i.status = 'active') desc, i.sort_order, i.start_date desc nulls last), '[]'::jsonb)
  from public.initiatives i
  where i.is_public
    and i.status in ('active', 'planned', 'completed')
    and (p_status is null or i.status = p_status);
$$;

create or replace function public.public_initiative(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select (
    select private.public_initiative_json(to_jsonb(i)) || jsonb_build_object(
      'description', i.description,
      'meals_saved', coalesce((select sum(r.estimated_meals) from public.food_receipts r
                                where r.initiative_id = i.id and r.condition <> 'rejected'), 0),
      'meals_distributed', coalesce((select sum(d.meals_count) from public.food_distributions d
                                      where d.initiative_id = i.id and d.status = 'completed'), 0),
      'albums', coalesce((
        select jsonb_agg(jsonb_build_object(
                 'slug', a.slug, 'title', a.title, 'event_date', a.event_date,
                 'cover_path', coalesce(a.cover_path, (
                   select mi.storage_path from public.media_items mi
                   where mi.album_id = a.id and mi.is_public and mi.media_type = 'image'
                   order by mi.sort_order, mi.created_at limit 1)))
               order by a.event_date desc nulls last)
        from public.media_albums a where a.initiative_id = i.id and a.is_public
      ), '[]'::jsonb),
      'news', coalesce((
        select jsonb_agg(private.public_news_json(to_jsonb(n)) order by n.published_at desc)
        from public.news n
        where n.initiative_id = i.id and n.status = 'published' and n.published_at <= now()
      ), '[]'::jsonb)
    )
    from public.initiatives i
    where i.slug = p_slug and i.is_public and i.status in ('active', 'planned', 'completed')
  );
$$;

create or replace function public.public_news_list(
  p_category text default null,
  p_page integer default 1,
  p_page_size integer default 9
)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with filtered as (
    select * from public.news
    where status = 'published' and published_at <= now()
      and (p_category is null or category = p_category)
  )
  select jsonb_build_object(
    'total', (select count(*) from filtered),
    'items', coalesce((
      select jsonb_agg(private.public_news_json(to_jsonb(n)) order by n.published_at desc)
      from (
        select * from filtered
        order by published_at desc
        limit least(greatest(coalesce(p_page_size, 9), 1), 50)
        offset (greatest(coalesce(p_page, 1), 1) - 1) * least(greatest(coalesce(p_page_size, 9), 1), 50)
      ) n
    ), '[]'::jsonb)
  );
$$;

create or replace function public.public_news_item(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select (
    select private.public_news_json(to_jsonb(n)) || jsonb_build_object(
      'body', n.body,
      'initiative', (select jsonb_build_object('slug', i.slug, 'title', i.title)
                       from public.initiatives i where i.id = n.initiative_id and i.is_public),
      'related', coalesce((
        select jsonb_agg(private.public_news_json(to_jsonb(r)) order by r.published_at desc)
        from (
          select * from public.news x
          where x.status = 'published' and x.published_at <= now() and x.id <> n.id and x.category = n.category
          order by x.published_at desc limit 3
        ) r
      ), '[]'::jsonb)
    )
    from public.news n
    where n.slug = p_slug and n.status = 'published' and n.published_at <= now()
  );
$$;

create or replace function public.public_page(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('slug', p.slug, 'title', p.title, 'summary', p.summary, 'body', p.body,
                            'seo_description', p.seo_description, 'updated_at', p.updated_at)
  from public.pages p
  where p.slug = p_slug and p.is_published;
$$;

create or replace function public.public_publications()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', p.id, 'title', p.title, 'pub_type', p.pub_type, 'year', p.year, 'summary', p.summary,
           'file_path', p.file_path, 'cover_path', p.cover_path, 'published_at', p.published_at)
         order by p.year desc nulls last, p.published_at desc nulls last), '[]'::jsonb)
  from public.publications p
  where p.is_published;
$$;

create or replace function public.public_partners()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', p.id, 'name', p.name, 'logo_path', p.logo_path, 'website', p.website,
           'partner_type', p.partner_type, 'sector', p.sector)
         order by p.sort_order, p.name), '[]'::jsonb)
  from public.partners p
  where p.is_public and p.status = 'active';
$$;

create or replace function public.public_albums()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'categories', coalesce((
      select jsonb_agg(jsonb_build_object('slug', c.slug, 'name', c.name) order by c.sort_order, c.name)
      from public.media_categories c
      where exists (select 1 from public.media_albums a where a.category_id = c.id and a.is_public)
    ), '[]'::jsonb),
    'albums', coalesce((
      select jsonb_agg(jsonb_build_object(
               'slug', a.slug, 'title', a.title, 'description', a.description, 'event_date', a.event_date,
               'category_slug', c.slug,
               'cover_path', coalesce(a.cover_path, (
                 select mi.storage_path from public.media_items mi
                 where mi.album_id = a.id and mi.is_public and mi.media_type = 'image'
                 order by mi.sort_order, mi.created_at limit 1)),
               'items_count', (select count(*) from public.media_items mi where mi.album_id = a.id and mi.is_public))
             order by a.event_date desc nulls last, a.sort_order)
      from public.media_albums a
      left join public.media_categories c on c.id = a.category_id
      where a.is_public
    ), '[]'::jsonb)
  );
$$;

create or replace function public.public_album(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'slug', a.slug, 'title', a.title, 'description', a.description, 'event_date', a.event_date,
    'initiative', (select jsonb_build_object('slug', i.slug, 'title', i.title)
                     from public.initiatives i where i.id = a.initiative_id and i.is_public),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', mi.id, 'title', mi.title, 'caption', mi.caption, 'media_type', mi.media_type,
               'storage_path', mi.storage_path, 'video_url', mi.video_url, 'thumbnail_path', mi.thumbnail_path,
               'width', mi.width, 'height', mi.height)
             order by mi.sort_order, mi.created_at)
      from public.media_items mi where mi.album_id = a.id and mi.is_public
    ), '[]'::jsonb)
  )
  from public.media_albums a
  where a.slug = p_slug and a.is_public;
$$;

-- -----------------------------------------------------------------------------
-- النماذج العامة
-- -----------------------------------------------------------------------------
create or replace function public.submit_volunteer_application(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := private.clean_text(p_payload ->> 'full_name', 120);
  v_phone text := private.normalize_phone(p_payload ->> 'phone');
  v_email text := lower(private.clean_text(p_payload ->> 'email', 200));
  v_status text;
begin
  -- حقل مخفي لاصطياد البرامج الآلية
  if private.clean_text(p_payload ->> 'website', 200) is not null then
    return jsonb_build_object('ok', true, 'duplicate', false);
  end if;

  perform private.check_rate_limit('volunteer', 5, interval '1 hour');

  if v_name is null or char_length(v_name) < 3 then
    raise exception 'الرجاء كتابة الاسم الكامل' using errcode = 'P0001';
  end if;
  if v_phone !~ '^05[0-9]{8}$' then
    raise exception 'رقم الجوال غير صحيح، اكتبه بصيغة 05XXXXXXXX' using errcode = 'P0001';
  end if;
  if not private.valid_email(v_email) then
    raise exception 'البريد الإلكتروني غير صحيح' using errcode = 'P0001';
  end if;

  select status into v_status from public.volunteers where phone = v_phone;
  if found then
    return jsonb_build_object('ok', true, 'duplicate', true);
  end if;

  insert into public.volunteers (
    full_name, phone, email, gender, birth_date, city, district, education, occupation,
    skills, interests, availability, status, source, notes
  ) values (
    v_name,
    v_phone,
    v_email,
    case when p_payload ->> 'gender' in ('male', 'female') then p_payload ->> 'gender' end,
    case when private.try_date(p_payload ->> 'birth_date') between date '1940-01-01' and current_date
         then private.try_date(p_payload ->> 'birth_date') end,
    coalesce(private.clean_text(p_payload ->> 'city', 80), 'بيش'),
    private.clean_text(p_payload ->> 'district', 80),
    private.clean_text(p_payload ->> 'education', 120),
    private.clean_text(p_payload ->> 'occupation', 120),
    private.jsonb_text_array(p_payload -> 'skills'),
    private.jsonb_text_array(p_payload -> 'interests'),
    case when p_payload ->> 'availability' in ('weekdays', 'weekends', 'evenings', 'flexible')
         then p_payload ->> 'availability' else 'flexible' end,
    'pending',
    'website',
    private.clean_text(p_payload ->> 'notes', 1000)
  );

  return jsonb_build_object('ok', true, 'duplicate', false);
end;
$$;

create or replace function public.submit_partnership_request(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org text := private.clean_text(p_payload ->> 'org_name', 200);
  v_contact text := private.clean_text(p_payload ->> 'contact_name', 120);
  v_phone text := private.normalize_phone(p_payload ->> 'phone');
  v_email text := lower(private.clean_text(p_payload ->> 'email', 200));
begin
  if private.clean_text(p_payload ->> 'website', 200) is not null then
    return jsonb_build_object('ok', true);
  end if;

  perform private.check_rate_limit('partnership', 5, interval '1 hour');

  if v_org is null or char_length(v_org) < 2 then
    raise exception 'الرجاء كتابة اسم الجهة' using errcode = 'P0001';
  end if;
  if v_contact is null or char_length(v_contact) < 2 then
    raise exception 'الرجاء كتابة اسم المسؤول' using errcode = 'P0001';
  end if;
  if char_length(v_phone) < 9 or char_length(v_phone) > 15 then
    raise exception 'رقم التواصل غير صحيح' using errcode = 'P0001';
  end if;
  if not private.valid_email(v_email) then
    raise exception 'البريد الإلكتروني غير صحيح' using errcode = 'P0001';
  end if;

  insert into public.partnership_requests (org_name, contact_name, phone, email, partner_type, message)
  values (
    v_org, v_contact, v_phone, v_email,
    case when p_payload ->> 'partner_type' in ('company', 'restaurant', 'hotel', 'caterer', 'government', 'charity', 'individual', 'other')
         then p_payload ->> 'partner_type' else 'other' end,
    private.clean_text(p_payload ->> 'message', 4000)
  );
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.submit_contact_message(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := private.clean_text(p_payload ->> 'name', 120);
  v_phone text := nullif(private.normalize_phone(p_payload ->> 'phone'), '');
  v_email text := lower(private.clean_text(p_payload ->> 'email', 200));
  v_message text := private.clean_text(p_payload ->> 'message', 4000);
begin
  if private.clean_text(p_payload ->> 'website', 200) is not null then
    return jsonb_build_object('ok', true);
  end if;

  perform private.check_rate_limit('contact', 5, interval '1 hour');

  if v_name is null or char_length(v_name) < 2 then
    raise exception 'الرجاء كتابة الاسم' using errcode = 'P0001';
  end if;
  if v_phone is null and v_email is null then
    raise exception 'الرجاء كتابة رقم الجوال أو البريد للتواصل معك' using errcode = 'P0001';
  end if;
  if v_phone is not null and (char_length(v_phone) < 9 or char_length(v_phone) > 15) then
    raise exception 'رقم الجوال غير صحيح' using errcode = 'P0001';
  end if;
  if not private.valid_email(v_email) then
    raise exception 'البريد الإلكتروني غير صحيح' using errcode = 'P0001';
  end if;
  if v_message is null or char_length(v_message) < 5 then
    raise exception 'الرجاء كتابة الرسالة' using errcode = 'P0001';
  end if;

  insert into public.contact_messages (name, phone, email, subject, message)
  values (v_name, v_phone, v_email, private.clean_text(p_payload ->> 'subject', 200), v_message);
  return jsonb_build_object('ok', true);
end;
$$;

-- -----------------------------------------------------------------------------
-- الصلاحيات على الدوال
-- -----------------------------------------------------------------------------
grant execute on function private.normalize_phone(text) to authenticated, service_role;

revoke execute on function public.public_stats() from public;
revoke execute on function public.public_site() from public;
revoke execute on function public.public_home() from public;
revoke execute on function public.public_initiatives(text) from public;
revoke execute on function public.public_initiative(text) from public;
revoke execute on function public.public_news_list(text, integer, integer) from public;
revoke execute on function public.public_news_item(text) from public;
revoke execute on function public.public_page(text) from public;
revoke execute on function public.public_publications() from public;
revoke execute on function public.public_partners() from public;
revoke execute on function public.public_albums() from public;
revoke execute on function public.public_album(text) from public;
revoke execute on function public.submit_volunteer_application(jsonb) from public;
revoke execute on function public.submit_partnership_request(jsonb) from public;
revoke execute on function public.submit_contact_message(jsonb) from public;

grant execute on function public.public_stats() to anon, authenticated, service_role;
grant execute on function public.public_site() to anon, authenticated, service_role;
grant execute on function public.public_home() to anon, authenticated, service_role;
grant execute on function public.public_initiatives(text) to anon, authenticated, service_role;
grant execute on function public.public_initiative(text) to anon, authenticated, service_role;
grant execute on function public.public_news_list(text, integer, integer) to anon, authenticated, service_role;
grant execute on function public.public_news_item(text) to anon, authenticated, service_role;
grant execute on function public.public_page(text) to anon, authenticated, service_role;
grant execute on function public.public_publications() to anon, authenticated, service_role;
grant execute on function public.public_partners() to anon, authenticated, service_role;
grant execute on function public.public_albums() to anon, authenticated, service_role;
grant execute on function public.public_album(text) to anon, authenticated, service_role;
grant execute on function public.submit_volunteer_application(jsonb) to anon, authenticated, service_role;
grant execute on function public.submit_partnership_request(jsonb) to anon, authenticated, service_role;
grant execute on function public.submit_contact_message(jsonb) to anon, authenticated, service_role;
