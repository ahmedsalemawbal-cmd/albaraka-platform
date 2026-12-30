/** المالية: الإيرادات، المصروفات، الميزانيات، التصنيفات */
import {
  APPROVAL_STATUS,
  BUDGET_STATUS,
  CATEGORY_KIND,
  DONOR_TYPE,
  formatMoney,
  formatPercent,
  PAYMENT_METHOD,
  RESTRICTION,
} from '@albaraka/shared';
import { ProgressBar } from '@albaraka/ui';
import { CircleCheck, CircleX, PiggyBank, RotateCcw, Tags, TrendingDown, TrendingUp } from 'lucide-react';
import { col, field, filter, rel, today } from '@/resources/helpers';
import type { ResourceConfig, Row } from '@/resources/types';

function usage(row: Row) {
  const pct = row.usage_pct == null ? null : Number(row.usage_pct);
  if (pct == null) return <span className="text-stone-400">—</span>;
  const tone = row.category_kind === 'expense' ? (pct > 100 ? 'danger' : pct > 85 ? 'warning' : 'success') : pct >= 100 ? 'success' : 'info';
  return (
    <div className="flex min-w-28 items-center gap-2">
      <ProgressBar value={pct} tone={tone} className="flex-1" />
      <span className="w-12 text-xs tabular-nums text-stone-600">{formatPercent(pct)}</span>
    </div>
  );
}

function budgetBlock(planned: unknown, actual: unknown, kind: 'revenue' | 'expense') {
  const p = Number(planned ?? 0);
  const a = Number(actual ?? 0);
  const pct = p > 0 ? (a / p) * 100 : 0;
  return (
    <div className="space-y-1.5">
      <p className="text-lg font-bold tabular-nums text-stone-900">{formatMoney(a)}</p>
      <ProgressBar value={pct} tone={kind === 'expense' ? (pct > 100 ? 'danger' : 'warning') : 'success'} />
      <p className="text-xs text-stone-500">
        من {formatMoney(p)} مخطط ({formatPercent(pct)})
      </p>
    </div>
  );
}

const canApprove = (ctx: { hasRole: (...r: import('@albaraka/shared').AppRole[]) => boolean }) => ctx.hasRole('admin', 'manager');

export const revenues: ResourceConfig = {
  key: 'revenues',
  table: 'revenues',
  view: 'v_revenues',
  module: 'finance',
  title: 'الإيرادات والتبرعات',
  singular: 'إيراد',
  description: 'تسجيل التبرعات والمنح والإيرادات وتصنيفها وإرفاق مستنداتها.',
  icon: TrendingUp,
  titleField: 'voucher_no',
  subtitleField: 'donor_name',
  searchColumns: ['voucher_no', 'donor_name', 'reference_no', 'description'],
  defaultSort: [{ column: 'revenue_date', ascending: false }],
  filters: [
    filter.dates('revenue_date', 'التاريخ'),
    filter.relation('category_id', 'التصنيف', rel.revenueCategory),
    filter.select('donor_type', 'نوع المتبرع', DONOR_TYPE),
    filter.select('payment_method', 'طريقة الدفع', PAYMENT_METHOD),
    filter.select('restriction', 'التقييد', RESTRICTION),
  ],
  columns: [
    col.mono('voucher_no', 'رقم السند'),
    col.date('revenue_date', 'التاريخ'),
    col.text('donor_name', 'المتبرع / المصدر'),
    col.text('category_name', 'التصنيف'),
    col.money('amount', 'المبلغ'),
    col.option('payment_method', 'طريقة الدفع', PAYMENT_METHOD, { secondary: true }),
    col.badge('restriction', 'التقييد', RESTRICTION, { secondary: true }),
    col.text('initiative_title', 'المبادرة', { secondary: true }),
    col.bool('receipt_issued', 'سند قبض', { secondary: true }),
  ],
  fields: [
    field.date('revenue_date', 'التاريخ', { required: true }),
    field.money('amount', 'المبلغ', { required: true, min: 0.01 }),
    field.relation('category_id', 'التصنيف', rel.revenueCategory, { required: true }),
    field.select('payment_method', 'طريقة الاستلام', PAYMENT_METHOD, { required: true }),
    field.text('donor_name', 'اسم المتبرع / المصدر', { maxLength: 200 }),
    field.select('donor_type', 'نوع المتبرع', DONOR_TYPE, { required: true }),
    field.text('reference_no', 'رقم العملية / المرجع', { maxLength: 80 }),
    field.radio('restriction', 'التقييد', RESTRICTION, { required: true, hint: 'المقيد: مخصص لغرض محدد من المتبرع' }),
    field.relation('initiative_id', 'المبادرة', rel.initiative, { section: 'التخصيص' }),
    field.relation('budget_id', 'الميزانية', rel.budget),
    field.textarea('description', 'البيان', { maxLength: 1000 }),
    field.bool('receipt_issued', 'صدر سند قبض للمتبرع'),
    field.textarea('notes', 'ملاحظات'),
  ],
  defaults: () => ({ revenue_date: today(), donor_type: 'individual', payment_method: 'bank_transfer', restriction: 'unrestricted' }),
  detail: { attachmentsLabel: 'المستندات', attachmentsHint: 'إشعار التحويل، سند القبض، خطاب المنحة.' },
};

