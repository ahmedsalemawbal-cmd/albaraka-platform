/** الشؤون الإدارية: المهام، الخطابات، الأرشيف، رسائل التواصل */
import {
  ARCHIVE_CATEGORY,
  CONFIDENTIALITY,
  DIRECTION,
  formatDate,
  LETTER_STATUS,
  MESSAGE_STATUS,
  MODULES,
  PRIORITY,
  TASK_STATUS,
  type OptionMap,
} from '@albaraka/shared';
import { cn } from '@albaraka/ui';
import { Archive, CheckCheck, CircleCheck, ClipboardList, Mail, MessageSquare, PlayCircle, Reply } from 'lucide-react';
import { col, field, filter, rel, today } from '@/resources/helpers';
import type { ResourceConfig, Row } from '@/resources/types';

const MODULE_OPTIONS: OptionMap = Object.fromEntries(Object.entries(MODULES).map(([k, v]) => [k, { label: v.label }]));

export function dueCell(row: Row, overdueKey = 'is_overdue', dateKey = 'due_date') {
  const date = row[dateKey];
  if (!date) return <span className="text-stone-400">—</span>;
  return <span className={cn('whitespace-nowrap', row[overdueKey] ? 'font-medium text-red-600' : '')}>{formatDate(date as string)}</span>;
}

export const tasks: ResourceConfig = {
  key: 'tasks',
  table: 'tasks',
  view: 'v_tasks',
  module: 'admin_affairs',
  openToStaff: true,
  title: 'المهام والمتابعات',
  singular: 'مهمة',
  description: 'كلّف زملاءك بالمهام وتابع إنجازها. يرى كل موظف المهام المسندة إليه.',
  icon: ClipboardList,
  titleField: 'title',
  subtitleField: 'assignee_name',
  searchColumns: ['title', 'description', 'assignee_name'],
  defaultSort: [{ column: 'due_date', ascending: true }],
  tabs: [
    {
      key: 'mine',
      label: 'مهامي',
      filters: [
        { column: 'assignee_id', op: 'eq', value: '$me' },
        { column: 'status', op: 'in', value: ['todo', 'in_progress'] },
      ],
    },
    { key: 'open', label: 'كل المفتوحة', filters: [{ column: 'status', op: 'in', value: ['todo', 'in_progress'] }] },
    { key: 'overdue', label: 'المتأخرة', filters: [{ column: 'is_overdue', op: 'eq', value: true }] },
    { key: 'done', label: 'المنجزة', filters: [{ column: 'status', op: 'eq', value: 'done' }] },
    { key: 'all', label: 'الكل', filters: [] },
  ],
  filters: [filter.select('priority', 'الأولوية', PRIORITY), filter.relation('assignee_id', 'المكلَّف', rel.profile)],
  columns: [
    col.text('title', 'المهمة'),
    col.text('assignee_name', 'المكلَّف'),
    col.badge('priority', 'الأولوية', PRIORITY),
    col.badge('status', 'الحالة', TASK_STATUS),
    { key: 'due_date', label: 'الاستحقاق', render: (r) => dueCell(r), exportValue: (r) => r.due_date },
    col.text('creator_name', 'أنشأها', { secondary: true }),
  ],
  fields: [
    field.text('title', 'المهمة', { required: true, maxLength: 250, span: 2 }),
    field.textarea('description', 'التفاصيل'),
    field.relation('assignee_id', 'المكلَّف', rel.profile),
    field.date('due_date', 'تاريخ الاستحقاق'),
    field.select('priority', 'الأولوية', PRIORITY, { required: true }),
    field.select('status', 'الحالة', TASK_STATUS, { required: true }),
    field.select('related_module', 'مرتبطة بوحدة', MODULE_OPTIONS),
  ],
  defaults: () => ({ priority: 'normal', status: 'todo' }),
  rowActions: [
    {
      key: 'start',
      label: 'بدء التنفيذ',
      icon: PlayCircle,
      visible: (r) => r.status === 'todo',
      run: (r, ctx) => ctx.update('tasks', String(r.id), { status: 'in_progress' }),
    },
    {
      key: 'done',
      label: 'تم الإنجاز',
      icon: CheckCheck,
      tone: 'primary',
      visible: (r) => ['todo', 'in_progress'].includes(String(r.status)),
      run: (r, ctx) => ctx.update('tasks', String(r.id), { status: 'done' }),
    },
  ],
  detail: {
    sections: [
      {
        title: 'المهمة',
        items: [
          { key: 'assignee_name', label: 'المكلَّف' },
          { key: 'creator_name', label: 'أنشأها' },
          { key: 'priority', label: 'الأولوية', type: 'badge', options: PRIORITY },
          { key: 'due_date', label: 'الاستحقاق', render: (r) => dueCell(r) },
          { key: 'completed_at', label: 'أُنجزت في', type: 'datetime' },
          { key: 'related_module', label: 'الوحدة', options: MODULE_OPTIONS },
          { key: 'description', label: 'التفاصيل', type: 'longtext' },
        ],
      },
    ],
  },
};

