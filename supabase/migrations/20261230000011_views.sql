-- =============================================================================
-- 0011 · العروض (Views) للقوائم والتفاصيل
-- =============================================================================
-- كل العروض security_invoker = true: تُطبّق صلاحيات RLS للمستخدم الذي يستعلم،
-- فلا يرى أحد من خلال العرض بيانات لا يملك صلاحية قراءتها في الجدول الأصلي.

create view public.v_initiatives with (security_invoker = true) as
select
  i.*,
  m.full_name as manager_name,
  coalesce(fr.meals_saved, 0)::integer as meals_saved,
  coalesce(fd.meals_distributed, 0)::integer as meals_distributed,
  coalesce(vp.volunteer_hours, 0)::numeric(10, 2) as volunteer_hours,
  coalesce(br.beneficiaries_served, 0)::integer as beneficiaries_served
from public.initiatives i
left join public.profiles m on m.id = i.manager_id
left join lateral (
  select sum(r.estimated_meals) as meals_saved
  from public.food_receipts r
  where r.initiative_id = i.id and r.condition <> 'rejected'
) fr on true
left join lateral (
  select sum(d.meals_count) as meals_distributed
  from public.food_distributions d
  where d.initiative_id = i.id and d.status = 'completed'
) fd on true
left join lateral (
  select sum(p.hours) as volunteer_hours
  from public.volunteer_participations p
  where p.initiative_id = i.id
) vp on true
left join lateral (
  select count(distinct b.beneficiary_id) as beneficiaries_served
  from public.benefit_records b
  where b.initiative_id = i.id
) br on true;

create view public.v_news with (security_invoker = true) as
select n.*, i.title as initiative_title
from public.news n
left join public.initiatives i on i.id = n.initiative_id;

create view public.v_media_albums with (security_invoker = true) as
select
  a.*,
  c.name as category_name,
  i.title as initiative_title,
  (select count(*) from public.media_items mi where mi.album_id = a.id)::integer as items_count
from public.media_albums a
left join public.media_categories c on c.id = a.category_id
left join public.initiatives i on i.id = a.initiative_id;

create view public.v_media_items with (security_invoker = true) as
select m.*, a.title as album_title, c.name as category_name
from public.media_items m
left join public.media_albums a on a.id = m.album_id
left join public.media_categories c on c.id = m.category_id;

create view public.v_contact_messages with (security_invoker = true) as
select m.*, h.full_name as handled_by_name
from public.contact_messages m
left join public.profiles h on h.id = m.handled_by;

-- -----------------------------------------------------------------------------
-- الشركاء
-- -----------------------------------------------------------------------------
create view public.v_partners with (security_invoker = true) as
select
  p.*,
  (select count(*) from public.partner_agreements a
     where a.partner_id = p.id and a.status = 'active'
       and (a.end_date is null or a.end_date >= current_date))::integer as active_agreements,
  (select max(c.corr_date) from public.partner_correspondence c where c.partner_id = p.id) as last_correspondence_date,
  (select count(*) from public.partner_correspondence c where c.partner_id = p.id and c.status = 'open')::integer as open_correspondence
from public.partners p;

create view public.v_partner_agreements with (security_invoker = true) as
select
  a.*,
  p.name as partner_name,
  (a.end_date - current_date) as days_to_expiry,
  case
    when a.status = 'active' and a.end_date is not null and a.end_date < current_date then 'expired'
    else a.status
  end as effective_status
from public.partner_agreements a
join public.partners p on p.id = a.partner_id;

create view public.v_partner_correspondence with (security_invoker = true) as
select c.*, p.name as partner_name
from public.partner_correspondence c
join public.partners p on p.id = c.partner_id;

create view public.v_partnership_requests with (security_invoker = true) as
select r.*, p.name as partner_name
from public.partnership_requests r
left join public.partners p on p.id = r.partner_id;

-- -----------------------------------------------------------------------------
-- المتطوعون
-- -----------------------------------------------------------------------------
create view public.v_volunteers with (security_invoker = true) as
select
  v.*,
  coalesce(s.total_hours, 0)::numeric(10, 2) as total_hours,
  coalesce(s.participations_count, 0)::integer as participations_count,
  s.last_activity_date
from public.volunteers v
left join lateral (
  select sum(p.hours) as total_hours, count(*) as participations_count, max(p.activity_date) as last_activity_date
  from public.volunteer_participations p
  where p.volunteer_id = v.id
) s on true;

create view public.v_volunteer_participations with (security_invoker = true) as
select p.*, v.full_name as volunteer_name, v.file_no as volunteer_file_no, i.title as initiative_title
from public.volunteer_participations p
join public.volunteers v on v.id = p.volunteer_id
left join public.initiatives i on i.id = p.initiative_id;