export const expenses: ResourceConfig = {
  key: 'expenses',
  table: 'expenses',
  view: 'v_expenses',
  module: 'finance',
  title: 'المصروفات',
  singular: 'مصروف',
  description: 'تسجيل المصروفات وفواتيرها. الاعتماد للمدير التنفيذي (فصل المهام).',
  icon: TrendingDown,
  titleField: 'voucher_no',
  subtitleField: 'payee',
  searchColumns: ['voucher_no', 'payee', 'reference_no', 'description'],
  defaultSort: [{ column: 'expense_date', ascending: false }],
  tabs: [
    { key: 'all', label: 'الكل', filters: [] },
    { key: 'pending', label: 'بانتظار الاعتماد', filters: [{ column: 'approval_status', op: 'eq', value: 'pending' }] },
    { key: 'approved', label: 'المعتمدة', filters: [{ column: 'approval_status', op: 'eq', value: 'approved' }] },
    { key: 'rejected', label: 'المرفوضة', filters: [{ column: 'approval_status', op: 'eq', value: 'rejected' }] },
  ],
  filters: [
    filter.dates('expense_date', 'التاريخ'),
    filter.relation('category_id', 'التصنيف', rel.expenseCategory),
    filter.select('payment_method', 'طريقة الدفع', PAYMENT_METHOD),
    filter.relation('initiative_id', 'المبادرة', rel.initiative),
  ],
  columns: [
    col.mono('voucher_no', 'رقم السند'),
    col.date('expense_date', 'التاريخ'),
    col.text('payee', 'المستفيد من الصرف'),
    col.text('category_name', 'التصنيف'),
    col.money('amount', 'المبلغ'),
    col.badge('approval_status', 'الاعتماد', APPROVAL_STATUS),
    col.text('approver_name', 'المعتمِد', { secondary: true }),
    col.text('initiative_title', 'المبادرة', { secondary: true }),
  ],
  fields: [
    field.date('expense_date', 'التاريخ', { required: true }),
    field.money('amount', 'المبلغ', { required: true, min: 0.01 }),
    field.relation('category_id', 'التصنيف', rel.expenseCategory, { required: true }),
    field.select('payment_method', 'طريقة الدفع', PAYMENT_METHOD, { required: true }),
    field.text('payee', 'المستفيد من الصرف (المورد)', { maxLength: 200 }),
    field.text('reference_no', 'رقم الفاتورة', { maxLength: 80 }),
    field.relation('initiative_id', 'المبادرة', rel.initiative, { section: 'التخصيص' }),
    field.relation('budget_id', 'الميزانية', rel.budget),
    field.textarea('description', 'البيان', { maxLength: 1000 }),
    field.textarea('notes', 'ملاحظات'),
  ],
  defaults: () => ({ expense_date: today(), payment_method: 'bank_transfer' }),
  rowActions: [
    {
      key: 'approve',
      label: 'اعتماد',
      icon: CircleCheck,
      tone: 'primary',
      visible: (r, ctx) => r.approval_status === 'pending' && canApprove(ctx),
      run: (r, ctx) => ctx.update('expenses', String(r.id), { approval_status: 'approved' }),
    },
    {
      key: 'reject',
      label: 'رفض',
      icon: CircleX,
      tone: 'danger',
      confirm: 'لن يُحتسب المصروف المرفوض في التقارير والميزانية.',
      visible: (r, ctx) => r.approval_status === 'pending' && canApprove(ctx),
      run: (r, ctx) => ctx.update('expenses', String(r.id), { approval_status: 'rejected' }),
    },
    {
      key: 'reopen',
      label: 'إعادة للمراجعة',
      icon: RotateCcw,
      visible: (r, ctx) => r.approval_status !== 'pending' && canApprove(ctx),
      run: (r, ctx) => ctx.update('expenses', String(r.id), { approval_status: 'pending' }),
    },
  ],
  detail: {
    attachmentsLabel: 'الفواتير والمستندات',
    attachmentsHint: 'الفاتورة وإيصال الدفع وأي مستند مؤيد للصرف.',
    sections: [
      {
        title: 'المصروف',
        items: [
          { key: 'amount', label: 'المبلغ', type: 'money' },
          { key: 'expense_date', label: 'التاريخ', type: 'date' },
          { key: 'category_name', label: 'التصنيف' },
          { key: 'payee', label: 'المستفيد من الصرف' },
          { key: 'payment_method', label: 'طريقة الدفع', options: PAYMENT_METHOD },
          { key: 'reference_no', label: 'رقم الفاتورة', type: 'mono' },
          { key: 'initiative_title', label: 'المبادرة' },
          { key: 'budget_name', label: 'الميزانية' },
          { key: 'description', label: 'البيان', type: 'longtext' },
        ],
      },
      {
        title: 'الاعتماد',
        items: [
          { key: 'approval_status', label: 'الحالة', type: 'badge', options: APPROVAL_STATUS },
          { key: 'approver_name', label: 'المعتمِد' },
          { key: 'approved_at', label: 'وقت الاعتماد', type: 'datetime' },
          { key: 'notes', label: 'ملاحظات', type: 'longtext' },
        ],
      },
    ],
  },
};

