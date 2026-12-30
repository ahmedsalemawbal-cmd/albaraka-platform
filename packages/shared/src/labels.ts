/**
 * التسميات العربية لكل القيم المرمّزة في قاعدة البيانات، مع لون الحالة (tone).
 * المصدر الوحيد للنصوص: تستخدمه الواجهتان والتقارير والتصدير.
 */
import type { Enums } from './database.types';

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'accent';
export interface Option {
  value: string;
  label: string;
  tone?: Tone;
}
export type OptionMap = Record<string, { label: string; tone?: Tone }>;

export function toOptions(map: OptionMap): Option[] {
  return Object.entries(map).map(([value, v]) => ({ value, label: v.label, ...(v.tone ? { tone: v.tone } : {}) }));
}

export function labelOf(map: OptionMap, value: string | null | undefined, fallback = '—'): string {
  if (value == null || value === '') return fallback;
  return map[value]?.label ?? value;
}

export function toneOf(map: OptionMap, value: string | null | undefined): Tone {
  if (value == null) return 'neutral';
  return map[value]?.tone ?? 'neutral';
}

// -----------------------------------------------------------------------------
// الأدوار والوحدات
// -----------------------------------------------------------------------------
export type AppRole = Enums<'app_role'>;
export type AppModule = Enums<'app_module'>;

export const ROLES: Record<AppRole, { label: string; description: string; tone: Tone }> = {
  admin: { label: 'مدير النظام', description: 'كل الصلاحيات، وإدارة المستخدمين والصلاحيات', tone: 'danger' },
  manager: { label: 'المدير التنفيذي', description: 'إدارة كل الوحدات واعتماد المصروفات', tone: 'accent' },
  finance: { label: 'المحاسب', description: 'الإيرادات والمصروفات والميزانيات والتقارير المالية', tone: 'success' },
  operations: { label: 'مسؤول العمليات', description: 'حفظ النعمة والمستفيدون والمبادرات', tone: 'info' },
  volunteers: { label: 'منسق التطوع', description: 'المتطوعون وطلبات التطوع والساعات', tone: 'info' },
  media: { label: 'الإعلام والمحتوى', description: 'محتوى الموقع والأخبار والمعرض', tone: 'accent' },
  governance: { label: 'الحوكمة والسكرتارية', description: 'المحاضر والسياسات والمؤشرات والخطابات', tone: 'warning' },
  viewer: { label: 'اطلاع', description: 'قراءة فقط (أعضاء مجلس الإدارة)', tone: 'neutral' },
};

export const MODULES: Record<AppModule, { label: string; description: string }> = {
  dashboard: { label: 'لوحة المؤشرات', description: 'نظرة عامة على أداء الجمعية' },
  content: { label: 'محتوى الموقع', description: 'الصفحات والأخبار والإصدارات' },
  media: { label: 'معرض الوسائط', description: 'الصور والفيديو والألبومات' },
  initiatives: { label: 'المبادرات', description: 'المبادرات والبرامج والأنشطة' },
  volunteers: { label: 'المتطوعون', description: 'سجل المتطوعين والمشاركات والساعات' },
  beneficiaries: { label: 'المستفيدون', description: 'الأفراد والأسر وسجل الاستفادة' },
  food: { label: 'حفظ النعمة', description: 'المصادر والاستلام والتوزيع' },
  partners: { label: 'الشركاء', description: 'الشركاء والاتفاقيات والمراسلات' },
  admin_affairs: { label: 'الشؤون الإدارية', description: 'المهام والخطابات والأرشيف والرسائل' },
  finance: { label: 'المالية', description: 'الإيرادات والمصروفات والميزانيات' },
  governance: { label: 'الحوكمة والامتثال', description: 'المحاضر والسياسات والمؤشرات والمواعيد' },
  reports: { label: 'التقارير', description: 'تقارير الأداء والأثر والمالية' },
  users: { label: 'المستخدمون', description: 'حسابات الفريق وأدوارهم' },
  settings: { label: 'الإعدادات', description: 'إعدادات الموقع والنظام' },
  audit: { label: 'سجل العمليات', description: 'كل إضافة وتعديل وحذف' },
};