-- -----------------------------------------------------------------------------
-- حفظ النعمة
-- -----------------------------------------------------------------------------
create view public.v_food_sources with (security_invoker = true) as
select
  s.*,
  p.name as partner_name,
  coalesce(r.receipts_count, 0)::integer as receipts_count,
  coalesce(r.meals_total, 0)::integer as meals_total,
  r.last_receipt_at
from public.food_sources s
left join public.partners p on p.id = s.partner_id
left join lateral (
  select count(*) as receipts_count, sum(fr.estimated_meals) filter (where fr.condition <> 'rejected') as meals_total,
         max(fr.received_at) as last_receipt_at
  from public.food_receipts fr
  where fr.source_id = s.id
) r on true;

create view public.v_food_receipts with (security_invoker = true) as
select
  r.*,
  coalesce(s.name, r.source_name) as source_display,
  s.source_type,
  i.title as initiative_title,
  (r.quantity - r.disposed_quantity) as net_quantity,
  (select count(*) from public.food_distributions d where d.receipt_id = r.id)::integer as distributions_count
from public.food_receipts r
left join public.food_sources s on s.id = r.source_id
left join public.initiatives i on i.id = r.initiative_id;

create view public.v_food_distributions with (security_invoker = true) as
select
  d.*,
  r.receipt_no,
  coalesce(s.name, r.source_name) as source_display,
  i.title as initiative_title
from public.food_distributions d
left join public.food_receipts r on r.id = d.receipt_id
left join public.food_sources s on s.id = r.source_id
left join public.initiatives i on i.id = d.initiative_id;

-- -----------------------------------------------------------------------------
-- المستفيدون
-- -----------------------------------------------------------------------------
create view public.v_beneficiaries with (security_invoker = true) as
select
  b.*,
  coalesce(s.benefits_count, 0)::integer as benefits_count,
  s.last_benefit_date,
  coalesce(s.meals_total, 0)::numeric(12, 2) as meals_total,
  (select count(*) from public.beneficiary_members m where m.beneficiary_id = b.id)::integer as members_registered
from public.beneficiaries b
left join lateral (
  select count(*) as benefits_count, max(r.benefit_date) as last_benefit_date,
         sum(r.quantity) filter (where r.unit = 'meal') as meals_total
  from public.benefit_records r
  where r.beneficiary_id = b.id
) s on true;

create view public.v_benefit_records with (security_invoker = true) as
select
  r.*,
  b.full_name as beneficiary_name,
  b.file_no as beneficiary_file_no,
  b.kind as beneficiary_kind,
  i.title as initiative_title,
  d.distribution_no
from public.benefit_records r
join public.beneficiaries b on b.id = r.beneficiary_id
left join public.initiatives i on i.id = r.initiative_id
left join public.food_distributions d on d.id = r.distribution_id;

-- -----------------------------------------------------------------------------
-- الشؤون الإدارية
-- -----------------------------------------------------------------------------
create view public.v_tasks with (security_invoker = true) as
select
  t.*,
  a.full_name as assignee_name,
  c.full_name as creator_name,
  (t.status in ('todo', 'in_progress') and t.due_date is not null and t.due_date < current_date) as is_overdue
from public.tasks t
left join public.profiles a on a.id = t.assignee_id
left join public.profiles c on c.id = t.created_by;

create view public.v_letters with (security_invoker = true) as
select
  l.*,
  p.name as partner_name,
  a.full_name as assigned_name,
  (l.status in ('registered', 'in_progress') and l.due_date is not null and l.due_date < current_date) as is_overdue
from public.letters l
left join public.partners p on p.id = l.partner_id
left join public.profiles a on a.id = l.assigned_to;

create view public.v_archive_documents with (security_invoker = true) as
select
  d.*,
  (select count(*) from public.attachments x
    where x.entity_type = 'archive_documents' and x.entity_id = d.id)::integer as attachments_count
from public.archive_documents d;

-- -----------------------------------------------------------------------------
-- المالية
-- -----------------------------------------------------------------------------
create view public.v_finance_categories with (security_invoker = true) as
select c.*, p.name as parent_name
from public.finance_categories c
left join public.finance_categories p on p.id = c.parent_id;

create view public.v_revenues with (security_invoker = true) as
select r.*, c.name as category_name, i.title as initiative_title, b.name as budget_name
from public.revenues r
join public.finance_categories c on c.id = r.category_id
left join public.initiatives i on i.id = r.initiative_id
left join public.budgets b on b.id = r.budget_id;