export const budgets: ResourceConfig = {
  key: 'budgets',
  table: 'budgets',
  view: 'v_budgets',
  module: 'finance',
  title: 'الميزانيات',
  singular: 'ميزانية',
  description: 'الميزانيات التقديرية ومقارنة المخطط بالفعلي لكل بند.',
  icon: PiggyBank,
  titleField: 'name',
  subtitleField: 'fiscal_year',
  searchColumns: ['name'],
  defaultSort: [{ column: 'fiscal_year', ascending: false }],
  columns: [
    col.text('name', 'الميزانية'),
    col.text('fiscal_year', 'السنة'),
    col.badge('status', 'الحالة', BUDGET_STATUS),
    col.money('planned_revenue', 'الإيرادات المخططة', { secondary: true }),
    col.money('actual_revenue', 'الإيرادات الفعلية'),
    col.money('planned_expense', 'المصروفات المخططة', { secondary: true }),
    col.money('actual_expense', 'المصروفات الفعلية'),
  ],
  fields: [
    field.text('name', 'اسم الميزانية', { required: true, maxLength: 200, span: 2 }),
    field.number('fiscal_year', 'السنة المالية', { required: true, min: 2000, max: 2100 }),
    field.select('status', 'الحالة', BUDGET_STATUS, { required: true }),
    field.date('start_date', 'من', { required: true }),
    field.date('end_date', 'إلى', { required: true }),
    field.textarea('notes', 'ملاحظات'),
  ],
  defaults: () => {
    const y = new Date().getFullYear();
    return { fiscal_year: y, start_date: `${y}-01-01`, end_date: `${y}-12-31`, status: 'draft' };
  },
  detail: {
    attachmentsLabel: 'محضر الاعتماد',
    sections: [
      {
        title: 'المخطط مقابل الفعلي',
        items: [
          { key: 'actual_revenue', label: 'الإيرادات', span: 1, render: (r) => budgetBlock(r.planned_revenue, r.actual_revenue, 'revenue') },
          { key: 'actual_expense', label: 'المصروفات المعتمدة', span: 1, render: (r) => budgetBlock(r.planned_expense, r.actual_expense, 'expense') },
          {
            key: 'net',
            label: 'الصافي الفعلي',
            render: (r) => (
              <p className="text-lg font-bold tabular-nums text-brand-800">
                {formatMoney(Number(r.actual_revenue ?? 0) - Number(r.actual_expense ?? 0))}
              </p>
            ),
          },
        ],
      },
      {
        title: 'البيانات',
        items: [
          { key: 'fiscal_year', label: 'السنة المالية' },
          { key: 'start_date', label: 'من', type: 'date' },
          { key: 'end_date', label: 'إلى', type: 'date' },
          { key: 'status', label: 'الحالة', type: 'badge', options: BUDGET_STATUS },
          { key: 'notes', label: 'ملاحظات', type: 'longtext' },
        ],
      },
    ],
    related: [
      {
        key: 'lines',
        title: 'بنود الميزانية',
        resource: 'v_budget_lines',
        table: 'budget_lines',
        foreignKey: 'budget_id',
        singular: 'بند',
        defaultSort: [{ column: 'category_kind', ascending: false }],
        columns: [
          col.text('category_name', 'البند'),
          col.badge('category_kind', 'النوع', CATEGORY_KIND),
          col.money('planned_amount', 'المخطط'),
          col.money('actual_amount', 'الفعلي'),
          col.money('variance', 'الفرق'),
          { key: 'usage_pct', label: 'نسبة التحقق', render: usage },
        ],
        fields: [
          field.relation('category_id', 'البند (التصنيف)', rel.financeCategory, { required: true, span: 2 }),
          field.money('planned_amount', 'المبلغ المخطط', { required: true }),
          field.textarea('notes', 'ملاحظات'),
        ],
      },
    ],
  },
};

