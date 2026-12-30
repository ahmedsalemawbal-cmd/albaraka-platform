/** الشركاء والاتفاقيات والمراسلات وطلبات الشراكة */
import {
  AGREEMENT_STATUS,
  AGREEMENT_TYPE,
  CHANNEL,
  DIRECTION,
  LETTER_STATUS,
  OPEN_CLOSED,
  PARTNER_STATUS,
  PARTNER_TYPE,
  REQUEST_STATUS,
  SOURCE_TYPE,
} from '@albaraka/shared';
import { Badge } from '@albaraka/ui';
import { CircleCheck, CircleX, FileSignature, Handshake, Inbox, Mail, Search } from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import { col, field, filter, rel, today } from '@/resources/helpers';
import type { FieldDef, ResourceConfig, Row } from '@/resources/types';

function expiryBadge(row: Row) {
  const days = row.days_to_expiry as number | null;
  const status = String(row.effective_status ?? row.status);
  if (status !== 'active' || days == null) return <StatusBadge map={AGREEMENT_STATUS} value={status} />;
  if (days <= 30) return <Badge tone="warning" dot>تنتهي خلال {days} يوم</Badge>;
  return <StatusBadge map={AGREEMENT_STATUS} value={status} />;
}

const agreementFields: FieldDef[] = [
  field.text('title', 'عنوان الاتفاقية', { required: true, maxLength: 250, span: 2 }),
  field.text('agreement_no', 'رقم الاتفاقية', { maxLength: 60 }),
  field.select('agreement_type', 'النوع', AGREEMENT_TYPE, { required: true }),
  field.select('status', 'الحالة', AGREEMENT_STATUS, { required: true }),
  field.money('value', 'القيمة (إن وجدت)'),
  field.date('start_date', 'تاريخ البداية'),
  field.date('end_date', 'تاريخ الانتهاء', { hint: 'يظهر تنبيه قبل الانتهاء بـ 30 يومًا' }),
  field.text('signed_by', 'وقّعها عن الجمعية', { maxLength: 200 }),
  field.textarea('terms', 'أهم البنود'),
  field.textarea('notes', 'ملاحظات'),
];

const correspondenceFields: FieldDef[] = [
  field.radio('direction', 'الاتجاه', DIRECTION, { required: true }),
  field.select('channel', 'الوسيلة', CHANNEL, { required: true }),
  field.text('subject', 'الموضوع', { required: true, maxLength: 250, span: 2 }),
  field.date('corr_date', 'التاريخ', { required: true }),
  field.text('reference_no', 'الرقم المرجعي', { maxLength: 60 }),
  field.textarea('body', 'المحتوى / الملخص'),
  field.date('follow_up_date', 'تاريخ المتابعة'),
  field.select('status', 'الحالة', OPEN_CLOSED, { required: true }),
];