export const letters: ResourceConfig = {
  key: 'letters',
  table: 'letters',
  view: 'v_letters',
  module: 'admin_affairs',
  title: 'الخطابات',
  singular: 'خطاب',
  description: 'قيد الخطابات الواردة والصادرة برقم تسلسلي ومتابعة الرد عليها.',
  icon: Mail,
  titleField: 'subject',
  subtitleField: 'letter_no',
  searchColumns: ['subject', 'letter_no', 'reference_no', 'sender', 'recipient'],
  defaultSort: [{ column: 'letter_date', ascending: false }],
  tabs: [
    { key: 'all', label: 'الكل', filters: [] },
    { key: 'incoming', label: 'الوارد', filters: [{ column: 'direction', op: 'eq', value: 'incoming' }] },
    { key: 'outgoing', label: 'الصادر', filters: [{ column: 'direction', op: 'eq', value: 'outgoing' }] },
    { key: 'open', label: 'قيد المعالجة', filters: [{ column: 'status', op: 'in', value: ['registered', 'in_progress'] }] },
  ],
  filters: [
    filter.select('priority', 'الأولوية', PRIORITY),
    filter.dates('letter_date', 'التاريخ'),
    filter.relation('partner_id', 'الشريك', rel.partner),
  ],
  columns: [
    col.mono('letter_no', 'رقم القيد'),
    col.date('letter_date', 'التاريخ'),
    col.text('subject', 'الموضوع'),
    col.badge('direction', 'النوع', DIRECTION),
    {
      key: 'party',
      label: 'الجهة',
      render: (r) => String((r.direction === 'incoming' ? r.sender : r.recipient) ?? '—'),
      exportValue: (r) => (r.direction === 'incoming' ? r.sender : r.recipient),
    },
    col.badge('status', 'الحالة', LETTER_STATUS),
    col.badge('priority', 'الأولوية', PRIORITY, { secondary: true }),
    col.text('assigned_name', 'المسؤول', { secondary: true }),
  ],
  fields: [
    field.radio('direction', 'نوع الخطاب', DIRECTION, { required: true }),
    field.date('letter_date', 'التاريخ', { required: true }),
    field.text('subject', 'الموضوع', { required: true, maxLength: 250, span: 2 }),
    field.text('sender', 'المرسل', { maxLength: 200 }),
    field.text('recipient', 'المرسل إليه', { maxLength: 200 }),
    field.text('reference_no', 'رقم الخطاب لدى الجهة', { maxLength: 80 }),
    field.relation('partner_id', 'الشريك المرتبط', rel.partner),
    field.textarea('summary', 'ملخص الخطاب'),
    field.select('priority', 'الأولوية', PRIORITY, { required: true }),
    field.select('status', 'الحالة', LETTER_STATUS, { required: true }),
    field.relation('assigned_to', 'المسؤول عن المتابعة', rel.profile),
    field.date('due_date', 'موعد الرد'),
    field.text('archive_ref', 'مرجع الحفظ (الملف الورقي)', { maxLength: 80 }),
  ],
  defaults: () => ({ direction: 'outgoing', letter_date: today(), priority: 'normal', status: 'registered', sender: 'جمعية البركة لحفظ النعمة' }),
  rowActions: [
    {
      key: 'replied',
      label: 'تم الرد',
      icon: Reply,
      visible: (r, ctx) => ['registered', 'in_progress'].includes(String(r.status)) && ctx.can('admin_affairs', 'update'),
      run: (r, ctx) => ctx.update('letters', String(r.id), { status: 'replied' }),
    },
    {
      key: 'close',
      label: 'إغلاق',
      icon: CircleCheck,
      visible: (r, ctx) => r.status !== 'closed' && ctx.can('admin_affairs', 'update'),
      run: (r, ctx) => ctx.update('letters', String(r.id), { status: 'closed' }),
    },
  ],
  detail: { attachmentsLabel: 'صورة الخطاب', attachmentsHint: 'صورة الخطاب الموقع ومرفقاته.' },
};

