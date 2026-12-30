/** دوال مختصرة لتعريف الأعمدة والحقول والعلاقات بشكل مقروء */
import type { OptionMap } from '@albaraka/shared';
import type { ColumnDef, FieldDef, FilterDef, RelationSpec } from './types';

type ColExtra = Partial<Omit<ColumnDef, 'key' | 'label'>>;
type FieldExtra = Partial<Omit<FieldDef, 'name' | 'label' | 'type'>>;

export const col = {
  text: (key: string, label: string, extra: ColExtra = {}): ColumnDef => ({ key, label, ...extra }),
  badge: (key: string, label: string, options: OptionMap, extra: ColExtra = {}): ColumnDef => ({ key, label, type: 'badge', options, ...extra }),
  option: (key: string, label: string, options: OptionMap, extra: ColExtra = {}): ColumnDef => ({ key, label, options, ...extra }),
  date: (key: string, label: string, extra: ColExtra = {}): ColumnDef => ({ key, label, type: 'date', ...extra }),
  datetime: (key: string, label: string, extra: ColExtra = {}): ColumnDef => ({ key, label, type: 'datetime', ...extra }),
  money: (key: string, label: string, extra: ColExtra = {}): ColumnDef => ({ key, label, type: 'money', ...extra }),
  int: (key: string, label: string, extra: ColExtra = {}): ColumnDef => ({ key, label, type: 'integer', ...extra }),
  num: (key: string, label: string, extra: ColExtra = {}): ColumnDef => ({ key, label, type: 'number', ...extra }),
  bool: (key: string, label: string, extra: ColExtra = {}): ColumnDef => ({ key, label, type: 'boolean', ...extra }),
  mono: (key: string, label: string, extra: ColExtra = {}): ColumnDef => ({ key, label, type: 'mono', ...extra }),
  phone: (key: string, label: string, extra: ColExtra = {}): ColumnDef => ({ key, label, type: 'phone', ...extra }),
  tags: (key: string, label: string, extra: ColExtra = {}): ColumnDef => ({ key, label, type: 'tags', ...extra }),
};

export const field = {
  text: (name: string, label: string, extra: FieldExtra = {}): FieldDef => ({ name, label, type: 'text', ...extra }),
  textarea: (name: string, label: string, extra: FieldExtra = {}): FieldDef => ({ name, label, type: 'textarea', ...extra }),
  markdown: (name: string, label: string, extra: FieldExtra = {}): FieldDef => ({ name, label, type: 'markdown', ...extra }),
  number: (name: string, label: string, extra: FieldExtra = {}): FieldDef => ({ name, label, type: 'number', ...extra }),
  money: (name: string, label: string, extra: FieldExtra = {}): FieldDef => ({ name, label, type: 'money', min: 0, ...extra }),
  date: (name: string, label: string, extra: FieldExtra = {}): FieldDef => ({ name, label, type: 'date', ...extra }),
  datetime: (name: string, label: string, extra: FieldExtra = {}): FieldDef => ({ name, label, type: 'datetime', ...extra }),
  select: (name: string, label: string, options: OptionMap, extra: FieldExtra = {}): FieldDef => ({ name, label, type: 'select', options, ...extra }),
  radio: (name: string, label: string, options: OptionMap, extra: FieldExtra = {}): FieldDef => ({ name, label, type: 'radio', options, ...extra }),
  relation: (name: string, label: string, relation: RelationSpec, extra: FieldExtra = {}): FieldDef => ({ name, label, type: 'relation', relation, ...extra }),
  tags: (name: string, label: string, extra: FieldExtra = {}): FieldDef => ({ name, label, type: 'tags', ...extra }),
  bool: (name: string, label: string, extra: FieldExtra = {}): FieldDef => ({ name, label, type: 'boolean', ...extra }),
  mobile: (name: string, label: string, extra: FieldExtra = {}): FieldDef => ({ name, label, type: 'mobile', ...extra }),
  phone: (name: string, label: string, extra: FieldExtra = {}): FieldDef => ({ name, label, type: 'phone', maxLength: 20, ...extra }),
  email: (name: string, label: string, extra: FieldExtra = {}): FieldDef => ({ name, label, type: 'email', maxLength: 200, ...extra }),
  url: (name: string, label: string, extra: FieldExtra = {}): FieldDef => ({ name, label, type: 'url', ...extra }),
  nationalId: (name: string, label = 'رقم الهوية / الإقامة', extra: FieldExtra = {}): FieldDef => ({ name, label, type: 'national_id', ...extra }),
  image: (name: string, label: string, extra: FieldExtra = {}): FieldDef => ({ name, label, type: 'image', ...extra }),
  file: (name: string, label: string, extra: FieldExtra = {}): FieldDef => ({ name, label, type: 'file', ...extra }),
};