export const partners: ResourceConfig = {
  key: 'partners',
  table: 'partners',
  view: 'v_partners',
  module: 'partners',
  title: 'الشركاء والداعمون',
  singular: 'شريك',
  description: 'الشركاء من القطاع الخاص والحكومي والخيري، واتفاقياتهم ومراسلاتهم.',
  icon: Handshake,
  titleField: 'name',
  subtitleField: 'sector',
  searchColumns: ['name', 'contact_name', 'phone', 'email', 'sector'],
  defaultSort: [{ column: 'sort_order', ascending: true }],
  tabs: [
    { key: 'all', label: 'الكل', filters: [] },
    { key: 'active', label: 'النشطون', filters: [{ column: 'status', op: 'eq', value: 'active' }] },
    { key: 'prospect', label: 'المحتملون', filters: [{ column: 'status', op: 'eq', value: 'prospect' }] },
  ],
  filters: [filter.select('partner_type', 'النوع', PARTNER_TYPE), filter.bool('is_public', 'في الموقع')],
  columns: [
    col.text('name', 'الشريك'),
    col.option('partner_type', 'النوع', PARTNER_TYPE),
    col.badge('status', 'الحالة', PARTNER_STATUS),
    col.text('contact_name', 'المسؤول', { secondary: true }),
    col.phone('phone', 'التواصل', { secondary: true }),
    col.int('active_agreements', 'اتفاقيات سارية'),
    col.date('last_correspondence_date', 'آخر تواصل', { secondary: true }),
    col.bool('is_public', 'في الموقع'),
  ],
  fields: [
    field.text('name', 'اسم الشريك', { required: true, maxLength: 200, span: 2 }),
    field.select('partner_type', 'النوع', PARTNER_TYPE, { required: true }),
    field.text('sector', 'القطاع / النشاط', { maxLength: 120 }),
    field.select('status', 'الحالة', PARTNER_STATUS, { required: true }),
    field.date('since_date', 'شريك منذ'),
    field.text('contact_name', 'اسم المسؤول', { maxLength: 120, section: 'التواصل' }),
    field.text('contact_title', 'المنصب', { maxLength: 120 }),
    field.phone('phone', 'رقم التواصل'),
    field.email('email', 'البريد الإلكتروني'),
    field.url('website', 'الموقع الإلكتروني'),
    field.text('city', 'المدينة', { maxLength: 80 }),
    field.text('address', 'العنوان', { maxLength: 300, span: 2 }),
    field.bool('is_public', 'يظهر شعاره في صفحة الشركاء بالموقع', { section: 'العرض في الموقع' }),
    field.number('sort_order', 'ترتيب الظهور', { min: 0 }),
    field.image('logo_path', 'الشعار', { area: 'partners' }),
    field.textarea('notes', 'ملاحظات'),
  ],
  defaults: () => ({ partner_type: 'company', status: 'active', is_public: false, sort_order: 0 }),
  detail: {
    attachmentsHint: 'الخطابات الرسمية وشهادات الشكر وأي مستندات للشريك.',
    related: [
      {
        key: 'agreements',
        title: 'الاتفاقيات',
        resource: 'v_partner_agreements',
        table: 'partner_agreements',
        foreignKey: 'partner_id',
        singular: 'اتفاقية',
        defaultSort: [{ column: 'end_date', ascending: true }],
        linkTo: (r) => `/agreements/${String(r.id)}`,
        columns: [
          col.text('title', 'الاتفاقية'),
          col.option('agreement_type', 'النوع', AGREEMENT_TYPE),
          col.date('start_date', 'البداية'),
          col.date('end_date', 'الانتهاء'),
          { key: 'effective_status', label: 'الحالة', render: expiryBadge },
        ],
        fields: agreementFields,
        defaults: () => ({ agreement_type: 'partnership', status: 'active', start_date: today() }),
      },
      {
        key: 'correspondence',
        title: 'المراسلات',
        resource: 'v_partner_correspondence',
        table: 'partner_correspondence',
        foreignKey: 'partner_id',
        singular: 'مراسلة',
        defaultSort: [{ column: 'corr_date', ascending: false }],
        columns: [
          col.date('corr_date', 'التاريخ'),
          col.text('subject', 'الموضوع'),
          col.badge('direction', 'الاتجاه', DIRECTION),
          col.option('channel', 'الوسيلة', CHANNEL),
          col.badge('status', 'الحالة', OPEN_CLOSED),
        ],
        fields: correspondenceFields,
        defaults: () => ({ direction: 'outgoing', channel: 'email', corr_date: today(), status: 'open' }),
      },
      {
        key: 'sources',
        title: 'مصادر الفائض',
        resource: 'v_food_sources',
        table: 'food_sources',
        module: 'food',
        foreignKey: 'partner_id',
        linkTo: (r) => `/food-sources/${String(r.id)}`,
        columns: [col.text('name', 'المصدر'), col.option('source_type', 'النوع', SOURCE_TYPE), col.int('meals_total', 'الوجبات المحفوظة')],
      },
      {
        key: 'letters',
        title: 'الخطابات',
        resource: 'v_letters',
        table: 'letters',
        module: 'admin_affairs',
        foreignKey: 'partner_id',
        linkTo: (r) => `/letters/${String(r.id)}`,
        columns: [col.mono('letter_no', 'الرقم'), col.date('letter_date', 'التاريخ'), col.text('subject', 'الموضوع'), col.badge('status', 'الحالة', LETTER_STATUS)],
      },
    ],
  },
};

