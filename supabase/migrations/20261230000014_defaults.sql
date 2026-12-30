-- =============================================================================
-- 0014 · القيم الافتراضية: مصفوفة الصلاحيات، التصنيفات، الإعدادات، الصفحات
-- =============================================================================
-- هذه بيانات تشغيل أساسية (وليست بيانات تجريبية)، ويمكن تعديلها لاحقًا من النظام.

-- -----------------------------------------------------------------------------
-- مصفوفة الصلاحيات
-- الصيغة: r = قراءة، c = إضافة، u = تعديل، d = حذف
-- -----------------------------------------------------------------------------
with matrix(role, module, perms) as (
  values
    -- المدير التنفيذي: يدير كل شيء ما عدا حذف السجل والمستخدمين
    ('manager', 'dashboard', 'r'), ('manager', 'content', 'rcud'), ('manager', 'media', 'rcud'),
    ('manager', 'initiatives', 'rcud'), ('manager', 'volunteers', 'rcud'), ('manager', 'beneficiaries', 'rcud'),
    ('manager', 'food', 'rcud'), ('manager', 'partners', 'rcud'), ('manager', 'admin_affairs', 'rcud'),
    ('manager', 'finance', 'rcu'), ('manager', 'governance', 'rcud'), ('manager', 'reports', 'r'),
    ('manager', 'users', 'r'), ('manager', 'settings', 'ru'), ('manager', 'audit', 'r'),

    -- المحاسب
    ('finance', 'dashboard', 'r'), ('finance', 'finance', 'rcud'), ('finance', 'reports', 'r'),
    ('finance', 'initiatives', 'r'), ('finance', 'partners', 'r'), ('finance', 'governance', 'r'),

    -- مسؤول العمليات وحفظ النعمة
    ('operations', 'dashboard', 'r'), ('operations', 'food', 'rcud'), ('operations', 'beneficiaries', 'rcu'),
    ('operations', 'initiatives', 'rcu'), ('operations', 'volunteers', 'ru'), ('operations', 'partners', 'r'),
    ('operations', 'media', 'rc'), ('operations', 'reports', 'r'),

    -- منسق التطوع
    ('volunteers', 'dashboard', 'r'), ('volunteers', 'volunteers', 'rcud'), ('volunteers', 'initiatives', 'r'),
    ('volunteers', 'food', 'r'), ('volunteers', 'media', 'rc'), ('volunteers', 'reports', 'r'),

    -- الإعلام والمحتوى
    ('media', 'dashboard', 'r'), ('media', 'content', 'rcud'), ('media', 'media', 'rcud'),
    ('media', 'initiatives', 'ru'), ('media', 'partners', 'r'),

    -- الحوكمة والسكرتارية
    ('governance', 'dashboard', 'r'), ('governance', 'governance', 'rcud'), ('governance', 'admin_affairs', 'rcud'),
    ('governance', 'partners', 'rcu'), ('governance', 'reports', 'r'), ('governance', 'initiatives', 'r'),

    -- اطلاع (أعضاء المجلس)
    ('viewer', 'dashboard', 'r'), ('viewer', 'reports', 'r'), ('viewer', 'governance', 'r'),
    ('viewer', 'initiatives', 'r'), ('viewer', 'finance', 'r'), ('viewer', 'partners', 'r'),
    ('viewer', 'food', 'r'), ('viewer', 'volunteers', 'r')
)
insert into public.role_permissions (role, module, can_read, can_create, can_update, can_delete)
select role::public.app_role, module::public.app_module,
       perms like '%r%', perms like '%c%', perms like '%u%', perms like '%d%'
from matrix
on conflict (role, module) do update
  set can_read = excluded.can_read, can_create = excluded.can_create,
      can_update = excluded.can_update, can_delete = excluded.can_delete;

-- -----------------------------------------------------------------------------
-- تصنيفات المالية
-- -----------------------------------------------------------------------------
insert into public.finance_categories (name, kind, code, sort_order) values
  ('تبرعات نقدية من الأفراد', 'revenue', 'R01', 1),
  ('تبرعات الشركات والقطاع الخاص', 'revenue', 'R02', 2),
  ('منصات التبرع الإلكترونية', 'revenue', 'R03', 3),
  ('منح ودعم حكومي', 'revenue', 'R04', 4),
  ('دعم المؤسسات المانحة', 'revenue', 'R05', 5),
  ('اشتراكات الأعضاء', 'revenue', 'R06', 6),
  ('تبرعات عينية مقيّمة', 'revenue', 'R07', 7),
  ('إيرادات أخرى', 'revenue', 'R99', 99),
  ('تشغيل المبادرات', 'expense', 'E01', 1),
  ('النقل والتوزيع', 'expense', 'E02', 2),
  ('التغليف والحفظ والتبريد', 'expense', 'E03', 3),
  ('مكافآت المتطوعين والعاملين', 'expense', 'E04', 4),
  ('الإيجارات', 'expense', 'E05', 5),
  ('الخدمات والمرافق', 'expense', 'E06', 6),
  ('التسويق والتوعية', 'expense', 'E07', 7),
  ('المصروفات الإدارية والعمومية', 'expense', 'E08', 8),
  ('الصيانة والتجهيزات', 'expense', 'E09', 9),
  ('الاشتراكات التقنية', 'expense', 'E10', 10),
  ('مصروفات أخرى', 'expense', 'E99', 99)