// -----------------------------------------------------------------------------
// قيم عامة
// -----------------------------------------------------------------------------
export const GENDER: OptionMap = { male: { label: 'ذكر' }, female: { label: 'أنثى' } };
export const YES_NO: OptionMap = { true: { label: 'نعم', tone: 'success' }, false: { label: 'لا', tone: 'neutral' } };
export const PRIORITY: OptionMap = {
  low: { label: 'منخفضة', tone: 'neutral' },
  normal: { label: 'عادية', tone: 'info' },
  high: { label: 'عالية', tone: 'warning' },
  urgent: { label: 'عاجلة', tone: 'danger' },
};

// -----------------------------------------------------------------------------
// المبادرات والمحتوى والمعرض
// -----------------------------------------------------------------------------
export const INITIATIVE_STATUS: OptionMap = {
  planned: { label: 'مخطط لها', tone: 'info' },
  active: { label: 'نشطة', tone: 'success' },
  completed: { label: 'مكتملة', tone: 'neutral' },
  suspended: { label: 'موقوفة', tone: 'warning' },
};
export const INITIATIVE_CATEGORY: OptionMap = {
  food_rescue: { label: 'حفظ الفائض' },
  awareness: { label: 'توعية' },
  volunteering: { label: 'تطوع' },
  community: { label: 'خدمة مجتمعية' },
  seasonal: { label: 'موسمية' },
  other: { label: 'أخرى' },
};
export const NEWS_STATUS: OptionMap = {
  draft: { label: 'مسودة', tone: 'neutral' },
  published: { label: 'منشور', tone: 'success' },
  archived: { label: 'مؤرشف', tone: 'warning' },
};
export const NEWS_CATEGORY: OptionMap = {
  news: { label: 'خبر' },
  awareness: { label: 'توعية' },
  event: { label: 'فعالية' },
  announcement: { label: 'إعلان' },
};
export const PUBLICATION_TYPE: OptionMap = {
  annual_report: { label: 'تقرير سنوي' },
  financial_report: { label: 'تقرير مالي' },
  governance_report: { label: 'تقرير حوكمة' },
  awareness_guide: { label: 'دليل توعوي' },
  other: { label: 'أخرى' },
};
export const MEDIA_TYPE: OptionMap = { image: { label: 'صورة' }, video: { label: 'فيديو' } };
export const MESSAGE_STATUS: OptionMap = {
  new: { label: 'جديدة', tone: 'accent' },
  in_progress: { label: 'قيد المتابعة', tone: 'info' },
  closed: { label: 'مغلقة', tone: 'neutral' },
};

// -----------------------------------------------------------------------------
// الشركاء
// -----------------------------------------------------------------------------
export const PARTNER_TYPE: OptionMap = {
  company: { label: 'شركة' },
  restaurant: { label: 'مطعم' },
  hotel: { label: 'فندق' },
  caterer: { label: 'تموين وقاعات' },
  government: { label: 'جهة حكومية' },
  charity: { label: 'جهة خيرية / مانحة' },
  individual: { label: 'فرد' },
  other: { label: 'أخرى' },
};
export const PARTNER_STATUS: OptionMap = {
  prospect: { label: 'محتمل', tone: 'info' },
  active: { label: 'نشط', tone: 'success' },
  inactive: { label: 'غير نشط', tone: 'neutral' },
};
export const AGREEMENT_TYPE: OptionMap = {
  mou: { label: 'مذكرة تفاهم' },
  partnership: { label: 'اتفاقية شراكة' },
  sponsorship: { label: 'رعاية / منحة' },
  service: { label: 'اتفاقية خدمة' },
  other: { label: 'أخرى' },
};
export const AGREEMENT_STATUS: OptionMap = {
  draft: { label: 'مسودة', tone: 'neutral' },
  active: { label: 'سارية', tone: 'success' },
  expired: { label: 'منتهية', tone: 'warning' },
  terminated: { label: 'ملغاة', tone: 'danger' },
};
export const DIRECTION: OptionMap = {
  incoming: { label: 'وارد', tone: 'info' },
  outgoing: { label: 'صادر', tone: 'accent' },
};
export const CHANNEL: OptionMap = {
  email: { label: 'بريد إلكتروني' },
  letter: { label: 'خطاب' },
  whatsapp: { label: 'واتساب' },
  phone: { label: 'اتصال' },
  meeting: { label: 'اجتماع' },
  other: { label: 'أخرى' },
};
export const OPEN_CLOSED: OptionMap = { open: { label: 'مفتوحة', tone: 'info' }, closed: { label: 'مغلقة', tone: 'neutral' } };
export const REQUEST_STATUS: OptionMap = {
  new: { label: 'جديد', tone: 'accent' },
  reviewing: { label: 'قيد الدراسة', tone: 'info' },
  accepted: { label: 'مقبول', tone: 'success' },
  rejected: { label: 'مرفوض', tone: 'danger' },
};