export const archive: ResourceConfig = {
  key: 'archive',
  table: 'archive_documents',
  view: 'v_archive_documents',
  module: 'admin_affairs',
  title: 'الأرشيف الإلكتروني',
  singular: 'مستند',
  description: 'حفظ المستندات الرسمية وتصنيفها والبحث فيها. المستندات السرية للمدير التنفيذي ومدير النظام فقط.',
  icon: Archive,
  titleField: 'title',
  subtitleField: 'reference_no',
  searchColumns: ['title', 'reference_no', 'description'],
  defaultSort: [{ column: 'doc_date', ascending: false }],
  filters: [filter.select('category', 'التصنيف', ARCHIVE_CATEGORY), filter.select('confidentiality', 'السرية', CONFIDENTIALITY)],
  columns: [
    col.text('title', 'المستند'),
    col.option('category', 'التصنيف', ARCHIVE_CATEGORY),
    col.mono('reference_no', 'المرجع', { secondary: true }),
    col.date('doc_date', 'التاريخ'),
    col.tags('tags', 'الوسوم', { secondary: true }),
    col.badge('confidentiality', 'السرية', CONFIDENTIALITY),
    col.int('attachments_count', 'الملفات'),
  ],
  fields: [
    field.text('title', 'عنوان المستند', { required: true, maxLength: 250, span: 2 }),
    field.select('category', 'التصنيف', ARCHIVE_CATEGORY, { required: true }),
    field.text('reference_no', 'الرقم المرجعي', { maxLength: 80 }),
    field.date('doc_date', 'تاريخ المستند'),
    field.date('retention_until', 'يُحتفظ به حتى'),
    field.radio('confidentiality', 'السرية', CONFIDENTIALITY, { required: true, hint: 'السري يظهر للمدير التنفيذي ومدير النظام فقط' }),
    field.tags('tags', 'وسوم للبحث'),
    field.textarea('description', 'الوصف'),
  ],
  defaults: () => ({ category: 'administrative', confidentiality: 'normal', doc_date: today() }),
  detail: { attachmentsLabel: 'الملفات', attachmentsHint: 'ارفع المستند بصيغة PDF أو صورة.' },
};

export const messages: ResourceConfig = {
  key: 'messages',
  table: 'contact_messages',
  view: 'v_contact_messages',
  module: 'admin_affairs',
  title: 'رسائل التواصل',
  singular: 'رسالة',
  description: 'الرسائل الواردة من نموذج "تواصل معنا" في الموقع.',
  icon: MessageSquare,
  titleField: 'name',
  subtitleField: 'subject',
  searchColumns: ['name', 'subject', 'phone', 'email', 'message'],
  defaultSort: [{ column: 'created_at', ascending: false }],
  tabs: [
    { key: 'new', label: 'الجديدة', filters: [{ column: 'status', op: 'eq', value: 'new' }] },
    { key: 'progress', label: 'قيد المتابعة', filters: [{ column: 'status', op: 'eq', value: 'in_progress' }] },
    { key: 'all', label: 'الكل', filters: [] },
  ],
  columns: [
    col.datetime('created_at', 'الوقت'),
    col.text('name', 'الاسم'),
    col.text('subject', 'الموضوع'),
    col.phone('phone', 'الجوال'),
    col.text('email', 'البريد', { secondary: true }),
    col.badge('status', 'الحالة', MESSAGE_STATUS),
    col.text('handled_by_name', 'المتابِع', { secondary: true }),
  ],
  fields: [
    field.text('name', 'الاسم', { required: true, maxLength: 120 }),
    field.phone('phone', 'الجوال'),
    field.email('email', 'البريد'),
    field.text('subject', 'الموضوع', { maxLength: 200 }),
    field.textarea('message', 'الرسالة', { required: true }),
    field.select('status', 'الحالة', MESSAGE_STATUS, { required: true }),
    field.textarea('internal_notes', 'ملاحظات المتابعة'),
  ],
  defaults: () => ({ status: 'new' }),
  rowActions: [
    {
      key: 'take',
      label: 'استلام المتابعة',
      icon: PlayCircle,
      visible: (r, ctx) => r.status === 'new' && ctx.can('admin_affairs', 'update'),
      run: (r, ctx) => ctx.update('contact_messages', String(r.id), { status: 'in_progress', handled_by: ctx.userId }),
    },
    {
      key: 'close',
      label: 'تمت المعالجة',
      icon: CircleCheck,
      tone: 'primary',
      visible: (r, ctx) => r.status !== 'closed' && ctx.can('admin_affairs', 'update'),
      run: (r, ctx) =>
        ctx.update('contact_messages', String(r.id), {
          status: 'closed',
          handled_by: r.handled_by ?? ctx.userId,
          handled_at: new Date().toISOString(),
        }),
    },
  ],
  detail: {
    attachments: false,
    sections: [
      {
        title: 'الرسالة',
        items: [
          { key: 'phone', label: 'الجوال', type: 'phone' },
          { key: 'email', label: 'البريد', type: 'email' },
          { key: 'created_at', label: 'وصلت في', type: 'datetime' },
          { key: 'message', label: 'نص الرسالة', type: 'longtext' },
          { key: 'handled_by_name', label: 'المتابِع' },
          { key: 'handled_at', label: 'أُغلقت في', type: 'datetime' },
          { key: 'internal_notes', label: 'ملاحظات المتابعة', type: 'longtext' },
        ],
      },
    ],
  },
};