export const filter = {
  select: (key: string, label: string, options: OptionMap): FilterDef => ({ key, label, type: 'select', options }),
  bool: (key: string, label: string): FilterDef => ({ key, label, type: 'boolean' }),
  dates: (key: string, label: string, timestamp = false): FilterDef => ({ key, label, type: 'date-range', timestamp }),
  relation: (key: string, label: string, relation: RelationSpec): FilterDef => ({ key, label, type: 'relation', relation }),
};

/** علاقات مشتركة بين الوحدات */
export const rel = {
  initiative: { resource: 'initiatives', labelField: 'title', sort: { column: 'title', ascending: true } } satisfies RelationSpec,
  partner: { resource: 'partners', labelField: 'name', secondaryField: 'sector' } satisfies RelationSpec,
  profile: {
    resource: 'profiles',
    labelField: 'full_name',
    secondaryField: 'job_title',
    filters: [{ column: 'is_active', op: 'eq', value: true }],
  } satisfies RelationSpec,
  volunteer: {
    resource: 'volunteers',
    labelField: 'full_name',
    secondaryField: 'file_no',
    searchFields: ['full_name', 'phone', 'file_no'],
  } satisfies RelationSpec,
  beneficiary: {
    resource: 'beneficiaries',
    labelField: 'full_name',
    secondaryField: 'file_no',
    searchFields: ['full_name', 'file_no', 'phone', 'national_id'],
  } satisfies RelationSpec,
  foodSource: { resource: 'food_sources', labelField: 'name', secondaryField: 'district' } satisfies RelationSpec,
  receipt: {
    resource: 'v_food_receipts',
    labelField: 'receipt_no',
    secondaryField: 'source_display',
    searchFields: ['receipt_no', 'source_display'],
    sort: { column: 'received_at', ascending: false },
  } satisfies RelationSpec,
  distribution: {
    resource: 'food_distributions',
    labelField: 'distribution_no',
    secondaryField: 'location',
    sort: { column: 'distributed_at', ascending: false },
  } satisfies RelationSpec,
  revenueCategory: {
    resource: 'finance_categories',
    labelField: 'name',
    filters: [
      { column: 'kind', op: 'eq', value: 'revenue' },
      { column: 'is_active', op: 'eq', value: true },
    ],
    sort: { column: 'sort_order', ascending: true },
  } satisfies RelationSpec,
  expenseCategory: {
    resource: 'finance_categories',
    labelField: 'name',
    filters: [
      { column: 'kind', op: 'eq', value: 'expense' },
      { column: 'is_active', op: 'eq', value: true },
    ],
    sort: { column: 'sort_order', ascending: true },
  } satisfies RelationSpec,
  financeCategory: { resource: 'finance_categories', labelField: 'name', secondaryField: 'kind', sort: { column: 'sort_order', ascending: true } } satisfies RelationSpec,
  budget: { resource: 'budgets', labelField: 'name', sort: { column: 'fiscal_year', ascending: false } } satisfies RelationSpec,
  meeting: { resource: 'meetings', labelField: 'title', secondaryField: 'meeting_no', sort: { column: 'meeting_date', ascending: false } } satisfies RelationSpec,
  album: { resource: 'media_albums', labelField: 'title' } satisfies RelationSpec,
  mediaCategory: { resource: 'media_categories', labelField: 'name', sort: { column: 'sort_order', ascending: true } } satisfies RelationSpec,
};

/** تاريخ اليوم YYYY-MM-DD */
export function today(): string {
  return new Date(Date.now() + 3 * 3600_000).toISOString().slice(0, 10);
}

export function nowLocalIso(): string {
  return new Date().toISOString();
}