// -----------------------------------------------------------------------------
// المتطوعون
// -----------------------------------------------------------------------------
export const VOLUNTEER_STATUS: OptionMap = {
  pending: { label: 'بانتظار الاعتماد', tone: 'accent' },
  active: { label: 'نشط', tone: 'success' },
  inactive: { label: 'غير نشط', tone: 'neutral' },
  rejected: { label: 'مرفوض', tone: 'danger' },
};
export const AVAILABILITY: OptionMap = {
  weekdays: { label: 'أيام الأسبوع' },
  weekends: { label: 'نهاية الأسبوع' },
  evenings: { label: 'الفترة المسائية' },
  flexible: { label: 'مرن' },
};
export const SOURCE: OptionMap = { website: { label: 'الموقع', tone: 'info' }, manual: { label: 'إدخال يدوي', tone: 'neutral' } };

// -----------------------------------------------------------------------------
// المستفيدون
// -----------------------------------------------------------------------------
export const BENEFICIARY_KIND: OptionMap = { family: { label: 'أسرة', tone: 'info' }, individual: { label: 'فرد', tone: 'accent' } };
export const BENEFICIARY_CATEGORY: OptionMap = {
  needy_family: { label: 'أسرة محتاجة' },
  orphans: { label: 'أيتام' },
  widow: { label: 'أرملة' },
  elderly: { label: 'كبار سن' },
  disabled: { label: 'ذوو إعاقة' },
  low_income: { label: 'دخل محدود' },
  other: { label: 'أخرى' },
};
export const BENEFICIARY_STATUS: OptionMap = {
  active: { label: 'نشط', tone: 'success' },
  suspended: { label: 'موقوف', tone: 'warning' },
  closed: { label: 'مغلق', tone: 'neutral' },
};
export const HOUSING: OptionMap = {
  owned: { label: 'ملك' },
  rented: { label: 'إيجار' },
  shared: { label: 'مشترك' },
  other: { label: 'أخرى' },
};
export const RELATION: OptionMap = {
  spouse: { label: 'زوج/زوجة' },
  son: { label: 'ابن' },
  daughter: { label: 'ابنة' },
  father: { label: 'أب' },
  mother: { label: 'أم' },
  brother: { label: 'أخ' },
  sister: { label: 'أخت' },
  other: { label: 'أخرى' },
};
export const BENEFIT_TYPE: OptionMap = {
  meals: { label: 'وجبات' },
  food_basket: { label: 'سلة غذائية' },
  cooked_food: { label: 'طعام مطبوخ' },
  dry_food: { label: 'مواد جافة' },
  voucher: { label: 'قسيمة شرائية' },
  clothes: { label: 'كسوة' },
  other: { label: 'أخرى' },
};
export const BENEFIT_UNIT: OptionMap = {
  meal: { label: 'وجبة' },
  basket: { label: 'سلة' },
  kg: { label: 'كجم' },
  item: { label: 'قطعة' },
  sar: { label: 'ريال' },
};

// -----------------------------------------------------------------------------
// حفظ النعمة
// -----------------------------------------------------------------------------
export const SOURCE_TYPE: OptionMap = {
  restaurant: { label: 'مطعم' },
  hotel: { label: 'فندق' },
  event_hall: { label: 'قاعة مناسبات' },
  caterer: { label: 'مطبخ / تموين' },
  bakery: { label: 'مخبز' },
  supermarket: { label: 'سوق / بقالة' },
  household: { label: 'أسرة' },
  farm: { label: 'مزرعة / سوق خضار' },
  other: { label: 'أخرى' },
};
export const FOOD_TYPE: OptionMap = {
  cooked: { label: 'مطبوخ' },
  raw: { label: 'نيء' },
  packaged: { label: 'معلب / مغلف' },
  bakery: { label: 'مخبوزات' },
  fruits_vegetables: { label: 'خضار وفواكه' },
  dairy: { label: 'ألبان' },
  mixed: { label: 'متنوع' },
};
export const FOOD_UNIT: OptionMap = {
  kg: { label: 'كجم' },
  meal: { label: 'وجبة' },
  box: { label: 'صندوق' },
  tray: { label: 'صينية' },
  item: { label: 'قطعة' },
};
export const FOOD_CONDITION: OptionMap = {
  good: { label: 'جيدة', tone: 'success' },
  acceptable: { label: 'مقبولة', tone: 'warning' },
  rejected: { label: 'مرفوضة', tone: 'danger' },
};
export const RECEIPT_STATUS: OptionMap = {
  received: { label: 'مستلم', tone: 'accent' },
  sorted: { label: 'مفرز', tone: 'info' },
  distributed: { label: 'موزع', tone: 'success' },
  disposed: { label: 'متلف', tone: 'danger' },
};
export const DISTRIBUTION_STATUS: OptionMap = {
  planned: { label: 'مجدول', tone: 'info' },
  completed: { label: 'مكتمل', tone: 'success' },
  cancelled: { label: 'ملغى', tone: 'neutral' },
};

