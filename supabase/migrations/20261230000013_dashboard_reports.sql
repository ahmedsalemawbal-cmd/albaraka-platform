-- =============================================================================
-- 0013 · لوحة المؤشرات، السلاسل الشهرية، تقرير الفترة، البحث الشامل
-- =============================================================================
-- كل قسم في النتائج يظهر فقط إذا كان للمستخدم صلاحية قراءة وحدته، وإلا يُرجع null.

create or replace function private.riyadh_today()
returns date
language sql
stable
as $$
  select (now() at time zone 'Asia/Riyadh')::date;
$$;

create or replace function public.dashboard_summary()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today date := private.riyadh_today();
  v_month date := date_trunc('month', private.riyadh_today())::date;
  v_year date := date_trunc('year', private.riyadh_today())::date;
  -- الفترة المقابلة من الشهر السابق (نفس عدد الأيام المنقضية) لمقارنة عادلة في منتصف الشهر
  v_prev_month date := (date_trunc('month', private.riyadh_today()) - interval '1 month')::date;
  v_prev_cut date := least(
    date_trunc('month', private.riyadh_today())::date,
    (date_trunc('month', private.riyadh_today()) - interval '1 month')::date
      + (private.riyadh_today() - date_trunc('month', private.riyadh_today())::date) + 1);
  v_uid uuid := auth.uid();
  v_result jsonb := '{}'::jsonb;
  v_inbox jsonb := '{}'::jsonb;
