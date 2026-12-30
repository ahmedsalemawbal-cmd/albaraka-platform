# الإعداد والتشغيل

## أولًا: التشغيل المحلي للمطوّر

المتطلبات: Node.js 22، و pnpm 10، و PostgreSQL 15 أو أحدث (للاختبارات)، و Docker (اختياري لتشغيل Supabase محليًا).

```bash
pnpm install
pnpm dev:web      # الموقع العام على http://localhost:5173 (بيانات العرض)
pnpm dev:admin    # النظام الإداري على http://localhost:5174 (بيانات العرض)
pnpm test:db      # اختبارات الأمان والمنطق (33 اختبارًا)
pnpm test:backup  # اختبار النسخ الاحتياطي والاستعادة كاملًا
pnpm check        # الأنواع + التنسيق + البناء
```

بدون مفاتيح Supabase يعمل التطبيقان في **وضع العرض** تلقائيًا. للدخول للنظام في وضع العرض اختر أي دور من صفحة الدخول.

### Supabase محليًا (اختياري)

```bash
supabase start          # يشغّل Supabase كاملًا في Docker
supabase db reset       # يطبّق الترحيلات والبيانات التجريبية
```

ثم أنشئ `apps/web/.env.local` و `apps/admin/.env.local` من ملفي `.env.example` بالقيم التي يعرضها `supabase status`.
حسابات التجربة المحلية: `admin@albaraka.test` (وبقية الأدوار بنفس النمط) وكلمة المرور `Demo@12345` — **محليًا فقط**، والبيانات التجريبية لا تُشغَّل على مشروع الجمعية.

---

## ثانيًا: إعداد مشروع الجمعية على Supabase

> كل الحسابات تُنشأ ببريد الجمعية (مثل info@albarakabaish.com) لتبقى الملكية للجمعية، ويُضاف المطوّر عضوًا مؤقتًا أثناء التنفيذ فقط. الاشتراكات (إن احتاجت الجمعية خطة مدفوعة لاحقًا) على حساب الجمعية مباشرة.

### 1) إنشاء المنظمة والمشروع

1. من [supabase.com](https://supabase.com) سجّل ببريد الجمعية، وأنشئ منظمة باسم «جمعية البركة لحفظ النعمة».
2. أنشئ مشروعًا جديدًا (مثلًا `albaraka`) واختر منطقة قريبة مثل **Frankfurt (eu-central-1)**.
3. احفظ **كلمة مرور قاعدة البيانات** في مدير كلمات المرور الخاص بالجمعية.

> ملاحظة: بيانات المستفيدين بيانات شخصية؛ ويُستحسن أن تراجع الجمعية سياستها لحماية البيانات بخصوص استضافة البيانات خارج المملكة واختيار المنطقة.

### 2) تطبيق قاعدة البيانات

**الطريقة الموصى بها (من GitHub):** اضبط أسرار المستودع كما في [docs/deployment.md](deployment.md#أسرار-ومتغيرات-github)، ثم من تبويب Actions شغّل «ترحيل قاعدة البيانات ونشر الدوال».

**أو من جهاز المطوّر:**

```bash
supabase login
supabase link --project-ref <معرّف المشروع>
supabase db push                         # يطبّق الترحيلات فقط (بدون البيانات التجريبية)
supabase functions deploy admin-users
supabase secrets set ALLOWED_ORIGINS="https://albarakabaish.com,https://system.albarakabaish.com"
```

### 3) إعدادات الدخول (Authentication)

| الإعداد | القيمة |
|---|---|
| Sign In / Providers → Allow new users to sign up | **إيقاف** (الحسابات بالدعوة فقط) |
| URL Configuration → Site URL | `https://system.albarakabaish.com` |
| URL Configuration → Redirect URLs | `https://system.albarakabaish.com/**` |
| Emails → Templates → Invite user | محتوى `docs/email-templates/invite.html` |
| Emails → Templates → Reset password | محتوى `docs/email-templates/recovery.html` |
| Emails → SMTP Settings | بريد الجمعية على Hostinger: `smtp.hostinger.com`، المنفذ `465`، المستخدم `info@albarakabaish.com` |

> خدمة البريد الافتراضية في Supabase مخصصة للتجربة وعدد رسائلها محدود جدًا، لذلك يلزم ربط بريد الجمعية (SMTP) قبل دعوة الفريق.

### 4) أول مدير نظام

1. Authentication → Users → **Invite user** ببريد مدير النظام في الجمعية.
2. من SQL Editor نفّذ (مرة واحدة):

```sql
insert into public.user_roles (user_id, role)
select id, 'admin' from auth.users where email = 'manager@albarakabaish.com';
```

3. يفتح المدير رابط الدعوة من بريده، يختار كلمة المرور، ثم يدعو بقية الفريق من صفحة **المستخدمون** داخل النظام ويحدد أدوارهم.

### 5) إعداد المحتوى من داخل النظام

من **الإعدادات**: بيانات التواصل ورقم واتساب (يُستخدم لزر «بلّغ عن فائض»)، الحسابات الاجتماعية، بيانات الحساب البنكي للتبرع، والأرقام السابقة لبدء النظام (تُضاف لأرقام الأثر في الموقع).
من **الصفحات**: مراجعة نصوص «عن الجمعية» و«الرؤية والرسالة» و«الأهداف» و«مجلس الإدارة» و«ركن التوعية» ثم نشرها.
ثم إضافة المبادرات والأخبار والشركاء وألبومات الصور.

---

## متغيرات البيئة للواجهتين

| المتغير | الموقع العام | النظام الإداري | الوصف |
|---|---|---|---|
| `VITE_DATA_MODE` | ✓ | ✓ | `supabase` للإنتاج، أو `demo` للعرض |
| `VITE_SUPABASE_URL` | ✓ | ✓ | رابط المشروع |
| `VITE_SUPABASE_ANON_KEY` | ✓ | ✓ | المفتاح العام (anon) فقط — **لا يوضع مفتاح service_role في الواجهات أبدًا** |
| `VITE_SITE_URL` | ✓ | ✓ | رابط الموقع العام |
| `VITE_ADMIN_URL` | ✓ | | رابط النظام (يظهر في تذييل الموقع «دخول فريق الجمعية») |
| `VITE_ROUTER` | ✓ | ✓ | `browser` (افتراضي مع ‎.htaccess) أو `hash` |

مفتاح `anon` آمن للنشر في الواجهات لأن الصلاحيات كلها في قاعدة البيانات، أما `service_role` فيبقى في أسرار GitHub ودالة Edge فقط.