export const agreements: ResourceConfig = {
  key: 'agreements',
  table: 'partner_agreements',
  view: 'v_partner_agreements',
  module: 'partners',
  title: 'الاتفاقيات',
  singular: 'اتفاقية',
  description: 'اتفاقيات الشراكة ومذكرات التفاهم والرعايات، مع التنبيه قبل انتهائها.',
  icon: FileSignature,
  titleField: 'title',
  subtitleField: 'partner_name',
  searchColumns: ['title', 'partner_name', 'agreement_no'],
  defaultSort: [{ column: 'end_date', ascending: true }],
  tabs: [
    { key: 'all', label: 'الكل', filters: [] },
    { key: 'active', label: 'السارية', filters: [{ column: 'effective_status', op: 'eq', value: 'active' }] },
    {
      key: 'expiring',
      label: 'تنتهي خلال 30 يومًا',
      filters: [
        { column: 'effective_status', op: 'eq', value: 'active' },
        { column: 'days_to_expiry', op: 'lte', value: 30 },
      ],
    },
    { key: 'expired', label: 'المنتهية', filters: [{ column: 'effective_status', op: 'in', value: ['expired', 'terminated'] }] },
  ],
  filters: [filter.select('agreement_type', 'النوع', AGREEMENT_TYPE), filter.relation('partner_id', 'الشريك', rel.partner)],
  columns: [
    col.text('title', 'الاتفاقية'),
    col.text('partner_name', 'الشريك'),
    col.option('agreement_type', 'النوع', AGREEMENT_TYPE),
    col.date('start_date', 'البداية', { secondary: true }),
    col.date('end_date', 'الانتهاء'),
    { key: 'effective_status', label: 'الحالة', render: expiryBadge, exportValue: (r) => AGREEMENT_STATUS[String(r.effective_status)]?.label },
    col.money('value', 'القيمة', { secondary: true }),
  ],
  fields: [field.relation('partner_id', 'الشريك', rel.partner, { required: true, span: 2 }), ...agreementFields],
  defaults: () => ({ agreement_type: 'partnership', status: 'active', start_date: today() }),
  detail: { attachmentsLabel: 'نسخة الاتفاقية', attachmentsHint: 'نسخة الاتفاقية الموقعة وأي ملاحق.' },
};

export const correspondence: ResourceConfig = {
  key: 'correspondence',
  table: 'partner_correspondence',
  view: 'v_partner_correspondence',
  module: 'partners',
  title: 'مراسلات الشركاء',
  singular: 'مراسلة',
  description: 'سجل التواصل مع الشركاء ومواعيد المتابعة.',
  icon: Mail,
  titleField: 'subject',
  subtitleField: 'partner_name',
  searchColumns: ['subject', 'partner_name', 'reference_no', 'body'],
  defaultSort: [{ column: 'corr_date', ascending: false }],
  tabs: [
    { key: 'all', label: 'الكل', filters: [] },
    { key: 'open', label: 'تحتاج متابعة', filters: [{ column: 'status', op: 'eq', value: 'open' }] },
  ],
  filters: [
    filter.select('direction', 'الاتجاه', DIRECTION),
    filter.select('channel', 'الوسيلة', CHANNEL),
    filter.relation('partner_id', 'الشريك', rel.partner),
    filter.dates('corr_date', 'التاريخ'),
  ],
  columns: [
    col.date('corr_date', 'التاريخ'),
    col.text('subject', 'الموضوع'),
    col.text('partner_name', 'الشريك'),
    col.badge('direction', 'الاتجاه', DIRECTION),
    col.option('channel', 'الوسيلة', CHANNEL, { secondary: true }),
    col.date('follow_up_date', 'المتابعة', { secondary: true }),
    col.badge('status', 'الحالة', OPEN_CLOSED),
  ],
  fields: [field.relation('partner_id', 'الشريك', rel.partner, { required: true, span: 2 }), ...correspondenceFields],
  defaults: () => ({ direction: 'outgoing', channel: 'email', corr_date: today(), status: 'open' }),
};