// -----------------------------------------------------------------------------
// الشؤون الإدارية
// -----------------------------------------------------------------------------
export const TASK_STATUS: OptionMap = {
  todo: { label: 'جديدة', tone: 'accent' },
  in_progress: { label: 'قيد التنفيذ', tone: 'info' },
  done: { label: 'منجزة', tone: 'success' },
  cancelled: { label: 'ملغاة', tone: 'neutral' },
};
export const LETTER_STATUS: OptionMap = {
  registered: { label: 'مسجل', tone: 'accent' },
  in_progress: { label: 'قيد المعالجة', tone: 'info' },
  replied: { label: 'تم الرد', tone: 'success' },
  closed: { label: 'مغلق', tone: 'neutral' },
};
export const ARCHIVE_CATEGORY: OptionMap = {
  administrative: { label: 'إداري' },
  financial: { label: 'مالي' },
  legal: { label: 'نظامي وقانوني' },
  hr: { label: 'موارد بشرية' },
  governance: { label: 'حوكمة' },
  media: { label: 'إعلامي' },
  other: { label: 'أخرى' },
};
export const CONFIDENTIALITY: OptionMap = {
  normal: { label: 'عادي', tone: 'neutral' },
  confidential: { label: 'سري', tone: 'danger' },
};

// -----------------------------------------------------------------------------
// المالية
// -----------------------------------------------------------------------------
export const CATEGORY_KIND: OptionMap = { revenue: { label: 'إيراد', tone: 'success' }, expense: { label: 'مصروف', tone: 'danger' } };
export const DONOR_TYPE: OptionMap = {
  individual: { label: 'فرد' },
  company: { label: 'شركة' },
  government: { label: 'جهة حكومية' },
  charity: { label: 'جهة مانحة' },
  platform: { label: 'منصة تبرع' },
  anonymous: { label: 'فاعل خير' },
};
export const PAYMENT_METHOD: OptionMap = {
  cash: { label: 'نقدًا' },
  bank_transfer: { label: 'تحويل بنكي' },
  card: { label: 'بطاقة' },
  cheque: { label: 'شيك' },
  online_platform: { label: 'منصة إلكترونية' },
  in_kind: { label: 'عيني' },
};
export const RESTRICTION: OptionMap = {
  unrestricted: { label: 'غير مقيد', tone: 'neutral' },
  restricted: { label: 'مقيد', tone: 'warning' },
};
export const APPROVAL_STATUS: OptionMap = {
  pending: { label: 'بانتظار الاعتماد', tone: 'accent' },
  approved: { label: 'معتمد', tone: 'success' },
  rejected: { label: 'مرفوض', tone: 'danger' },
};
export const BUDGET_STATUS: OptionMap = {
  draft: { label: 'مسودة', tone: 'neutral' },
  approved: { label: 'معتمدة', tone: 'success' },
  closed: { label: 'مقفلة', tone: 'warning' },
};