begin
  if not public.is_staff() then
    raise exception 'غير مصرح' using errcode = '42501';
  end if;

  if public.has_permission('initiatives', 'read') then
    v_result := v_result || jsonb_build_object('initiatives', (
      select jsonb_build_object(
        'active', count(*) filter (where status = 'active'),
        'planned', count(*) filter (where status = 'planned'),
        'completed', count(*) filter (where status = 'completed'),
        'total', count(*))
      from public.initiatives));
  end if;

  if public.has_permission('volunteers', 'read') then
    v_result := v_result || jsonb_build_object('volunteers', jsonb_build_object(
      'active', (select count(*) from public.volunteers where status = 'active'),
      'pending', (select count(*) from public.volunteers where status = 'pending'),
      'hours_month', (select coalesce(sum(hours), 0) from public.volunteer_participations where activity_date >= v_month),
      'hours_total', (select coalesce(sum(hours), 0) from public.volunteer_participations)));
    v_inbox := v_inbox || jsonb_build_object('volunteer_applications',
      (select count(*) from public.volunteers where status = 'pending' and source = 'website'));
  end if;

  if public.has_permission('beneficiaries', 'read') then
    v_result := v_result || jsonb_build_object('beneficiaries', jsonb_build_object(
      'active', (select count(*) from public.beneficiaries where status = 'active'),
      'families', (select count(*) from public.beneficiaries where status = 'active' and kind = 'family'),
      'individuals', (select count(*) from public.beneficiaries where status = 'active' and kind = 'individual'),
      'members', (select coalesce(sum(members_count), 0) from public.beneficiaries where status = 'active'),
      'benefits_month', (select count(*) from public.benefit_records where benefit_date >= v_month)));
  end if;

  if public.has_permission('food', 'read') then
    v_result := v_result || jsonb_build_object('food', jsonb_build_object(
      'meals_saved_month', (select coalesce(sum(estimated_meals), 0) from public.food_receipts
                             where condition <> 'rejected' and received_at >= v_month),
      'meals_saved_total', (select coalesce(sum(estimated_meals), 0) from public.food_receipts where condition <> 'rejected'),
      'meals_distributed_month', (select coalesce(sum(meals_count), 0) from public.food_distributions
                                   where status = 'completed' and distributed_at >= v_month),
      'meals_distributed_total', (select coalesce(sum(meals_count), 0) from public.food_distributions where status = 'completed'),
      'receipts_month', (select count(*) from public.food_receipts where received_at >= v_month),
      'distributions_month', (select count(*) from public.food_distributions where status = 'completed' and distributed_at >= v_month),
      'kg_month', (select coalesce(sum(quantity - disposed_quantity), 0) from public.food_receipts
                    where unit = 'kg' and condition <> 'rejected' and received_at >= v_month),
      'awaiting_distribution', (select count(*) from public.food_receipts where status in ('received', 'sorted') and condition <> 'rejected'),
      'meals_saved_prev_period', (select coalesce(sum(estimated_meals), 0) from public.food_receipts
                                   where condition <> 'rejected' and received_at >= v_prev_month and received_at < v_prev_cut),
      'meals_distributed_prev_period', (select coalesce(sum(meals_count), 0) from public.food_distributions
                                         where status = 'completed' and distributed_at >= v_prev_month and distributed_at < v_prev_cut),
      -- مصادر الفائض هذا الشهر حسب نوع الجهة (بعدد الوجبات)
      'sources_month', coalesce((
        select jsonb_agg(jsonb_build_object('type', t.source_type, 'meals', t.meals) order by t.meals desc)
        from (
          select coalesce(fs.source_type, 'other') as source_type, sum(r.estimated_meals) as meals
          from public.food_receipts r
          left join public.food_sources fs on fs.id = r.source_id
          where r.condition <> 'rejected' and r.received_at >= v_month
          group by 1
          having sum(r.estimated_meals) > 0
        ) t), '[]'::jsonb)));
  end if;

  if public.has_permission('finance', 'read') then
    v_result := v_result || jsonb_build_object('finance', jsonb_build_object(
      'revenue_month', (select coalesce(sum(amount), 0) from public.revenues where revenue_date >= v_month),
      'expense_month', (select coalesce(sum(amount), 0) from public.expenses where approval_status = 'approved' and expense_date >= v_month),
      'revenue_year', (select coalesce(sum(amount), 0) from public.revenues where revenue_date >= v_year),
      'expense_year', (select coalesce(sum(amount), 0) from public.expenses where approval_status = 'approved' and expense_date >= v_year),
      'pending_expenses', (select count(*) from public.expenses where approval_status = 'pending'),
      'pending_expenses_amount', (select coalesce(sum(amount), 0) from public.expenses where approval_status = 'pending')));
  end if;

  if public.has_permission('partners', 'read') then
    v_result := v_result || jsonb_build_object('partners', jsonb_build_object(
      'active', (select count(*) from public.partners where status = 'active'),
      'agreements_active', (select count(*) from public.partner_agreements
                             where status = 'active' and (end_date is null or end_date >= v_today)),
      'agreements_expiring', (select count(*) from public.partner_agreements
                               where status = 'active' and end_date between v_today and v_today + 30)));
    v_inbox := v_inbox || jsonb_build_object('partnership_requests',
      (select count(*) from public.partnership_requests where status = 'new'));
  end if;

  if public.has_permission('governance', 'read') then
    v_result := v_result || jsonb_build_object('governance', jsonb_build_object(
      'deadlines_upcoming', (select count(*) from public.compliance_deadlines
                              where status = 'pending' and due_date between v_today and v_today + 30),
      'deadlines_late', (select count(*) from public.compliance_deadlines where status = 'pending' and due_date < v_today),
      'indicators_total', (select count(*) from public.governance_indicators
                            where period_year = extract(year from v_today) and status <> 'not_applicable'),
      'indicators_met', (select count(*) from public.governance_indicators
                          where period_year = extract(year from v_today) and status = 'met'),
      'decisions_open', (select count(*) from public.meeting_decisions where status in ('pending', 'in_progress')),
      'policies_review_due', (select count(*) from public.policies
                               where review_due is not null and review_due < v_today and status <> 'archived')));
  end if;

  if public.has_permission('admin_affairs', 'read') then
    v_inbox := v_inbox || jsonb_build_object('contact_messages',
      (select count(*) from public.contact_messages where status = 'new'));
  end if;

  v_result := v_result || jsonb_build_object('tasks', jsonb_build_object(
    'mine_open', (select count(*) from public.tasks where assignee_id = v_uid and status in ('todo', 'in_progress')),
    'mine_overdue', (select count(*) from public.tasks
                      where assignee_id = v_uid and status in ('todo', 'in_progress') and due_date < v_today),
    'team_open', case when public.has_permission('admin_affairs', 'read')
                      then (select count(*) from public.tasks where status in ('todo', 'in_progress')) end));

  v_result := v_result || jsonb_build_object('inbox', v_inbox);
  return v_result;
end;
$$;

create or replace function public.dashboard_series(p_months integer default 12)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_months integer := least(greatest(coalesce(p_months, 12), 1), 36);
  v_start date := (date_trunc('month', private.riyadh_today()) - make_interval(months => v_months - 1))::date;
  v_food boolean := public.has_permission('food', 'read');
  v_finance boolean := public.has_permission('finance', 'read');
  v_volunteers boolean := public.has_permission('volunteers', 'read');
  v_beneficiaries boolean := public.has_permission('beneficiaries', 'read');