export const partnershipRequests: ResourceConfig = {
  key: 'partnership-requests',
  table: 'partnership_requests',
  view: 'v_partnership_requests',
  module: 'partners',
  title: 'طلبات الشراكة',
  singular: 'طلب شراكة',
  description: 'الطلبات الواردة من نموذج "كن شريكًا" في الموقع.',
  icon: Inbox,
  titleField: 'org_name',
  subtitleField: 'contact_name',
  searchColumns: ['org_name', 'contact_name', 'phone', 'email'],
  defaultSort: [{ column: 'created_at', ascending: false }],
  canCreate: false,
  tabs: [
    { key: 'open', label: 'الجديدة وقيد الدراسة', filters: [{ column: 'status', op: 'in', value: ['new', 'reviewing'] }] },
    { key: 'all', label: 'الكل', filters: [] },
  ],
  filters: [filter.select('partner_type', 'النوع', PARTNER_TYPE)],
  columns: [
    col.datetime('created_at', 'تاريخ الطلب'),
    col.text('org_name', 'الجهة'),
    col.text('contact_name', 'المسؤول'),
    col.phone('phone', 'الجوال'),
    col.option('partner_type', 'النوع', PARTNER_TYPE, { secondary: true }),
    col.badge('status', 'الحالة', REQUEST_STATUS),
  ],
  fields: [
    field.text('org_name', 'الجهة', { required: true, maxLength: 200 }),
    field.text('contact_name', 'المسؤول', { required: true, maxLength: 120 }),
    field.phone('phone', 'الجوال', { required: true }),
    field.email('email', 'البريد'),
    field.select('partner_type', 'النوع', PARTNER_TYPE, { required: true }),
    field.select('status', 'الحالة', REQUEST_STATUS, { required: true }),
    field.textarea('message', 'رسالة الجهة'),
    field.textarea('internal_notes', 'ملاحظات داخلية'),
  ],
  rowActions: [
    {
      key: 'accept',
      label: 'قبول وإضافة كشريك',
      icon: CircleCheck,
      tone: 'primary',
      confirm: 'سيُنشأ ملف شريك جديد ببيانات هذا الطلب.',
      visible: (r, ctx) => ['new', 'reviewing'].includes(String(r.status)) && ctx.can('partners', 'create'),
      run: async (r, ctx) => {
        const partner = await ctx.insert('partners', {
          name: r.org_name,
          partner_type: r.partner_type,
          contact_name: r.contact_name,
          phone: r.phone,
          email: r.email,
          status: 'active',
          since_date: today(),
          notes: r.message,
        });
        await ctx.update('partnership_requests', String(r.id), { status: 'accepted', partner_id: partner.id });
        ctx.navigate(`/partners/${String(partner.id)}`);
      },
    },
    {
      key: 'review',
      label: 'قيد الدراسة',
      icon: Search,
      visible: (r, ctx) => r.status === 'new' && ctx.can('partners', 'update'),
      run: (r, ctx) => ctx.update('partnership_requests', String(r.id), { status: 'reviewing' }),
    },
    {
      key: 'reject',
      label: 'اعتذار عن الطلب',
      icon: CircleX,
      tone: 'danger',
      confirm: 'سيُحفظ الطلب بحالة "مرفوض".',
      visible: (r, ctx) => ['new', 'reviewing'].includes(String(r.status)) && ctx.can('partners', 'update'),
      run: (r, ctx) => ctx.update('partnership_requests', String(r.id), { status: 'rejected' }),
    },
  ],
  detail: { attachments: false },
};
