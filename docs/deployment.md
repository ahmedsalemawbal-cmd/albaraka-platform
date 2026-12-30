# النشر على Hostinger

الموقع العام والنظام الإداري **ملفات ثابتة** بعد البناء، فلا يحتاجان خادمًا خاصًا ولا قاعدة بيانات على Hostinger؛ تكفي خطة استضافة مواقع عادية.

| الموقع | الرابط المقترح | المجلد على Hostinger |
|---|---|---|
| الموقع العام | `https://albarakabaish.com` | `public_html/` |
| النظام الإداري | `https://system.albarakabaish.com` | مجلد النطاق الفرعي (مثلًا `public_html/system/`) |

## 1) تجهيز Hostinger

1. hPanel → **Domains → Subdomains**: أنشئ `system` واختر مجلده (افتراضيًا `public_html/system`).
2. hPanel → **SSL**: فعّل الشهادة المجانية للنطاق والنطاق الفرعي.
3. hPanel → **Files → FTP Accounts**: أنشئ حساب FTP (أو استخدم الحساب الرئيسي) واحفظ: الخادم، اسم المستخدم، كلمة المرور.
4. hPanel → **Emails**: أنشئ `info@albarakabaish.com` (يُستخدم لإرسال دعوات النظام عبر SMTP).

## 2) النشر الآلي من GitHub (موصى به)

بعد ضبط الأسرار والمتغيرات أدناه وتفعيل `DEPLOY_ENABLED=true`، كل تحديث على الفرع `main` يُبنى ويُرفع تلقائيًا (Actions → «النشر على Hostinger»)، ويمكن تشغيله يدويًا من نفس الصفحة. الرفع تزايدي: يُرفع الملف المتغير فقط.

### أسرار ومتغيرات GitHub

Settings → Secrets and variables → Actions:

**Variables (متغيرات غير سرية):**

| الاسم | مثال | الاستخدام |
|---|---|---|
| `DEPLOY_ENABLED` | `true` | تفعيل النشر الآلي |
| `SUPABASE_URL` | `https://xxxx.supabase.co` | البناء والنسخ الاحتياطي |
| `SUPABASE_ANON_KEY` | `eyJ...` | البناء (مفتاح عام) |
| `SUPABASE_PROJECT_REF` | `xxxx` | الترحيل ونشر الدوال |
| `SITE_URL` | `https://albarakabaish.com` | البناء |
| `ADMIN_URL` | `https://system.albarakabaish.com` | البناء |
| `ALLOWED_ORIGINS` | `https://albarakabaish.com,https://system.albarakabaish.com` | حماية دالة المستخدمين |
| `HOSTINGER_WEB_DIR` | `public_html/` | مجلد الموقع العام |
| `HOSTINGER_ADMIN_DIR` | `public_html/system/` | مجلد النظام |
| `HOSTINGER_FTP_PROTOCOL` | `ftps` | اجعله `ftp` إن لم يدعم الخادم TLS |

**Secrets (أسرار):**

| الاسم | الاستخدام |
|---|---|
| `HOSTINGER_FTP_SERVER`، `HOSTINGER_FTP_USERNAME`، `HOSTINGER_FTP_PASSWORD` | الرفع إلى Hostinger |
| `SUPABASE_ACCESS_TOKEN` | من supabase.com → Account → Access Tokens (للترحيل ونشر الدوال) |
| `SUPABASE_DB_PASSWORD` | كلمة مرور قاعدة البيانات (للترحيل) |

متغيرات النسخ الاحتياطي موضحة في [docs/backup-restore.md](backup-restore.md).

> يُستحسن إنشاء Environment باسم `production` في إعدادات المستودع وتفعيل «Required reviewers» ليعتمد مسؤول الجمعية كل نشر أو ترحيل قبل تنفيذه.

## 3) النشر اليدوي (بديل)

```bash
# على جهاز المطوّر بعد ضبط ملفات .env.production للتطبيقين
pnpm install
pnpm build
```

ثم ارفع محتويات `apps/web/dist/` إلى `public_html/` ومحتويات `apps/admin/dist/` إلى مجلد النطاق الفرعي عبر File Manager أو FTP. **تأكد من رفع ملف `.htaccess`** (ملف مخفي) لأنه يوجّه الروابط للتطبيق ويفرض HTTPS.

## 4) بعد أول نشر

- افتح `https://albarakabaish.com` وتأكد من ظهور الصفحة الرئيسية ثم صفحة داخلية مثل `/initiatives` بعد تحديث المتصفح (يتحقق من عمل ‎.htaccess).
- افتح `https://system.albarakabaish.com` وسجّل الدخول بحساب مدير النظام.
- أرسل نموذجًا تجريبيًا من صفحة التطوع وتأكد من ظهوره في النظام (المتطوعون → بانتظار الاعتماد).

## ترتيب التحديثات اللاحقة

1. التغييرات التي تشمل قاعدة البيانات (ملف جديد في `supabase/migrations`): شغّل «ترحيل قاعدة البيانات» أولًا.
2. ثم يُنشر الموقع والنظام تلقائيًا مع الدفع إلى `main`.