begin
  if not public.is_staff() then
    raise exception 'غير مصرح' using errcode = '42501';
  end if;

  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'month', to_char(m, 'YYYY-MM'),
      'meals_saved', case when v_food then (
         select coalesce(sum(estimated_meals), 0) from public.food_receipts
         where condition <> 'rejected' and received_at >= m and received_at < m + interval '1 month') end,
      'meals_distributed', case when v_food then (
         select coalesce(sum(meals_count), 0) from public.food_distributions
         where status = 'completed' and distributed_at >= m and distributed_at < m + interval '1 month') end,
      'revenue', case when v_finance then (
         select coalesce(sum(amount), 0) from public.revenues
         where revenue_date >= m and revenue_date < m + interval '1 month') end,
      'expense', case when v_finance then (
         select coalesce(sum(amount), 0) from public.expenses
         where approval_status = 'approved' and expense_date >= m and expense_date < m + interval '1 month') end,
      'volunteer_hours', case when v_volunteers then (
         select coalesce(sum(hours), 0) from public.volunteer_participations
         where activity_date >= m and activity_date < m + interval '1 month') end,
      'benefits', case when v_beneficiaries then (
         select count(*) from public.benefit_records
         where benefit_date >= m and benefit_date < m + interval '1 month') end
    ) order by m), '[]'::jsonb)
    from generate_series(v_start, date_trunc('month', private.riyadh_today())::date, interval '1 month') as m
  );
end;
$$;