create view public.v_expenses with (security_invoker = true) as
select
  e.*,
  c.name as category_name,
  i.title as initiative_title,
  b.name as budget_name,
  ap.full_name as approver_name
from public.expenses e
join public.finance_categories c on c.id = e.category_id
left join public.initiatives i on i.id = e.initiative_id
left join public.budgets b on b.id = e.budget_id
left join public.profiles ap on ap.id = e.approved_by;

create view public.v_budget_lines with (security_invoker = true) as
select
  l.*,
  c.name as category_name,
  c.kind as category_kind,
  coalesce(act.actual_amount, 0)::numeric(14, 2) as actual_amount,
  coalesce(act.pending_amount, 0)::numeric(14, 2) as pending_amount,
  (l.planned_amount - coalesce(act.actual_amount, 0))::numeric(14, 2) as variance,
  case when l.planned_amount > 0
    then round(coalesce(act.actual_amount, 0) / l.planned_amount * 100, 1)
  end as usage_pct
from public.budget_lines l
join public.finance_categories c on c.id = l.category_id
left join lateral (
  select
    case c.kind
      when 'revenue' then (select sum(r.amount) from public.revenues r
                            where r.budget_id = l.budget_id and r.category_id = l.category_id)
      else (select sum(e.amount) from public.expenses e
             where e.budget_id = l.budget_id and e.category_id = l.category_id and e.approval_status = 'approved')
    end as actual_amount,
    case c.kind
      when 'expense' then (select sum(e.amount) from public.expenses e
                            where e.budget_id = l.budget_id and e.category_id = l.category_id and e.approval_status = 'pending')
    end as pending_amount
) act on true;

create view public.v_budgets with (security_invoker = true) as
select
  b.*,
  coalesce((select sum(l.planned_amount) from public.budget_lines l
             join public.finance_categories c on c.id = l.category_id
            where l.budget_id = b.id and c.kind = 'revenue'), 0)::numeric(14, 2) as planned_revenue,
  coalesce((select sum(l.planned_amount) from public.budget_lines l
             join public.finance_categories c on c.id = l.category_id
            where l.budget_id = b.id and c.kind = 'expense'), 0)::numeric(14, 2) as planned_expense,
  coalesce((select sum(r.amount) from public.revenues r where r.budget_id = b.id), 0)::numeric(14, 2) as actual_revenue,
  coalesce((select sum(e.amount) from public.expenses e
            where e.budget_id = b.id and e.approval_status = 'approved'), 0)::numeric(14, 2) as actual_expense
from public.budgets b;

-- -----------------------------------------------------------------------------
-- الحوكمة
-- -----------------------------------------------------------------------------
create view public.v_meetings with (security_invoker = true) as
select
  m.*,
  (select count(*) from public.meeting_decisions d where d.meeting_id = m.id)::integer as decisions_count,
  (select count(*) from public.meeting_decisions d
    where d.meeting_id = m.id and d.status in ('pending', 'in_progress'))::integer as open_decisions
from public.meetings m;

create view public.v_meeting_decisions with (security_invoker = true) as
select
  d.*,
  m.title as meeting_title,
  m.meeting_date,
  m.meeting_type,
  (d.status in ('pending', 'in_progress') and d.due_date is not null and d.due_date < current_date) as is_overdue
from public.meeting_decisions d
join public.meetings m on m.id = d.meeting_id;

create view public.v_policies with (security_invoker = true) as
select
  p.*,
  m.title as approved_meeting_title,
  (p.review_due is not null and p.review_due < current_date and p.status <> 'archived') as review_overdue
from public.policies p
left join public.meetings m on m.id = p.approved_meeting_id;

create view public.v_governance_indicators with (security_invoker = true) as
select
  g.*,
  o.full_name as owner_name,
  (select count(*) from public.attachments x
    where x.entity_type = 'governance_indicators' and x.entity_id = g.id)::integer as evidence_count
from public.governance_indicators g
left join public.profiles o on o.id = g.owner_id;

create view public.v_compliance_deadlines with (security_invoker = true) as
select
  d.*,
  r.full_name as responsible_name,
  case when d.status = 'pending' and d.due_date < current_date then 'late' else d.status end as effective_status,
  (d.due_date - current_date) as days_left
from public.compliance_deadlines d
left join public.profiles r on r.id = d.responsible_id;

-- -----------------------------------------------------------------------------
-- المستخدمون
-- -----------------------------------------------------------------------------
create view public.v_users with (security_invoker = true) as
select
  p.*,
  coalesce(
    (select array_agg(ur.role::text order by ur.role) from public.user_roles ur where ur.user_id = p.id),
    '{}'::text[]
  ) as roles
from public.profiles p;