// -----------------------------------------------------------------------------
// الحوكمة
// -----------------------------------------------------------------------------
export const MEETING_TYPE: OptionMap = {
  board: { label: 'مجلس الإدارة' },
  general_assembly: { label: 'الجمعية العمومية' },
  committee: { label: 'لجنة' },
  other: { label: 'أخرى' },
};
export const MEETING_MODE: OptionMap = { in_person: { label: 'حضوري' }, online: { label: 'عن بعد' }, hybrid: { label: 'مدمج' } };
export const MEETING_STATUS: OptionMap = {
  scheduled: { label: 'مجدول', tone: 'info' },
  held: { label: 'منعقد', tone: 'accent' },
  minutes_approved: { label: 'محضر معتمد', tone: 'success' },
  cancelled: { label: 'ملغى', tone: 'neutral' },
};
export const DECISION_STATUS: OptionMap = {
  pending: { label: 'لم يبدأ', tone: 'accent' },
  in_progress: { label: 'قيد التنفيذ', tone: 'info' },
  done: { label: 'منفذ', tone: 'success' },
  cancelled: { label: 'ملغى', tone: 'neutral' },
};
export const POLICY_TYPE: OptionMap = {
  policy: { label: 'سياسة' },
  regulation: { label: 'لائحة' },
  procedure: { label: 'إجراء' },
  charter: { label: 'ميثاق' },
  other: { label: 'أخرى' },
};
export const POLICY_STATUS: OptionMap = {
  draft: { label: 'مسودة', tone: 'neutral' },
  under_review: { label: 'تحت المراجعة', tone: 'info' },
  approved: { label: 'معتمدة', tone: 'success' },
  archived: { label: 'مؤرشفة', tone: 'warning' },
};
export const GOV_STANDARD: OptionMap = {
  compliance: { label: 'الامتثال والالتزام' },
  transparency: { label: 'الشفافية والإفصاح' },
  financial_safety: { label: 'السلامة المالية' },
  other: { label: 'أخرى' },
};
export const INDICATOR_STATUS: OptionMap = {
  not_started: { label: 'لم يبدأ', tone: 'neutral' },
  in_progress: { label: 'قيد العمل', tone: 'info' },
  met: { label: 'مستوفى', tone: 'success' },
  not_met: { label: 'غير مستوفى', tone: 'danger' },
  not_applicable: { label: 'لا ينطبق', tone: 'neutral' },
};
export const RECURRENCE: OptionMap = {
  none: { label: 'مرة واحدة' },
  monthly: { label: 'شهري' },
  quarterly: { label: 'ربع سنوي' },
  semiannual: { label: 'نصف سنوي' },
  yearly: { label: 'سنوي' },
};
export const DEADLINE_STATUS: OptionMap = {
  pending: { label: 'قادم', tone: 'info' },
  submitted: { label: 'مُسلَّم', tone: 'success' },
  approved: { label: 'معتمد', tone: 'success' },
  late: { label: 'متأخر', tone: 'danger' },
};

export const AUDIT_ACTION: OptionMap = {
  INSERT: { label: 'إضافة', tone: 'success' },
  UPDATE: { label: 'تعديل', tone: 'info' },
  DELETE: { label: 'حذف', tone: 'danger' },
};

/** أسماء الجداول بالعربية (لسجل العمليات والبحث والمرفقات) */
export const ENTITY_LABELS: Record<string, string> = {
  initiatives: 'المبادرات',
  pages: 'صفحات الموقع',
  news: 'الأخبار',
  publications: 'الإصدارات',
  media_categories: 'تصنيفات المعرض',
  media_albums: 'الألبومات',
  media_items: 'الوسائط',
  contact_messages: 'رسائل التواصل',
  partners: 'الشركاء',
  partner_agreements: 'الاتفاقيات',
  partner_correspondence: 'المراسلات',
  partnership_requests: 'طلبات الشراكة',
  volunteers: 'المتطوعون',
  volunteer_participations: 'مشاركات المتطوعين',
  food_sources: 'مصادر الفائض',
  food_receipts: 'عمليات الاستلام',
  food_distributions: 'عمليات التوزيع',
  beneficiaries: 'المستفيدون',
  beneficiary_members: 'أفراد الأسر',
  benefit_records: 'سجل الاستفادة',
  tasks: 'المهام',
  letters: 'الخطابات',
  archive_documents: 'الأرشيف',
  finance_categories: 'التصنيفات المالية',
  budgets: 'الميزانيات',
  budget_lines: 'بنود الميزانية',
  revenues: 'الإيرادات',
  expenses: 'المصروفات',
  meetings: 'الاجتماعات',
  meeting_decisions: 'القرارات',
  policies: 'السياسات واللوائح',
  governance_indicators: 'مؤشرات الحوكمة',
  compliance_deadlines: 'المواعيد النظامية',
  profiles: 'المستخدمون',
  user_roles: 'أدوار المستخدمين',
  role_permissions: 'مصفوفة الصلاحيات',
  settings: 'الإعدادات',
  attachments: 'المرفقات',
};
