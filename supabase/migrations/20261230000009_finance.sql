-- =============================================================================
-- 0009 · النظام المالي: التصنيفات، الإيرادات، المصروفات، الميزانيات
-- =============================================================================
-- النطاق: تسجيل الإيرادات والمصروفات وتصنيفها وإرفاق مستنداتها، والميزانيات والتقارير.
-- خارج النطاق حاليًا: القيود المحاسبية المزدوجة، دليل الحسابات، الرواتب.

create table public.finance_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  kind text not null check (kind in ('revenue', 'expense')),
  code text check (code is null or char_length(code) <= 20),
  parent_id uuid references public.finance_categories (id) on delete set null,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null,
  unique (kind, name)
);
comment on table public.finance_categories is 'تصنيفات الإيرادات والمصروفات.';
select private.setup_table('public.finance_categories', 'finance');

create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 200),
  fiscal_year integer not null check (fiscal_year between 2000 and 2100),
  start_date date not null,
  end_date date not null,
  status text not null default 'draft' check (status in ('draft', 'approved', 'closed')),
  notes text,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null,
  constraint budgets_dates_check check (end_date >= start_date)
);
comment on table public.budgets is 'الميزانيات التقديرية (سنوية أو لمبادرة).';
select private.setup_table('public.budgets', 'finance');

create table public.budget_lines (
  id uuid primary key default gen_random_uuid(),
  budget_id uuid not null references public.budgets (id) on delete cascade,
  category_id uuid not null references public.finance_categories (id) on delete restrict,
  planned_amount numeric(14, 2) not null default 0 check (planned_amount >= 0),
  notes text,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null,
  unique (budget_id, category_id)
);
select private.setup_table('public.budget_lines', 'finance');

create table public.revenues (
  id uuid primary key default gen_random_uuid(),
  voucher_no text unique,
  revenue_date date not null default current_date,
  category_id uuid not null references public.finance_categories (id) on delete restrict,
  amount numeric(14, 2) not null check (amount > 0),
  donor_name text check (donor_name is null or char_length(donor_name) <= 200),
  donor_type text not null default 'individual'
    check (donor_type in ('individual', 'company', 'government', 'charity', 'platform', 'anonymous')),
  payment_method text not null default 'bank_transfer'
    check (payment_method in ('cash', 'bank_transfer', 'card', 'cheque', 'online_platform', 'in_kind')),
  reference_no text check (reference_no is null or char_length(reference_no) <= 80),
  restriction text not null default 'unrestricted' check (restriction in ('unrestricted', 'restricted')),
  initiative_id uuid references public.initiatives (id) on delete set null,
  budget_id uuid references public.budgets (id) on delete set null,
  description text check (description is null or char_length(description) <= 1000),
  receipt_issued boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
create index revenues_date_idx on public.revenues (revenue_date desc);
create index revenues_category_idx on public.revenues (category_id);
create index revenues_budget_idx on public.revenues (budget_id);
comment on table public.revenues is 'الإيرادات والتبرعات.';

create trigger assign_voucher_no before insert on public.revenues
  for each row execute function private.assign_doc_no('voucher_no', 'REV', 'true');
select private.setup_table('public.revenues', 'finance');

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  voucher_no text unique,
  expense_date date not null default current_date,
  category_id uuid not null references public.finance_categories (id) on delete restrict,
  amount numeric(14, 2) not null check (amount > 0),
  payee text check (payee is null or char_length(payee) <= 200),
  payment_method text not null default 'bank_transfer'
    check (payment_method in ('cash', 'bank_transfer', 'card', 'cheque', 'online_platform', 'in_kind')),
  reference_no text check (reference_no is null or char_length(reference_no) <= 80),
  initiative_id uuid references public.initiatives (id) on delete set null,
  budget_id uuid references public.budgets (id) on delete set null,
  description text check (description is null or char_length(description) <= 1000),
  approval_status text not null default 'pending' check (approval_status in ('pending', 'approved', 'rejected')),
  approved_by uuid references public.profiles (id) on delete set null,
  approved_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
create index expenses_date_idx on public.expenses (expense_date desc);
create index expenses_category_idx on public.expenses (category_id);
create index expenses_budget_idx on public.expenses (budget_id);
comment on table public.expenses is 'المصروفات. الاعتماد للمدير التنفيذي أو مدير النظام (فصل المهام).';

-- فصل المهام: اعتماد المصروف أو رفضه للمدير التنفيذي/مدير النظام فقط، وتعديل المصروف المعتمد يعيده للمراجعة
create or replace function private.expense_approval()
returns trigger
language plpgsql
as $$
declare
  v_can_approve boolean := auth.uid() is null or public.has_role('admin') or public.has_role('manager');
begin
  if tg_op = 'INSERT' then
    if new.approval_status <> 'pending' and not v_can_approve then
      new.approval_status := 'pending';
    end if;
  elsif new.approval_status is distinct from old.approval_status then
    if new.approval_status <> 'pending' and not v_can_approve then
      raise exception 'اعتماد المصروفات للمدير التنفيذي أو مدير النظام' using errcode = '42501';
    end if;
  elsif old.approval_status = 'approved'
        and (new.amount, new.category_id, new.expense_date, new.payee)
            is distinct from (old.amount, old.category_id, old.expense_date, old.payee)
        and not v_can_approve then
    new.approval_status := 'pending';
  end if;

  if new.approval_status = 'pending' then
    new.approved_by := null;
    new.approved_at := null;
  elsif tg_op = 'INSERT' or new.approval_status is distinct from old.approval_status then
    new.approved_by := auth.uid();
    new.approved_at := now();
  end if;
  return new;
end;
$$;

create trigger assign_voucher_no before insert on public.expenses
  for each row execute function private.assign_doc_no('voucher_no', 'EXP', 'true');
create trigger expense_approval before insert or update on public.expenses
  for each row execute function private.expense_approval();
select private.setup_table('public.expenses', 'finance');