export const financeCategories: ResourceConfig = {
  key: 'finance-categories',
  table: 'finance_categories',
  view: 'v_finance_categories',
  module: 'finance',
  title: 'التصنيفات المالية',
  singular: 'تصنيف',
  description: 'تصنيفات الإيرادات والمصروفات المستخدمة في السندات والميزانيات والتقارير.',
  icon: Tags,
  titleField: 'name',
  subtitleField: 'code',
  searchColumns: ['name', 'code'],
  defaultSort: [{ column: 'sort_order', ascending: true }],
  tabs: [
    { key: 'all', label: 'الكل', filters: [] },
    { key: 'revenue', label: 'الإيرادات', filters: [{ column: 'kind', op: 'eq', value: 'revenue' }] },
    { key: 'expense', label: 'المصروفات', filters: [{ column: 'kind', op: 'eq', value: 'expense' }] },
  ],
  columns: [
    col.text('name', 'التصنيف'),
    col.badge('kind', 'النوع', CATEGORY_KIND),
    col.mono('code', 'الرمز'),
    col.text('parent_name', 'التصنيف الأب', { secondary: true }),
    col.bool('is_active', 'مفعل'),
    col.int('sort_order', 'الترتيب', { secondary: true }),
  ],
  fields: [
    field.text('name', 'اسم التصنيف', { required: true, maxLength: 120 }),
    field.radio('kind', 'النوع', CATEGORY_KIND, { required: true }),
    field.text('code', 'الرمز', { maxLength: 20 }),
    field.relation('parent_id', 'التصنيف الأب', rel.financeCategory),
    field.bool('is_active', 'مفعل'),
    field.number('sort_order', 'الترتيب', { min: 0 }),
  ],
  defaults: () => ({ kind: 'expense', is_active: true, sort_order: 50 }),
  detail: { attachments: false },
};