create or replace function public.report_period(p_from date, p_to date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_from date := coalesce(p_from, date_trunc('month', private.riyadh_today())::date);
  v_to date := coalesce(p_to, private.riyadh_today());
  v_to_ts timestamptz;
  v_result jsonb;
begin
  if not public.has_permission('reports', 'read') then
    raise exception 'لا تملك صلاحية التقارير' using errcode = '42501';
  end if;
  if v_to < v_from then
    raise exception 'تاريخ النهاية قبل تاريخ البداية' using errcode = '22023';
  end if;
  v_to_ts := (v_to + 1)::timestamp at time zone 'Asia/Riyadh';

  v_result := jsonb_build_object('from', v_from, 'to', v_to, 'generated_at', now());

  if public.has_permission('food', 'read') then
    v_result := v_result || jsonb_build_object('food', jsonb_build_object(
      'receipts', (select count(*) from public.food_receipts
                    where received_at >= v_from::timestamp at time zone 'Asia/Riyadh' and received_at < v_to_ts),
      'meals_saved', (select coalesce(sum(estimated_meals), 0) from public.food_receipts
                       where condition <> 'rejected'
                         and received_at >= v_from::timestamp at time zone 'Asia/Riyadh' and received_at < v_to_ts),
      'kg_received', (select coalesce(sum(quantity - disposed_quantity), 0) from public.food_receipts
                       where unit = 'kg' and condition <> 'rejected'
                         and received_at >= v_from::timestamp at time zone 'Asia/Riyadh' and received_at < v_to_ts),
      'rejected', (select count(*) from public.food_receipts
                    where condition = 'rejected'
                      and received_at >= v_from::timestamp at time zone 'Asia/Riyadh' and received_at < v_to_ts),
      'distributions', (select count(*) from public.food_distributions
                         where status = 'completed'
                           and distributed_at >= v_from::timestamp at time zone 'Asia/Riyadh' and distributed_at < v_to_ts),
      'meals_distributed', (select coalesce(sum(meals_count), 0) from public.food_distributions
                             where status = 'completed'
                               and distributed_at >= v_from::timestamp at time zone 'Asia/Riyadh' and distributed_at < v_to_ts),
      'families_served', (select coalesce(sum(families_count), 0) from public.food_distributions
                           where status = 'completed'
                             and distributed_at >= v_from::timestamp at time zone 'Asia/Riyadh' and distributed_at < v_to_ts),
      'beneficiaries_served', (select coalesce(sum(beneficiaries_count), 0) from public.food_distributions
                                where status = 'completed'
                                  and distributed_at >= v_from::timestamp at time zone 'Asia/Riyadh' and distributed_at < v_to_ts),
      'by_food_type', coalesce((
        select jsonb_agg(jsonb_build_object('key', food_type, 'receipts', c, 'meals', meals) order by meals desc)
        from (select food_type, count(*) as c, coalesce(sum(estimated_meals), 0) as meals
                from public.food_receipts
               where condition <> 'rejected'
                 and received_at >= v_from::timestamp at time zone 'Asia/Riyadh' and received_at < v_to_ts
               group by food_type) x), '[]'::jsonb),
      'top_sources', coalesce((
        select jsonb_agg(jsonb_build_object('name', name, 'receipts', c, 'meals', meals) order by meals desc)
        from (select coalesce(s.name, r.source_name) as name, count(*) as c, coalesce(sum(r.estimated_meals), 0) as meals
                from public.food_receipts r
                left join public.food_sources s on s.id = r.source_id
               where r.condition <> 'rejected'
                 and r.received_at >= v_from::timestamp at time zone 'Asia/Riyadh' and r.received_at < v_to_ts
               group by coalesce(s.name, r.source_name)
               order by meals desc
               limit 10) x), '[]'::jsonb)));
  end if;

  if public.has_permission('beneficiaries', 'read') then
    v_result := v_result || jsonb_build_object('beneficiaries', jsonb_build_object(
      'new_registered', (select count(*) from public.beneficiaries where registered_at between v_from and v_to),
      'benefit_records', (select count(*) from public.benefit_records where benefit_date between v_from and v_to),
      'served', (select count(distinct beneficiary_id) from public.benefit_records where benefit_date between v_from and v_to),
      'by_type', coalesce((
        select jsonb_agg(jsonb_build_object('key', benefit_type, 'count', c, 'quantity', q) order by c desc)
        from (select benefit_type, count(*) as c, coalesce(sum(quantity), 0) as q
                from public.benefit_records where benefit_date between v_from and v_to
               group by benefit_type) x), '[]'::jsonb),
      'by_category', coalesce((
        select jsonb_agg(jsonb_build_object('key', category, 'count', c) order by c desc)
        from (select category, count(*) as c from public.beneficiaries where status = 'active' group by category) x),
        '[]'::jsonb)));
  end if;

  if public.has_permission('volunteers', 'read') then
    v_result := v_result || jsonb_build_object('volunteers', jsonb_build_object(
      'new_volunteers', (select count(*) from public.volunteers
                          where created_at >= v_from::timestamp at time zone 'Asia/Riyadh' and created_at < v_to_ts),
      'participants', (select count(distinct volunteer_id) from public.volunteer_participations
                        where activity_date between v_from and v_to),
      'hours', (select coalesce(sum(hours), 0) from public.volunteer_participations where activity_date between v_from and v_to),
      'participations', (select count(*) from public.volunteer_participations where activity_date between v_from and v_to),
      'top_volunteers', coalesce((
        select jsonb_agg(jsonb_build_object('name', name, 'hours', h) order by h desc)
        from (select v.full_name as name, sum(p.hours) as h
                from public.volunteer_participations p
                join public.volunteers v on v.id = p.volunteer_id
               where p.activity_date between v_from and v_to
               group by v.full_name order by h desc limit 10) x), '[]'::jsonb)));
  end if;

  if public.has_permission('initiatives', 'read') then
    v_result := v_result || jsonb_build_object('initiatives', coalesce((
      select jsonb_agg(jsonb_build_object(
        'title', i.title, 'status', i.status,
        'meals_saved', (select coalesce(sum(r.estimated_meals), 0) from public.food_receipts r
                         where r.initiative_id = i.id and r.condition <> 'rejected'
                           and r.received_at >= v_from::timestamp at time zone 'Asia/Riyadh' and r.received_at < v_to_ts),
        'meals_distributed', (select coalesce(sum(d.meals_count), 0) from public.food_distributions d
                               where d.initiative_id = i.id and d.status = 'completed'
                                 and d.distributed_at >= v_from::timestamp at time zone 'Asia/Riyadh' and d.distributed_at < v_to_ts),
        'volunteer_hours', (select coalesce(sum(p.hours), 0) from public.volunteer_participations p
                             where p.initiative_id = i.id and p.activity_date between v_from and v_to)
      ) order by i.title)
      from public.initiatives i
      where (i.start_date is null or i.start_date <= v_to) and (i.end_date is null or i.end_date >= v_from)
        and i.status <> 'suspended'
    ), '[]'::jsonb));
  end if;

  if public.has_permission('finance', 'read') then
    v_result := v_result || jsonb_build_object('finance', jsonb_build_object(
      'total_revenue', (select coalesce(sum(amount), 0) from public.revenues where revenue_date between v_from and v_to),
      'total_expense', (select coalesce(sum(amount), 0) from public.expenses
                         where approval_status = 'approved' and expense_date between v_from and v_to),
      'pending_expense', (select coalesce(sum(amount), 0) from public.expenses
                           where approval_status = 'pending' and expense_date between v_from and v_to),
      'revenue_by_category', coalesce((
        select jsonb_agg(jsonb_build_object('name', c.name, 'amount', x.a) order by x.a desc)
        from (select category_id, sum(amount) as a from public.revenues
               where revenue_date between v_from and v_to group by category_id) x
        join public.finance_categories c on c.id = x.category_id), '[]'::jsonb),
      'expense_by_category', coalesce((
        select jsonb_agg(jsonb_build_object('name', c.name, 'amount', x.a) order by x.a desc)
        from (select category_id, sum(amount) as a from public.expenses
               where approval_status = 'approved' and expense_date between v_from and v_to group by category_id) x
        join public.finance_categories c on c.id = x.category_id), '[]'::jsonb),
      'revenue_by_donor_type', coalesce((
        select jsonb_agg(jsonb_build_object('key', donor_type, 'amount', a) order by a desc)
        from (select donor_type, sum(amount) as a from public.revenues
               where revenue_date between v_from and v_to group by donor_type) x), '[]'::jsonb),
      'restricted_revenue', (select coalesce(sum(amount), 0) from public.revenues
                              where restriction = 'restricted' and revenue_date between v_from and v_to)));
  end if;

  if public.has_permission('partners', 'read') then
    v_result := v_result || jsonb_build_object('partners', jsonb_build_object(
      'new_partners', (select count(*) from public.partners
                        where created_at >= v_from::timestamp at time zone 'Asia/Riyadh' and created_at < v_to_ts),
      'agreements_started', (select count(*) from public.partner_agreements where start_date between v_from and v_to),
      'correspondence', (select count(*) from public.partner_correspondence where corr_date between v_from and v_to),
      'requests', (select count(*) from public.partnership_requests
                    where created_at >= v_from::timestamp at time zone 'Asia/Riyadh' and created_at < v_to_ts)));
  end if;

  if public.has_permission('governance', 'read') then
    v_result := v_result || jsonb_build_object('governance', jsonb_build_object(
      'meetings_held', (select count(*) from public.meetings
                         where status in ('held', 'minutes_approved')
                           and meeting_date >= v_from::timestamp at time zone 'Asia/Riyadh' and meeting_date < v_to_ts),
      'decisions', (select count(*) from public.meeting_decisions d join public.meetings m on m.id = d.meeting_id
                     where m.meeting_date >= v_from::timestamp at time zone 'Asia/Riyadh' and m.meeting_date < v_to_ts),
      'deadlines_due', (select count(*) from public.compliance_deadlines where due_date between v_from and v_to),
      'deadlines_submitted', (select count(*) from public.compliance_deadlines
                               where due_date between v_from and v_to and status in ('submitted', 'approved')),
      'deadlines_late', (select count(*) from public.compliance_deadlines
                          where due_date between v_from and v_to and status = 'pending' and due_date < private.riyadh_today())));
  end if;

  if public.has_permission('admin_affairs', 'read') then
    v_result := v_result || jsonb_build_object('admin', jsonb_build_object(
      'tasks_created', (select count(*) from public.tasks
                         where created_at >= v_from::timestamp at time zone 'Asia/Riyadh' and created_at < v_to_ts),
      'tasks_done', (select count(*) from public.tasks
                      where completed_at >= v_from::timestamp at time zone 'Asia/Riyadh' and completed_at < v_to_ts),
      'letters_incoming', (select count(*) from public.letters where direction = 'incoming' and letter_date between v_from and v_to),
      'letters_outgoing', (select count(*) from public.letters where direction = 'outgoing' and letter_date between v_from and v_to),
      'contact_messages', (select count(*) from public.contact_messages
                            where created_at >= v_from::timestamp at time zone 'Asia/Riyadh' and created_at < v_to_ts)));
  end if;

  return v_result;
end;
$$;

-- البحث الشامل: يعمل بصلاحيات المستخدم (security invoker) فتُطبَّق RLS على كل جدول
create or replace function public.global_search(p_query text, p_limit integer default 5)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_q text := trim(coalesce(p_query, ''));
  v_like text;
  v_limit integer := least(greatest(coalesce(p_limit, 5), 1), 20);
begin
  if char_length(v_q) < 2 then
    return '[]'::jsonb;
  end if;
  v_like := '%' || replace(replace(replace(v_q, '\', '\\'), '%', '\%'), '_', '\_') || '%';

  return coalesce((
    select jsonb_agg(r) from (
      (select 'initiatives' as type, id, title, status as subtitle from public.initiatives
        where title ilike v_like order by updated_at desc limit v_limit)
      union all
      (select 'volunteers', id, full_name, coalesce(file_no, '') || ' · ' || phone from public.volunteers
        where full_name ilike v_like or phone ilike v_like or file_no ilike v_like order by updated_at desc limit v_limit)
      union all
      (select 'beneficiaries', id, full_name, coalesce(file_no, '') || coalesce(' · ' || phone, '') from public.beneficiaries
        where full_name ilike v_like or file_no ilike v_like or phone ilike v_like or national_id = v_q
        order by updated_at desc limit v_limit)
      union all
      (select 'partners', id, name, partner_type from public.partners
        where name ilike v_like or contact_name ilike v_like order by updated_at desc limit v_limit)
      union all
      (select 'food_receipts', r.id, coalesce(r.receipt_no, '') || ' · ' || coalesce(s.name, r.source_name, ''),
              to_char(r.received_at at time zone 'Asia/Riyadh', 'YYYY-MM-DD')
         from public.food_receipts r left join public.food_sources s on s.id = r.source_id
        where r.receipt_no ilike v_like or r.source_name ilike v_like or s.name ilike v_like
        order by r.received_at desc limit v_limit)
      union all
      (select 'revenues', id, coalesce(voucher_no, '') || ' · ' || coalesce(donor_name, ''), amount::text from public.revenues
        where voucher_no ilike v_like or donor_name ilike v_like or reference_no ilike v_like
        order by revenue_date desc limit v_limit)
      union all
      (select 'expenses', id, coalesce(voucher_no, '') || ' · ' || coalesce(payee, ''), amount::text from public.expenses
        where voucher_no ilike v_like or payee ilike v_like or reference_no ilike v_like
        order by expense_date desc limit v_limit)
      union all
      (select 'letters', id, subject, coalesce(letter_no, '') from public.letters
        where subject ilike v_like or letter_no ilike v_like or reference_no ilike v_like
        order by letter_date desc limit v_limit)
      union all
      (select 'archive_documents', id, title, category from public.archive_documents
        where title ilike v_like or reference_no ilike v_like order by updated_at desc limit v_limit)
      union all
      (select 'meetings', id, title, to_char(meeting_date at time zone 'Asia/Riyadh', 'YYYY-MM-DD') from public.meetings
        where title ilike v_like order by meeting_date desc limit v_limit)
      union all
      (select 'policies', id, title, version from public.policies
        where title ilike v_like order by updated_at desc limit v_limit)
      union all
      (select 'news', id, title, status from public.news
        where title ilike v_like order by updated_at desc limit v_limit)
      union all
      (select 'tasks', id, title, status from public.tasks
        where title ilike v_like order by updated_at desc limit v_limit)
    ) r
  ), '[]'::jsonb);
end;
$$;

revoke execute on function public.dashboard_summary() from public, anon;
revoke execute on function public.dashboard_series(integer) from public, anon;
revoke execute on function public.report_period(date, date) from public, anon;
revoke execute on function public.global_search(text, integer) from public, anon;
revoke execute on function public.my_access() from public, anon;
revoke execute on function public.set_user_roles(uuid, public.app_role[]) from public, anon;
grant execute on function public.dashboard_summary() to authenticated, service_role;
grant execute on function public.dashboard_series(integer) to authenticated, service_role;
grant execute on function public.report_period(date, date) to authenticated, service_role;
grant execute on function public.global_search(text, integer) to authenticated, service_role;
grant execute on function public.my_access() to authenticated, service_role;
grant execute on function public.set_user_roles(uuid, public.app_role[]) to authenticated, service_role;
grant execute on function private.riyadh_today() to authenticated, service_role;
