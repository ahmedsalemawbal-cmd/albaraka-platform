-- =============================================================================
-- بيانات تجريبية للتطوير المحلي والعرض فقط
-- كل الأسماء والأرقام هنا وهمية. لا يُشغَّل هذا الملف على قاعدة بيانات الإنتاج.
-- (supabase db push لا يشغّله، و supabase start / db reset يشغّله محليًا فقط)
-- كلمة مرور كل الحسابات التجريبية: Demo@12345
-- =============================================================================

-- -----------------------------------------------------------------------------
-- المستخدمون التجريبيون
-- -----------------------------------------------------------------------------
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                        raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
select
  '00000000-0000-0000-0000-000000000000', u.id::uuid, 'authenticated', 'authenticated', u.email,
  extensions.crypt('Demo@12345', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('full_name', u.full_name),
  now() - interval '200 days', now()
from (values
  ('a0000000-0000-4000-8000-000000000001', 'admin@albaraka.test', 'عبدالله الحربي'),
  ('a0000000-0000-4000-8000-000000000002', 'manager@albaraka.test', 'سالم المالكي'),
  ('a0000000-0000-4000-8000-000000000003', 'finance@albaraka.test', 'محمد الشهري'),
  ('a0000000-0000-4000-8000-000000000004', 'operations@albaraka.test', 'علي عسيري'),
  ('a0000000-0000-4000-8000-000000000005', 'volunteers@albaraka.test', 'فهد القحطاني'),
  ('a0000000-0000-4000-8000-000000000006', 'media@albaraka.test', 'نورة الزهراني'),
  ('a0000000-0000-4000-8000-000000000007', 'governance@albaraka.test', 'خالد الغامدي'),
  ('a0000000-0000-4000-8000-000000000008', 'viewer@albaraka.test', 'د. أحمد الفيفي')
) as u(id, email, full_name);

insert into auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id::text, u.id,
       jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
       'email', now(), now(), now()
from auth.users u
where u.email like '%@albaraka.test';

update public.profiles p set job_title = j.title, phone = j.phone
from (values
  ('a0000000-0000-4000-8000-000000000001'::uuid, 'مدير النظام', '0500000001'),
  ('a0000000-0000-4000-8000-000000000002'::uuid, 'المدير التنفيذي', '0500000002'),
  ('a0000000-0000-4000-8000-000000000003'::uuid, 'المحاسب', '0500000003'),
  ('a0000000-0000-4000-8000-000000000004'::uuid, 'مسؤول العمليات', '0500000004'),
  ('a0000000-0000-4000-8000-000000000005'::uuid, 'منسق التطوع', '0500000005'),
  ('a0000000-0000-4000-8000-000000000006'::uuid, 'مسؤولة الإعلام', '0500000006'),
  ('a0000000-0000-4000-8000-000000000007'::uuid, 'سكرتير مجلس الإدارة', '0500000007'),
  ('a0000000-0000-4000-8000-000000000008'::uuid, 'عضو مجلس الإدارة', '0500000008')
) as j(id, title, phone)
where p.id = j.id;

insert into public.user_roles (user_id, role) values
  ('a0000000-0000-4000-8000-000000000001', 'admin'),
  ('a0000000-0000-4000-8000-000000000002', 'manager'),
  ('a0000000-0000-4000-8000-000000000003', 'finance'),
  ('a0000000-0000-4000-8000-000000000004', 'operations'),
  ('a0000000-0000-4000-8000-000000000005', 'volunteers'),
  ('a0000000-0000-4000-8000-000000000006', 'media'),
  ('a0000000-0000-4000-8000-000000000007', 'governance'),
  ('a0000000-0000-4000-8000-000000000008', 'viewer');

-- -----------------------------------------------------------------------------
-- بقية البيانات تُنشأ باسم المستخدم المسؤول عن كل وحدة (لتظهر في سجل العمليات)
-- -----------------------------------------------------------------------------
do $seed$
declare
  u_admin uuid := 'a0000000-0000-4000-8000-000000000001';
  u_manager uuid := 'a0000000-0000-4000-8000-000000000002';
  u_finance uuid := 'a0000000-0000-4000-8000-000000000003';
  u_ops uuid := 'a0000000-0000-4000-8000-000000000004';
  u_vol uuid := 'a0000000-0000-4000-8000-000000000005';
  u_media uuid := 'a0000000-0000-4000-8000-000000000006';
  u_gov uuid := 'a0000000-0000-4000-8000-000000000007';

  i_daily uuid; i_events uuid; i_aware uuid; i_ramadan uuid; i_field uuid; i_bread uuid;
  p_ids uuid[];
  s_ids uuid[];
  b_ids uuid[];
  v_ids uuid[];
  m_board uuid; m_general uuid; m_board2 uuid;
  bud uuid;
  cat_rev uuid[];
  cat_exp uuid[];
  alb uuid[];
  k integer;
begin
  -- ===== المبادرات (الإعلام والعمليات) =====
  perform set_config('request.jwt.claims', json_build_object('sub', u_ops, 'role', 'authenticated')::text, true);

  insert into public.initiatives (title, slug, summary, description, category, status, start_date, end_date, location,
                                  target_meals, target_beneficiaries, budget_amount, manager_id, is_public, is_featured, sort_order)
  values ('مبادرة حفظ الفائض اليومي', 'daily-surplus',
          'استلام فائض الطعام يوميًا من المطاعم والمطابخ وإعادة توزيعه على الأسر المستحقة في نفس اليوم.',
          'تعمل المبادرة بفرق ميدانية تستلم الفائض الصالح من المطاعم والمطابخ المركزية، ثم يُفرز ويُغلّف ويُوزَّع على الأسر المسجلة خلال ساعات.' || chr(10) || chr(10) || '## كيف تعمل؟' || chr(10) || '- بلاغ من الجهة المانحة' || chr(10) || '- استلام وفحص الجودة' || chr(10) || '- تغليف وتوزيع على الأسر',
          'food_rescue', 'active', current_date - 180, null, 'محافظة بيش', 30000, 400, 45000, u_ops, true, true, 1)
  returning id into i_daily;

  insert into public.initiatives (title, slug, summary, category, status, start_date, location, target_meals, manager_id, is_public, is_featured, sort_order)
  values ('مبادرة ولائم الخير', 'walaem-alkhair',
          'حفظ فائض الولائم والمناسبات وقاعات الأفراح، بالتنسيق المسبق مع أصحاب المناسبات.',
          'food_rescue', 'active', current_date - 150, 'قاعات الاحتفالات في بيش', 15000, u_ops, true, true, 2)
  returning id into i_events;

  insert into public.initiatives (title, slug, summary, category, status, start_date, location, manager_id, is_public, sort_order)
  values ('برنامج "لا تهدر" التوعوي', 'la-tohdir',
          'حملات توعوية في المدارس والمساجد ووسائل التواصل للحد من الهدر الغذائي في البيت والمناسبات.',
          'awareness', 'active', current_date - 120, 'مدارس ومساجد المحافظة', u_media, true, 3)
  returning id into i_aware;

  insert into public.initiatives (title, slug, summary, category, status, start_date, end_date, location, target_beneficiaries, manager_id, is_public, sort_order)
  values ('سلال رمضان', 'ramadan-baskets',
          'توزيع سلال غذائية رمضانية على الأسر المسجلة بالتعاون مع الشركاء.',
          'seasonal', 'completed', date '2026-02-15', date '2026-03-20', 'محافظة بيش', 250, u_ops, true, 4)
  returning id into i_ramadan;

  insert into public.initiatives (title, slug, summary, category, status, start_date, location, manager_id, is_public, sort_order)
  values ('فرص التطوع الميداني', 'field-volunteering',
          'فرص تطوعية في الاستلام والفرز والتوزيع والتوعية، بساعات معتمدة وشهادات مشاركة.',
          'volunteering', 'active', current_date - 170, 'مقر الجمعية والميدان', u_vol, true, 5)
  returning id into i_field;

  insert into public.initiatives (title, slug, summary, category, status, start_date, location, target_meals, manager_id, is_public, sort_order)
  values ('مبادرة الخبز الطازج', 'fresh-bread',
          'استلام الخبز والمعجنات غير المباعة من المخابز في نهاية اليوم وتوزيعها صباح اليوم التالي.',
          'food_rescue', 'planned', current_date + 20, 'مخابز المحافظة', 8000, u_ops, true, 6)
  returning id into i_bread;

  -- ===== الشركاء =====
  perform set_config('request.jwt.claims', json_build_object('sub', u_gov, 'role', 'authenticated')::text, true);

  with ins as (
    insert into public.partners (name, partner_type, sector, contact_name, phone, email, city, status, is_public, sort_order, since_date)
    values
      ('مطعم النخيل', 'restaurant', 'مطاعم', 'أبو فيصل', '0551000001', null, 'بيش', 'active', true, 1, current_date - 170),
      ('قاعة الريم للاحتفالات', 'caterer', 'قاعات ومناسبات', 'مدير القاعة', '0551000002', null, 'بيش', 'active', true, 2, current_date - 160),
      ('مخابز السنابل', 'company', 'مخابز', 'المشرف', '0551000003', null, 'بيش', 'active', true, 3, current_date - 90),
      ('شركة الوادي للتموين', 'company', 'تموين ومطابخ مركزية', 'إدارة المشتريات', '0551000004', 'csr@example.com', 'جازان', 'active', true, 4, current_date - 140),
      ('فندق الواحة', 'hotel', 'ضيافة', 'مدير الأغذية', '0551000005', null, 'جازان', 'active', true, 5, current_date - 100),
      ('مؤسسة نماء المانحة', 'charity', 'جهة مانحة', 'إدارة المنح', '0551000006', 'grants@example.org', 'الرياض', 'active', true, 6, current_date - 200),
      ('بلدية المحافظة', 'government', 'جهة حكومية', 'إدارة الخدمات', '0551000007', null, 'بيش', 'active', false, 7, current_date - 210),
      ('مطبخ الأسرة المنتجة', 'company', 'مطابخ', 'أم محمد', '0551000008', null, 'بيش', 'prospect', false, 8, null)
    returning id, sort_order
  )
  select array_agg(id order by sort_order) into p_ids from ins;

  insert into public.partner_agreements (partner_id, agreement_no, title, agreement_type, start_date, end_date, status, value, signed_by)
  values
    (p_ids[1], 'AGR-001', 'اتفاقية استلام الفائض اليومي', 'partnership', current_date - 170, current_date + 195, 'active', null, 'المدير التنفيذي'),
    (p_ids[2], 'AGR-002', 'مذكرة تفاهم لحفظ فائض المناسبات', 'mou', current_date - 160, current_date + 20, 'active', null, 'المدير التنفيذي'),
    (p_ids[4], 'AGR-003', 'اتفاقية رعاية مبادرة حفظ الفائض', 'sponsorship', current_date - 140, current_date + 225, 'active', 60000, 'رئيس مجلس الإدارة'),
    (p_ids[6], 'AGR-004', 'منحة تشغيل برنامج التوعية', 'sponsorship', current_date - 200, current_date - 5, 'active', 35000, 'رئيس مجلس الإدارة'),
    (p_ids[5], 'AGR-005', 'اتفاقية استلام فائض البوفيه', 'service', current_date - 100, current_date + 265, 'active', null, 'المدير التنفيذي');

  insert into public.partner_correspondence (partner_id, direction, channel, subject, body, corr_date, status, follow_up_date)
  values
    (p_ids[1], 'outgoing', 'letter', 'شكر وتقدير على الشراكة', 'خطاب شكر على التعاون في مبادرة حفظ الفائض اليومي.', current_date - 30, 'closed', null),
    (p_ids[2], 'outgoing', 'email', 'تجديد مذكرة التفاهم', 'مقترح تجديد المذكرة لعام إضافي مع إضافة بند للتنسيق المسبق.', current_date - 6, 'open', current_date + 7),
    (p_ids[4], 'incoming', 'email', 'طلب تقرير الأثر الربعي', 'طلب تقرير يوضح عدد الوجبات المحفوظة والأسر المستفيدة.', current_date - 12, 'open', current_date + 3),
    (p_ids[6], 'outgoing', 'letter', 'تقرير ختامي للمنحة', 'إرسال التقرير الختامي لمنحة برنامج التوعية.', current_date - 3, 'open', current_date + 14),
    (p_ids[5], 'incoming', 'whatsapp', 'جدولة الاستلام الأسبوعي', 'تأكيد مواعيد الاستلام يومي الخميس والجمعة.', current_date - 20, 'closed', null);

  insert into public.partnership_requests (org_name, contact_name, phone, email, partner_type, message, status, created_at)
  values
    ('مطعم الضيافة الشعبي', 'ياسر', '0552000001', null, 'restaurant', 'نرغب بالمشاركة بفائض المطعم يوميًا بعد الإغلاق.', 'new', now() - interval '2 days'),
    ('شركة المروج للأغذية', 'منسق المسؤولية الاجتماعية', '0552000002', 'csr@example.net', 'company', 'نود رعاية حملة توعوية في المدارس.', 'reviewing', now() - interval '9 days');

  -- ===== مصادر الفائض وعمليات الاستلام والتوزيع =====
  perform set_config('request.jwt.claims', json_build_object('sub', u_ops, 'role', 'authenticated')::text, true);

  with ins as (
    insert into public.food_sources (name, source_type, partner_id, contact_name, phone, district)
    values
      ('مطعم النخيل', 'restaurant', p_ids[1], 'أبو فيصل', '0551000001', 'وسط بيش'),
      ('قاعة الريم للاحتفالات', 'event_hall', p_ids[2], 'مدير القاعة', '0551000002', 'حي الروضة'),
      ('مخابز السنابل', 'bakery', p_ids[3], 'المشرف', '0551000003', 'حي الصفا'),
      ('المطبخ المركزي - شركة الوادي', 'caterer', p_ids[4], 'إدارة المطبخ', '0551000004', 'المنطقة الصناعية'),
      ('بوفيه فندق الواحة', 'hotel', p_ids[5], 'مدير الأغذية', '0551000005', 'جازان'),
      ('مطعم البيت الشعبي', 'restaurant', null, 'المالك', '0553000006', 'حي الفيصلية'),
      ('استراحة المناسبات الكبرى', 'event_hall', null, 'المسؤول', '0553000007', 'طريق الملك عبدالعزيز'),
      ('أسر متبرعة (بلاغات منزلية)', 'household', null, null, null, 'متعدد'),
      ('سوق الخضار المركزي', 'farm', null, 'رئيس السوق', '0553000009', 'السوق المركزي'),
      ('مطعم الأصالة', 'restaurant', null, 'المالك', '0553000010', 'حي النزهة')
    returning id, name
  )
  select array_agg(id order by array_position(array['مطعم النخيل', 'قاعة الريم للاحتفالات', 'مخابز السنابل',
           'المطبخ المركزي - شركة الوادي', 'بوفيه فندق الواحة', 'مطعم البيت الشعبي', 'استراحة المناسبات الكبرى',
           'أسر متبرعة (بلاغات منزلية)', 'سوق الخضار المركزي', 'مطعم الأصالة'], name)) into s_ids from ins;

  for k in select g from generate_series(0, 47) as g order by (g * 37) % 175 desc, g loop
    insert into public.food_receipts (source_id, received_at, food_type, description, quantity, unit, estimated_meals,
                                      condition, storage_location, initiative_id, received_by, status)
    values (
      s_ids[1 + (k * 7) % 10],
      date_trunc('hour', now()) - make_interval(days => (k * 37) % 175, hours => (k * 5) % 9),
      (array['cooked', 'cooked', 'bakery', 'packaged', 'fruits_vegetables', 'cooked', 'mixed'])[1 + k % 7],
      (array['أرز ولحم من وليمة', 'وجبات مطعم متبقية', 'خبز ومعجنات', 'مواد غذائية معلبة', 'خضار وفواكه طازجة', 'بوفيه مفتوح', 'وجبات متنوعة'])[1 + k % 7],
      (12 + (k * 37) % 70)::numeric,
      'kg',
      case when k % 17 = 0 then 0 else (12 + (k * 37) % 70) * 3 end,
      case when k % 17 = 0 then 'rejected' when k % 6 = 0 then 'acceptable' else 'good' end,
      case when k % 3 = 0 then 'ثلاجة المقر' else 'غرفة الفرز' end,
      case when (1 + (k * 7) % 10) in (2, 7) then i_events else i_daily end,
      (array['فريق الاستلام أ', 'فريق الاستلام ب', 'متطوعو الفترة المسائية'])[1 + k % 3],
      case when k % 17 = 0 then 'disposed' when (k * 37) % 175 < 8 then 'received' else 'distributed' end
    );
  end loop;

  update public.food_receipts set disposed_quantity = quantity where status = 'disposed';

  insert into public.food_distributions (distributed_at, receipt_id, initiative_id, location, district,
                                         beneficiaries_count, families_count, meals_count, quantity, unit, distributed_by, status)
  select
    r.received_at + interval '3 hours',
    r.id,
    r.initiative_id,
    (array['مقر الجمعية', 'حي الروضة', 'حي الصفا', 'قرى شمال المحافظة', 'حي الفيصلية'])[1 + (extract(day from r.received_at)::integer % 5)],
    (array['وسط بيش', 'حي الروضة', 'حي الصفا', 'الشمال', 'حي الفيصلية'])[1 + (extract(day from r.received_at)::integer % 5)],
    greatest(r.estimated_meals / 3, 1),
    greatest(r.estimated_meals / 6, 1),
    r.estimated_meals - (r.estimated_meals / 12),
    r.quantity,
    'kg',
    (array['فريق التوزيع 1', 'فريق التوزيع 2', 'متطوعو المساء'])[1 + (extract(day from r.received_at)::integer % 3)],
    'completed'
  from public.food_receipts r
  where r.status = 'distributed';

  -- ===== المستفيدون وسجل الاستفادة =====
  with ins as (
    insert into public.beneficiaries (kind, full_name, gender, phone, district, members_count, category, status, housing,
                                      registered_at, is_verified, notes)
    select
      case when g % 6 = 5 then 'individual' else 'family' end,
      (array['أسرة أبو سعد', 'أسرة أم خالد', 'أسرة العم صالح', 'أسرة أبو ناصر', 'أسرة أم ريم', 'العم حسن',
             'أسرة أبو يوسف', 'أسرة أم عبدالرحمن', 'أسرة أبو علي', 'أسرة أم نورة', 'أسرة أبو فهد', 'الخالة فاطمة',
             'أسرة أبو مازن', 'أسرة أم هاني', 'أسرة أبو بدر', 'أسرة أم سلطان', 'أسرة أبو راشد', 'العم إبراهيم',
             'أسرة أبو عمر', 'أسرة أم جود', 'أسرة أبو زياد', 'أسرة أم لمى', 'أسرة أبو تركي', 'الخالة مريم'])[g + 1],
      case when g in (11, 23) then 'female' when g % 6 = 5 then 'male' when g % 4 = 1 then 'female' else 'male' end,
      '054' || lpad((1000000 + g * 7919)::text, 7, '0'),
      (array['وسط بيش', 'حي الروضة', 'حي الصفا', 'الشمال', 'حي الفيصلية', 'حي النزهة'])[1 + g % 6],
      case when g % 6 = 5 then 1 else 3 + (g * 3) % 7 end,
      (array['needy_family', 'low_income', 'orphans', 'widow', 'elderly', 'disabled', 'low_income'])[1 + g % 7],
      case when g = 23 then 'suspended' else 'active' end,
      (array['rented', 'owned', 'rented', 'shared'])[1 + g % 4],
      current_date - (160 - g * 6),
      g % 5 <> 0,
      null
    from generate_series(0, 23) as g
    returning id, registered_at
  )
  select array_agg(id order by registered_at) into b_ids from ins;

  insert into public.beneficiary_members (beneficiary_id, full_name, relation, gender, birth_date)
  select b_ids[1 + g % 20], (array['سعد', 'ريم', 'خالد', 'نورة', 'عبدالله', 'جود', 'فيصل', 'لمى'])[1 + g % 8],
         (array['son', 'daughter', 'son', 'daughter', 'spouse', 'daughter', 'son', 'daughter'])[1 + g % 8],
         case when g % 2 = 0 then 'male' else 'female' end,
         current_date - make_interval(years => 3 + (g * 5) % 30)
  from generate_series(1, 40) as g
  where b_ids[1 + g % 20] in (select id from public.beneficiaries where kind = 'family');

  insert into public.benefit_records (beneficiary_id, benefit_date, benefit_type, quantity, unit, description, initiative_id,
                                      distribution_id, delivered_by)
  select
    b_ids[1 + (g * 5) % 23],
    (d.distributed_at at time zone 'Asia/Riyadh')::date,
    case when g % 9 = 0 then 'food_basket' else 'meals' end,
    case when g % 9 = 0 then 1 else 3 + g % 6 end,
    case when g % 9 = 0 then 'basket' else 'meal' end,
    case when g % 9 = 0 then 'سلة غذائية' else 'وجبات جاهزة' end,
    d.initiative_id,
    d.id,
    d.distributed_by
  from (select row_number() over (order by distributed_at) as rn, * from public.food_distributions) d
  join generate_series(1, 90) as g on d.rn = 1 + (g % (select count(*) from public.food_distributions));

  insert into public.benefit_records (beneficiary_id, benefit_date, benefit_type, quantity, unit, description, initiative_id, delivered_by)
  select b_ids[1 + g], greatest(date '2026-03-01' + (g % 15), current_date - (160 - g * 6)), 'food_basket', 1, 'basket',
         'سلة غذائية', i_ramadan, 'فريق السلال'
  from generate_series(0, 21) as g;

  -- ===== المتطوعون =====
  perform set_config('request.jwt.claims', json_build_object('sub', u_vol, 'role', 'authenticated')::text, true);

  with ins as (
    insert into public.volunteers (full_name, gender, phone, email, city, district, education, occupation, skills, interests,
                                   availability, status, source, joined_at, created_at)
    select
      (array['عبدالرحمن محمد', 'سارة أحمد', 'ماجد علي', 'هند عبدالله', 'تركي سعيد', 'أمل حسن', 'بندر خالد', 'ريم فهد',
             'نواف سالم', 'منى إبراهيم', 'يزيد عمر', 'غادة ناصر', 'سلطان راشد', 'ليلى عادل', 'حمد يوسف', 'دانة مازن',
             'عمر بدر', 'جواهر علي', 'راكان هاني', 'شهد سلطان'])[g + 1],
      case when g % 2 = 0 then 'male' else 'female' end,
      '055' || lpad((2000000 + g * 4241)::text, 7, '0'),
      null,
      'بيش',
      (array['وسط بيش', 'حي الروضة', 'حي الصفا', 'حي الفيصلية', 'حي النزهة'])[1 + g % 5],
      (array['ثانوي', 'بكالوريوس', 'دبلوم', 'بكالوريوس', 'ماجستير'])[1 + g % 5],
      (array['طالب', 'موظف', 'معلم', 'طالبة', 'متقاعد'])[1 + g % 5],
      case g % 4 when 0 then array['قيادة', 'تنظيم'] when 1 then array['تصوير', 'تصميم'] when 2 then array['توعية', 'إلقاء'] else array['إسعافات أولية'] end,
      case g % 3 when 0 then array['التوزيع', 'الاستلام'] when 1 then array['الإعلام'] else array['التوعية', 'التوزيع'] end,
      (array['weekdays', 'weekends', 'evenings', 'flexible'])[1 + g % 4],
      case when g >= 16 then 'pending' when g = 15 then 'inactive' else 'active' end,
      case when g >= 14 then 'website' else 'manual' end,
      case when g < 16 then (now() - make_interval(days => 170 - g * 8))::date end,
      now() - make_interval(days => 170 - g * 8)
    from generate_series(0, 19) as g
    returning id, phone
  )
  select array_agg(id order by phone) into v_ids from ins;

  insert into public.volunteer_participations (volunteer_id, initiative_id, activity_date, hours, role)
  select
    v_ids[1 + (g * 3) % 15],
    (array[i_daily, i_events, i_aware, i_field])[1 + g % 4],
    current_date - ((g * 11) % 170),
    (array[2, 3, 4, 3.5, 5, 2.5])[1 + g % 6]::numeric,
    (array['استلام', 'فرز وتغليف', 'توزيع', 'توعية', 'تصوير'])[1 + g % 5]
  from generate_series(0, 69) as g;

  -- ===== المالية =====
  perform set_config('request.jwt.claims', json_build_object('sub', u_finance, 'role', 'authenticated')::text, true);

  select array_agg(id order by sort_order) into cat_rev from public.finance_categories where kind = 'revenue';
  select array_agg(id order by sort_order) into cat_exp from public.finance_categories where kind = 'expense';

  insert into public.budgets (name, fiscal_year, start_date, end_date, status, notes)
  values ('الميزانية التشغيلية 2026', 2026, date '2026-01-01', date '2026-12-31', 'approved', 'معتمدة من مجلس الإدارة')
  returning id into bud;

  insert into public.budget_lines (budget_id, category_id, planned_amount)
  values
    (bud, cat_rev[1], 60000), (bud, cat_rev[2], 80000), (bud, cat_rev[3], 40000), (bud, cat_rev[5], 35000),
    (bud, cat_exp[1], 55000), (bud, cat_exp[2], 30000), (bud, cat_exp[3], 18000), (bud, cat_exp[4], 24000),
    (bud, cat_exp[5], 36000), (bud, cat_exp[6], 12000), (bud, cat_exp[7], 15000), (bud, cat_exp[8], 20000);

  for k in select g from generate_series(0, 33) as g order by (g * 13) % 175 desc, g loop
    insert into public.revenues (revenue_date, category_id, amount, donor_name, donor_type, payment_method, reference_no,
                                 restriction, initiative_id, budget_id, description, receipt_issued)
    values (
      current_date - ((k * 13) % 175),
      cat_rev[(array[1, 2, 3, 1, 5, 2, 1, 3])[1 + k % 8]],
      (array[500, 15000, 2300, 1000, 35000, 20000, 750, 4100])[1 + k % 8] + (k % 5) * 100,
      (array['فاعل خير', 'شركة الوادي للتموين', 'منصة التبرعات', 'متبرع', 'مؤسسة نماء المانحة', 'رعاية شركة', 'فاعلة خير', 'منصة التبرعات'])[1 + k % 8],
      (array['individual', 'company', 'platform', 'individual', 'charity', 'company', 'individual', 'platform'])[1 + k % 8],
      (array['cash', 'bank_transfer', 'online_platform', 'bank_transfer', 'bank_transfer', 'bank_transfer', 'cash', 'online_platform'])[1 + k % 8],
      'TRX-' || lpad((10000 + k * 17)::text, 6, '0'),
      case when k % 8 in (4, 5) then 'restricted' else 'unrestricted' end,
      case when k % 8 = 4 then i_aware when k % 8 = 1 then i_daily end,
      bud,
      null,
      k % 3 <> 0
    );
  end loop;

  for k in select g from generate_series(0, 29) as g order by (g * 11) % 170 desc, g loop
    -- المصروفات المعتمدة يُدخلها المحاسب ثم يعتمدها المدير التنفيذي
    perform set_config('request.jwt.claims', json_build_object('sub', u_finance, 'role', 'authenticated')::text, true);
    insert into public.expenses (expense_date, category_id, amount, payee, payment_method, reference_no, initiative_id, budget_id, description)
    values (
      current_date - ((k * 11) % 170),
      cat_exp[(array[1, 2, 3, 4, 5, 6, 7, 8, 2, 1])[1 + k % 10]],
      (array[1800, 950, 600, 1200, 3000, 450, 2200, 700, 800, 1500])[1 + k % 10] + (k % 4) * 50,
      (array['مورد مواد التغليف', 'شركة نقل', 'محل أدوات التبريد', 'مكافآت متطوعين', 'مالك المقر', 'شركة الكهرباء', 'مطبعة', 'مكتبة', 'وقود السيارات', 'مستلزمات الفرز'])[1 + k % 10],
      (array['bank_transfer', 'cash', 'card', 'bank_transfer', 'bank_transfer', 'bank_transfer', 'card', 'cash', 'card', 'cash'])[1 + k % 10],
      'INV-' || lpad((5000 + k * 7)::text, 5, '0'),
      case when k % 10 in (0, 1, 9) then i_daily when k % 10 = 6 then i_aware end,
      bud,
      null
    );
    if k >= 3 then
      perform set_config('request.jwt.claims', json_build_object('sub', u_manager, 'role', 'authenticated')::text, true);
      update public.expenses set approval_status = case when k = 7 then 'rejected' else 'approved' end
       where voucher_no = (select voucher_no from public.expenses order by created_at desc, voucher_no desc limit 1);
    end if;
  end loop;

  -- ===== الحوكمة =====
  perform set_config('request.jwt.claims', json_build_object('sub', u_gov, 'role', 'authenticated')::text, true);

  insert into public.meetings (meeting_type, meeting_no, title, meeting_date, location, mode, attendees, quorum_met, agenda, minutes, status)
  values ('board', '2026/03', 'الاجتماع الثالث لمجلس الإدارة', now() - interval '40 days', 'مقر الجمعية', 'in_person',
          'رئيس المجلس، نائب الرئيس، أمين الصندوق، عضوان', true,
          '1. اعتماد التقرير الربعي' || chr(10) || '2. مناقشة تجديد الاتفاقيات' || chr(10) || '3. خطة الربع القادم',
          'اعتمد المجلس التقرير الربعي ووجّه بتجديد اتفاقيات الشركاء الرئيسيين.', 'minutes_approved')
  returning id into m_board;

  insert into public.meetings (meeting_type, meeting_no, title, meeting_date, location, mode, attendees, quorum_met, agenda, status)
  values ('general_assembly', '2026/01', 'اجتماع الجمعية العمومية العادي', now() - interval '120 days', 'قاعة المحافظة', 'in_person',
          '34 عضوًا من أصل 50', true, 'اعتماد القوائم المالية للعام السابق وتعيين المراجع الخارجي.', 'minutes_approved')
  returning id into m_general;

  insert into public.meetings (meeting_type, meeting_no, title, meeting_date, location, mode, agenda, status)
  values ('board', '2026/04', 'الاجتماع الرابع لمجلس الإدارة', now() + interval '12 days', 'عن بعد', 'online',
          '1. متابعة القرارات السابقة' || chr(10) || '2. اعتماد سياسة إدارة المتطوعين المحدثة', 'scheduled')
  returning id into m_board2;

  insert into public.meeting_decisions (meeting_id, decision_no, decision, responsible, due_date, status)
  values
    (m_board, 'ق-2026/03-1', 'اعتماد التقرير الربعي للأداء ونشر ملخصه في الموقع.', 'الإعلام', current_date - 20, 'done'),
    (m_board, 'ق-2026/03-2', 'تجديد اتفاقيات الشركاء المنتهية خلال الربع القادم.', 'المدير التنفيذي', current_date + 15, 'in_progress'),
    (m_board, 'ق-2026/03-3', 'إعداد خطة تشغيل مبادرة الخبز الطازج.', 'مسؤول العمليات', current_date - 2, 'pending'),
    (m_general, 'ج-2026/01-1', 'اعتماد القوائم المالية المدققة للعام السابق.', 'أمين الصندوق', current_date - 110, 'done'),
    (m_general, 'ج-2026/01-2', 'تعيين المراجع الخارجي للعام الحالي.', 'مجلس الإدارة', current_date - 90, 'done');

  insert into public.policies (title, policy_type, version, status, approved_at, approved_meeting_id, review_due, owner)
  values
    ('سياسة تعارض المصالح', 'policy', '2.0', 'approved', current_date - 120, m_general, current_date + 245, 'مجلس الإدارة'),
    ('سياسة الإبلاغ عن المخالفات وحماية المبلغين', 'policy', '1.1', 'approved', current_date - 120, m_general, current_date + 245, 'مجلس الإدارة'),
    ('لائحة الصلاحيات المالية', 'regulation', '1.0', 'approved', current_date - 200, null, current_date - 10, 'أمين الصندوق'),
    ('إجراءات استلام الفائض وفحص الجودة', 'procedure', '1.3', 'approved', current_date - 60, m_board, current_date + 300, 'مسؤول العمليات'),
    ('سياسة إدارة المتطوعين', 'policy', '2.0-مسودة', 'under_review', null, null, current_date + 12, 'منسق التطوع'),
    ('سياسة الاحتفاظ بالوثائق وإتلافها', 'policy', '1.0', 'draft', null, null, null, 'السكرتارية');

  insert into public.governance_indicators (code, title, standard, period_year, status, owner_id, due_date, evidence_notes, score, max_score)
  values
    ('C-01', 'عقد اجتماعات مجلس الإدارة وفق النظام وتوثيق المحاضر', 'compliance', extract(year from now())::int, 'met', u_gov, null, 'محاضر الاجتماعات موقعة ومؤرشفة.', 10, 10),
    ('C-02', 'عقد الجمعية العمومية العادية في موعدها', 'compliance', extract(year from now())::int, 'met', u_gov, null, 'محضر الجمعية العمومية.', 10, 10),
    ('C-03', 'تحديث بيانات الجمعية في المنصة الوطنية', 'compliance', extract(year from now())::int, 'in_progress', u_gov, current_date + 25, null, null, 5),
    ('T-01', 'نشر التقرير السنوي والقوائم المالية في الموقع', 'transparency', extract(year from now())::int, 'met', u_media, null, 'رابط التقرير في صفحة الإصدارات.', 8, 8),
    ('T-02', 'الإفصاح عن أعضاء مجلس الإدارة والإدارة التنفيذية', 'transparency', extract(year from now())::int, 'in_progress', u_media, current_date + 10, null, null, 6),
    ('T-03', 'نشر سياسات الحوكمة المعتمدة', 'transparency', extract(year from now())::int, 'not_started', u_gov, current_date + 40, null, null, 6),
    ('F-01', 'إعداد الميزانية التقديرية واعتمادها', 'financial_safety', extract(year from now())::int, 'met', u_finance, null, 'محضر اعتماد الميزانية.', 10, 10),
    ('F-02', 'المراجعة الخارجية للقوائم المالية', 'financial_safety', extract(year from now())::int, 'met', u_finance, null, 'تقرير المراجع الخارجي.', 10, 10),
    ('F-03', 'توثيق كل المصروفات بمستندات معتمدة', 'financial_safety', extract(year from now())::int, 'in_progress', u_finance, current_date + 30, 'جاري استكمال إرفاق المستندات في النظام.', null, 8);

  insert into public.compliance_deadlines (title, authority, description, due_date, recurrence, status, responsible_id, submitted_at)
  values
    ('رفع التقرير المالي الربعي', 'المركز الوطني لتنمية القطاع غير الربحي', 'تقرير الإيرادات والمصروفات للربع.', current_date + 9, 'quarterly', 'pending', u_finance, null),
    ('تحديث بيانات أعضاء الجمعية العمومية', 'المركز الوطني لتنمية القطاع غير الربحي', null, current_date + 28, 'yearly', 'pending', u_gov, null),
    ('رفع محضر اجتماع مجلس الإدارة', 'المركز الوطني لتنمية القطاع غير الربحي', null, current_date - 4, 'none', 'pending', u_gov, null),
    ('تقرير الأثر نصف السنوي للمانح', 'مؤسسة نماء المانحة', 'وفق اتفاقية المنحة.', current_date - 35, 'semiannual', 'submitted', u_manager, current_date - 37),
    ('تجديد الترخيص البلدي للمقر', 'بلدية المحافظة', null, current_date + 75, 'yearly', 'pending', u_manager, null);

  -- ===== الشؤون الإدارية =====
  perform set_config('request.jwt.claims', json_build_object('sub', u_manager, 'role', 'authenticated')::text, true);

  insert into public.tasks (title, description, priority, status, assignee_id, due_date, related_module)
  values
    ('إعداد تقرير الأثر الربعي لشركة الوادي', 'يشمل الوجبات المحفوظة والأسر المستفيدة وصور التوزيع.', 'high', 'in_progress', u_ops, current_date + 3, 'partners'),
    ('اعتماد مصروفات الأسبوع', null, 'normal', 'todo', u_manager, current_date + 1, 'finance'),
    ('تحديث صفحة "عن الجمعية" في الموقع', 'إضافة الرؤية والرسالة وأعضاء المجلس.', 'normal', 'todo', u_media, current_date + 7, 'content'),
    ('التواصل مع المتطوعين الجدد المسجلين من الموقع', null, 'high', 'todo', u_vol, current_date - 1, 'volunteers'),
    ('رفع محضر الاجتماع الثالث للمنصة', null, 'urgent', 'todo', u_gov, current_date - 4, 'governance'),
    ('صيانة ثلاجة المقر', 'الثلاجة تحتاج فحص دوري.', 'normal', 'done', u_ops, current_date - 10, 'food'),
    ('تصميم منشورات حملة "لا تهدر"', null, 'low', 'in_progress', u_media, current_date + 14, 'content'),
    ('مراجعة سياسة إدارة المتطوعين', null, 'normal', 'todo', u_gov, current_date + 10, 'governance');

  insert into public.letters (direction, reference_no, letter_date, subject, sender, recipient, summary, priority, status, partner_id, assigned_to, due_date)
  values
    ('incoming', 'و/1447/233', current_date - 15, 'طلب بيانات المستفيدين لحملة الشتاء', 'جمعية خيرية شقيقة', 'جمعية البركة', 'طلب تنسيق لتفادي ازدواجية الاستفادة.', 'normal', 'in_progress', null, u_ops, current_date + 5),
    ('outgoing', null, current_date - 30, 'شكر وتقدير لمطعم النخيل', 'جمعية البركة', 'مطعم النخيل', null, 'low', 'closed', p_ids[1], null, null),
    ('outgoing', null, current_date - 6, 'طلب تجديد مذكرة التفاهم', 'جمعية البركة', 'قاعة الريم للاحتفالات', null, 'normal', 'registered', p_ids[2], u_manager, current_date + 10),
    ('incoming', 'ب/1447/88', current_date - 22, 'تعميم بشأن اشتراطات سلامة الغذاء', 'بلدية المحافظة', 'جمعية البركة', 'اشتراطات حفظ ونقل الأغذية.', 'high', 'closed', p_ids[7], null, null),
    ('outgoing', null, current_date - 2, 'تقرير ختامي لمنحة برنامج التوعية', 'جمعية البركة', 'مؤسسة نماء المانحة', null, 'high', 'registered', p_ids[6], u_manager, current_date + 14);

  insert into public.archive_documents (title, category, reference_no, doc_date, description, tags, confidentiality)
  values
    ('شهادة تسجيل الجمعية', 'legal', 'REG-0001', current_date - 900, 'شهادة التسجيل لدى المركز الوطني.', array['ترخيص', 'رسمي'], 'normal'),
    ('النظام الأساسي للجمعية', 'legal', null, current_date - 900, null, array['نظام', 'حوكمة'], 'normal'),
    ('القوائم المالية المدققة للعام السابق', 'financial', 'FS-2025', current_date - 115, null, array['مالية', 'مراجعة'], 'normal'),
    ('عقد إيجار المقر', 'legal', 'LEASE-2026', current_date - 300, null, array['عقود'], 'confidential'),
    ('دليل الهوية البصرية', 'media', null, current_date - 150, null, array['هوية', 'تصميم'], 'normal');

  insert into public.contact_messages (name, phone, email, subject, message, status, created_at)
  values
    ('أم عبدالله', '0557000001', null, 'استفسار عن التسجيل', 'كيف يمكن تسجيل أسرة محتاجة في الجمعية؟', 'new', now() - interval '1 day'),
    ('مدير مدرسة', '0557000002', 'school@example.com', 'طلب محاضرة توعوية', 'نرغب في استضافة برنامج "لا تهدر" في المدرسة.', 'new', now() - interval '3 days'),
    ('صاحب مطعم', '0557000003', null, 'التبرع بالفائض', 'لدي فائض يومي وأرغب بالتعاون.', 'closed', now() - interval '25 days');

  -- ===== المحتوى والمعرض =====
  perform set_config('request.jwt.claims', json_build_object('sub', u_media, 'role', 'authenticated')::text, true);

  update public.pages set is_published = true,
    body = case slug
      when 'about' then '## من نحن' || chr(10) || chr(10) || 'جمعية البركة لحفظ النعمة جمعية أهلية مسجلة في محافظة بيش، تأسست لتجمع جهود المجتمع في الحد من الهدر الغذائي، وتوصل فائض الطعام الصالح إلى الأسر المستحقة بكرامة وأمان.' || chr(10) || chr(10) || '## ماذا نعمل؟' || chr(10) || '- نستلم الفائض من المطاعم والقاعات والفنادق والأسر.' || chr(10) || '- نفحص الجودة ونفرز ونغلّف.' || chr(10) || '- نوزّع على الأسر المسجلة في نفس اليوم.' || chr(10) || '- ننشر الوعي بقيمة النعمة.'
      when 'vision-mission' then '## الرؤية' || chr(10) || chr(10) || 'مجتمع يحفظ النعمة ولا يهدرها.' || chr(10) || chr(10) || '## الرسالة' || chr(10) || chr(10) || 'نحفظ فائض الطعام ونوصله لمستحقيه عبر شراكات فاعلة وعمل تطوعي منظم وتوعية مستمرة.'
      when 'goals' then '- الحد من الهدر الغذائي في المحافظة.' || chr(10) || '- إيصال الفائض الصالح لمستحقيه بكرامة.' || chr(10) || '- بناء شراكات مستدامة مع القطاع الخاص.' || chr(10) || '- تنمية العمل التطوعي.' || chr(10) || '- نشر ثقافة حفظ النعمة.'
      else body end
  where slug in ('about', 'vision-mission', 'goals', 'awareness');

  insert into public.news (title, excerpt, body, category, status, published_at, is_featured, initiative_id)
  values
    ('حفظ أكثر من ألف وجبة خلال أسبوع المناسبات', 'بالتعاون مع قاعات الاحتفالات، حفظت فرق الجمعية فائض ولائم أسبوع المناسبات ووزعته على الأسر.',
     'في أسبوع حافل بالمناسبات، استلمت فرق الجمعية فائض الولائم من عدد من القاعات بالتنسيق المسبق مع أصحاب المناسبات، وتم فحصه وتغليفه وتوزيعه خلال ساعات.' || chr(10) || chr(10) || 'نشكر شركاءنا ومتطوعينا على هذا الجهد.',
     'news', 'published', now() - interval '4 days', true, i_events),
    ('انطلاق برنامج "لا تهدر" في مدارس المحافظة', 'زيارات توعوية لطلاب المدارس عن قيمة النعمة وطرق الحد من الهدر.',
     'انطلقت المرحلة الثانية من برنامج "لا تهدر" التوعوي، وتشمل زيارات للمدارس ومسابقات للطلاب.', 'awareness', 'published', now() - interval '11 days', false, i_aware),
    ('توقيع اتفاقية رعاية مع شركة الوادي للتموين', 'اتفاقية لرعاية مبادرة حفظ الفائض اليومي لمدة عام.',
     'وقعت الجمعية اتفاقية رعاية مع شركة الوادي للتموين لدعم تشغيل مبادرة حفظ الفائض اليومي.', 'news', 'published', now() - interval '20 days', false, i_daily),
    ('5 نصائح للحد من هدر الطعام في البيت', 'خطوات بسيطة تحفظ النعمة وتوفر المال.',
     '1. خطط لمشترياتك.' || chr(10) || '2. اطبخ بقدر الحاجة.' || chr(10) || '3. احفظ الفائض بطريقة صحيحة.' || chr(10) || '4. استخدم الفائض في وجبة جديدة.' || chr(10) || '5. تواصل معنا إذا كان لديك فائض كبير.',
     'awareness', 'published', now() - interval '28 days', false, i_aware),
    ('تكريم المتطوعين المتميزين', 'حفل تكريم لأكثر المتطوعين مشاركة خلال الربع الماضي.',
     'كرمت الجمعية متطوعيها المتميزين تقديرًا لعطائهم.', 'event', 'published', now() - interval '45 days', false, i_field),
    ('مسودة: خطة مبادرة الخبز الطازج', 'تفاصيل المبادرة القادمة.', 'قيد الإعداد.', 'announcement', 'draft', null, false, i_bread);

  insert into public.publications (title, pub_type, year, summary, is_published, published_at)
  values
    ('التقرير السنوي 2025', 'annual_report', 2025, 'أبرز إنجازات الجمعية وأرقام الأثر للعام 2025.', true, now() - interval '100 days'),
    ('القوائم المالية المدققة 2025', 'financial_report', 2025, 'القوائم المالية للعام 2025 مع تقرير المراجع الخارجي.', true, now() - interval '100 days'),
    ('دليل حفظ النعمة في المناسبات', 'awareness_guide', 2026, 'دليل مختصر لأصحاب المناسبات والقاعات.', true, now() - interval '60 days');

  with ins as (
    insert into public.media_albums (title, description, category_id, initiative_id, event_date, is_public, sort_order)
    values
      ('توزيع فائض ولائم الأسبوع', 'صور من توزيع فائض الولائم على الأسر.', (select id from public.media_categories where slug = 'distribution'), i_events, current_date - 4, true, 1),
      ('فرق الاستلام والفرز', 'متطوعونا أثناء استلام الفائض وفحصه وفرزه.', (select id from public.media_categories where slug = 'volunteering'), i_daily, current_date - 18, true, 2),
      ('برنامج لا تهدر في المدارس', 'زيارات توعوية للمدارس.', (select id from public.media_categories where slug = 'awareness'), i_aware, current_date - 11, true, 3)
    returning id, sort_order
  )
  select array_agg(id order by sort_order) into alb from ins;

  insert into public.media_items (album_id, category_id, title, media_type, storage_path, width, height, tags, is_public, taken_at, sort_order)
  select
    alb[1 + g % 3],
    (select category_id from public.media_albums where id = alb[1 + g % 3]),
    (array['تغليف الوجبات', 'فريق التوزيع', 'فحص الجودة', 'زيارة مدرسة', 'استلام من قاعة', 'متطوعو المساء',
           'سلال جاهزة', 'تحميل السيارة', 'ورشة توعية', 'فرز الخبز', 'توزيع في الحي', 'لقاء الشركاء'])[g + 1],
    'image',
    'media/demo/photo-' || lpad((g + 1)::text, 2, '0') || '.jpg',
    1600, 1067,
    array['ميداني'],
    true,
    current_date - (g * 3),
    g
  from generate_series(0, 11) as g;

  -- صور توضيحية للعرض (ملفات media/demo موجودة في مجلد public للتطبيقين، وفي Supabase المحلي تظهر صورة بديلة)
  update public.initiatives i set cover_path = 'media/demo/photo-' || c.n || '.jpg'
  from (values ('daily-surplus', '01'), ('walaem-alkhair', '05'), ('la-tohdir', '09'), ('ramadan-baskets', '07'),
               ('field-volunteering', '06'), ('fresh-bread', '10')) as c(slug, n)
  where i.slug = c.slug;

  update public.news n set cover_path = 'media/demo/photo-' || c.n || '.jpg'
  from (select id, row_number() over (order by published_at desc nulls last) as rn from public.news) r
  join (values (1, '02'), (2, '04'), (3, '12'), (4, '03'), (5, '06'), (6, '10')) as c(rn, n) on c.rn = r.rn
  where n.id = r.id;

  update public.publications set cover_path = 'media/demo/photo-11.jpg';

  -- ===== إعدادات العرض =====
  perform set_config('request.jwt.claims', json_build_object('sub', u_admin, 'role', 'authenticated')::text, true);

  update public.settings
     set value = value || jsonb_build_object('phone', '0170000000', 'whatsapp', '966500000000')
   where key = 'site.contact';
  update public.settings
     set value = jsonb_build_object('meals_saved', 12500, 'families', 150, 'volunteers', 40, 'partners', 5, 'kg_saved', 4100)
   where key = 'site.stats_baseline';

  perform set_config('request.jwt.claims', '', true);
end
$seed$;