on conflict (kind, name) do nothing;

-- -----------------------------------------------------------------------------
-- تصنيفات المعرض
-- -----------------------------------------------------------------------------
insert into public.media_categories (name, slug, sort_order) values
  ('المبادرات الميدانية', 'field', 1),
  ('التوزيع على الأسر', 'distribution', 2),
  ('التطوع', 'volunteering', 3),
  ('التوعية', 'awareness', 4),
  ('الشراكات والفعاليات', 'events', 5)
on conflict (name) do nothing;

-- -----------------------------------------------------------------------------
-- الإعدادات
-- -----------------------------------------------------------------------------
insert into public.settings (key, value, is_public, description) values
  ('site.identity', jsonb_build_object(
      'name', 'جمعية البركة لحفظ النعمة',
      'short_name', 'جمعية البركة',
      'tagline', 'نحفظ النعمة.. ونوصلها لمستحقيها',
      'description', 'جمعية أهلية في محافظة بيش، تعمل مع المتطوعين والشركاء للحد من الهدر الغذائي وإيصال الفائض لمستحقيه.',
      'license_no', '1000784600',
      'city', 'محافظة بيش',
      'region', 'منطقة جازان'), true, 'هوية الجمعية في الموقع'),
  ('site.contact', jsonb_build_object(
      'phone', '', 'whatsapp', '', 'email', 'info@albarakabaish.com',
      'address', 'محافظة بيش، منطقة جازان', 'map_url', '', 'working_hours', 'الأحد – الخميس، 8 صباحًا – 4 عصرًا'),
      true, 'بيانات التواصل'),
  ('site.social', jsonb_build_object('x', '', 'instagram', '', 'snapchat', '', 'tiktok', '', 'youtube', '', 'whatsapp_channel', ''),
      true, 'حسابات التواصل الاجتماعي'),
  ('site.hero', jsonb_build_object(
      'title', 'نحفظ النعمة.. ونوصلها لمستحقيها',
      'subtitle', 'نستلم فائض الطعام من الولائم والمطاعم والمخابز، نفحصه ونغلّفه، ثم نوصله لأسر محتاجة في اليوم نفسه، بأيدي متطوعين من أبناء المحافظة.',
      'primary_cta', 'بلّغ عن فائض طعام', 'secondary_cta', 'سجّل متطوعًا'), true, 'الواجهة الرئيسية'),
  ('site.donation', jsonb_build_object('bank_name', '', 'account_name', 'جمعية البركة لحفظ النعمة', 'iban', '', 'note', ''),
      true, 'بيانات الحساب البنكي للتبرع'),
  ('site.stats_baseline', jsonb_build_object('meals_saved', 0, 'families', 0, 'volunteers', 0, 'partners', 0, 'kg_saved', 0),
      false, 'أرقام سابقة لبدء النظام تُضاف لإحصاءات الموقع'),
  ('system.preferences', jsonb_build_object('date_display', 'both', 'fiscal_year_start_month', 1, 'currency', 'SAR'),
      false, 'تفضيلات النظام')
on conflict (key) do nothing;

-- -----------------------------------------------------------------------------
-- صفحات الموقع (مسودات تُستكمل من النظام ثم تُنشر)
-- -----------------------------------------------------------------------------
insert into public.pages (slug, title, summary, body, sort_order, is_published, show_in_menu) values
  ('about', 'عن الجمعية', 'تعريف بجمعية البركة لحفظ النعمة.', '## من نحن' || chr(10) || chr(10) || 'يُستبدل هذا النص بتعريف الجمعية.', 1, false, true),
  ('vision-mission', 'الرؤية والرسالة', 'رؤية الجمعية ورسالتها وقيمها.', '## الرؤية' || chr(10) || chr(10) || '...' || chr(10) || chr(10) || '## الرسالة' || chr(10) || chr(10) || '...', 2, false, false),
  ('goals', 'أهداف الجمعية', 'الأهداف الاستراتيجية للجمعية.', '- الحد من الهدر الغذائي في المحافظة.' || chr(10) || '- إيصال الفائض لمستحقيه بكرامة.', 3, false, false),
  ('board', 'مجلس الإدارة', 'أعضاء مجلس إدارة الجمعية.', 'يُستبدل بأسماء أعضاء المجلس.', 4, false, false),
  ('awareness', 'ركن التوعية', 'توعية بحفظ النعمة والحد من الهدر.', 'نصائح للحد من الهدر الغذائي في البيت والمناسبات.', 5, false, false)
on conflict (slug) do nothing;
