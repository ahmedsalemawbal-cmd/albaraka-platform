/**
 * محرك الموارد: كل وحدة في النظام تُعرَّف كإعدادات (أعمدة، حقول، فلاتر، قوائم مرتبطة)،
 * والمحرك يبني منها صفحة القائمة والنموذج وصفحة التفاصيل والتصدير تلقائيًا بنفس الجودة.
 */
import type { AppModule, Filter, OptionMap, PublicArea, RelationName, SortSpec, TableName, Values } from '@albaraka/shared';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Action } from '@/auth/AuthContext';

export type Row = Record<string, unknown>;

export type ColumnType =
  | 'text'
  | 'badge'
  | 'date'
  | 'datetime'
  | 'money'
  | 'number'
  | 'integer'
  | 'boolean'
  | 'tags'
  | 'phone'
  | 'mono';

export interface ColumnDef {
  key: string;
  label: string;
  type?: ColumnType;
  options?: OptionMap;
  render?: (row: Row) => ReactNode;
  /** قيمة التصدير إذا اختلفت عن العرض */
  exportValue?: (row: Row) => unknown;
  sortable?: boolean;
  className?: string;
  /** يُخفى في الشاشات الصغيرة */
  secondary?: boolean;
  /** لا يُصدَّر */
  noExport?: boolean;
}

export type FieldType =
  | 'text'
  | 'textarea'
  | 'markdown'
  | 'number'
  | 'money'
  | 'date'
  | 'datetime'
  | 'select'
  | 'radio'
  | 'relation'
  | 'tags'
  | 'boolean'
  | 'phone'
  | 'mobile'
  | 'email'
  | 'url'
  | 'national_id'
  | 'image'
  | 'file';

export interface RelationSpec {
  resource: RelationName;
  labelField: string;
  valueField?: string;
  secondaryField?: string;
  searchFields?: string[];
  filters?: Filter[];
  sort?: SortSpec;
}

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: OptionMap;
  relation?: RelationSpec;
  placeholder?: string;
  hint?: string;
  min?: number;
  max?: number;
  maxLength?: number;
  step?: number;
  /** عرض الحقل في الشبكة: 1 = نصف السطر، 2 = سطر كامل */
  span?: 1 | 2;
  /** عنوان قسم يظهر قبل الحقل */
  section?: string;
  showIf?: (values: Values) => boolean;
  /** منطقة الرفع في الحاوية العامة (للصور والملفات المنشورة) */
  area?: PublicArea;
  accept?: string;
  readOnlyOnEdit?: boolean;
  defaultValue?: unknown;
}

export interface FilterDef {
  key: string;
  label: string;
  type: 'select' | 'relation' | 'date-range' | 'boolean';
  options?: OptionMap;
  relation?: RelationSpec;
  /** العمود طابع زمني (timestamptz) وليس تاريخًا مجردًا */
  timestamp?: boolean;
}

export interface DetailItem {
  key: string;
  label: string;
  type?: ColumnType | 'markdown' | 'longtext' | 'image' | 'url' | 'email';
  options?: OptionMap;
  render?: (row: Row) => ReactNode;
  span?: 1 | 2 | 3;
}

export interface DetailSection {
  title: string;
  items: DetailItem[];
}

export interface RelatedDef {
  key: string;
  title: string;
  resource: RelationName;
  table: TableName;
  module?: AppModule;
  foreignKey: string;
  columns: ColumnDef[];
  fields?: FieldDef[];
  defaultSort?: SortSpec[];
  /** يفتح صفحة سجل آخر عند النقر بدل التعديل في المكان */
  linkTo?: (row: Row) => string;
  singular?: string;
  defaults?: (parent: Row) => Values;
}

export interface RowAction {
  key: string;
  label: string;
  icon?: LucideIcon;
  tone?: 'default' | 'danger' | 'primary';
  visible?: (row: Row, ctx: ActionContext) => boolean;
  /** تنفيذ مباشر (تحديث حالة مثلًا) */
  run?: (row: Row, ctx: ActionContext) => Promise<void> | void;
  confirm?: string;
}

export interface ActionContext {
  userId: string | null;
  can: (module: AppModule, action?: Action) => boolean;
  hasRole: (...roles: import('@albaraka/shared').AppRole[]) => boolean;
  navigate: (to: string) => void;
  update: (table: TableName, id: string, values: Values) => Promise<void>;
  insert: (table: TableName, values: Values) => Promise<Row>;
  openCreate: (resourceKey: string, defaults: Values) => void;
}

export interface ListTab {
  key: string;
  label: string;
  filters: Filter[];
}

export interface ResourceConfig {
  key: string;
  table: TableName;
  view?: RelationName;
  module: AppModule;
  title: string;
  singular: string;
  description?: string;
  icon: LucideIcon;
  titleField: string;
  subtitleField?: string;
  searchColumns?: string[];
  searchPlaceholder?: string;
  defaultSort?: SortSpec[];
  columns: ColumnDef[];
  filters?: FilterDef[];
  tabs?: ListTab[];
  fields: FieldDef[];
  detail?: {
    sections?: DetailSection[];
    related?: RelatedDef[];
    attachments?: boolean;
    attachmentsLabel?: string;
    attachmentsHint?: string;
    history?: boolean;
  };
  defaults?: () => Values;
  /** تعديل القيم قبل الحفظ */
  beforeSave?: (values: Values, mode: 'create' | 'edit') => Values;
  rowActions?: RowAction[];
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  formSize?: 'md' | 'lg' | 'xl';
  /** فلاتر ثابتة دائمًا (مثل نوع التصنيف) */
  baseFilters?: Filter[];
  /** متاح لكل الفريق (والصلاحية الفعلية تحددها RLS)، مثل المهام */
  openToStaff?: boolean;
}
