# النسخ الاحتياطي والاستعادة

## الخلاصة

| ماذا | متى | أين | مدة الاحتفاظ |
|---|---|---|---|
| قاعدة البيانات كاملة (البيانات + البنية + حسابات الدخول) | يوميًا 2:17 فجرًا | تخزين خارجي تملكه الجمعية، مشفرة | 35 يومًا للنسخ اليومية، و13 شهرًا لنسخة أول كل شهر |
| الملفات (الصور العامة + المرفقات الخاصة) | أسبوعيًا (الجمعة) وعند الطلب | نفس التخزين، كل ملف مشفر | دائمًا (تزايدية، ولا يُحذف منها ما حُذف من النظام) |
| اختبار استعادة آلي | شهريًا (اليوم 3) وعند الطلب | داخل GitHub Actions | — |

- **التشفير:** كل نسخة تُشفّر قبل خروجها بأداة [age](https://age-encryption.org) بمفتاح الجمعية العام. لا يستطيع فتحها حتى مزود التخزين أو GitHub أو المطوّر؛ فقط من يملك **المفتاح الخاص** للجمعية.
- **الملكية:** حساب التخزين ومفتاح التشفير باسم الجمعية، والنسخ تعمل من مستودع الجمعية على GitHub.
- **التنبيه:** أي نسخة أو اختبار يفشل يصل إشعاره بالبريد لمالك المستودع (إشعارات GitHub Actions).

### ما توفره Supabase نفسها

- خطة **Pro**: نسخ يومية تلقائية يُحتفظ بها 7 أيام، وتُستعاد من لوحة التحكم (Database → Backups).
- الخطة **المجانية**: لا تشمل نسخًا تلقائية، لذلك نسخ الجمعية الخارجية أساسية فيها.
- نسخ Supabase التلقائية **لا تشمل ملفات التخزين** (الصور والمرفقات)، ونسخنا الأسبوعية تغطيها.

نسخ الجمعية الخارجية تعمل في الحالتين، وتضيف مدة احتفاظ أطول ونسخة خارج Supabase بالكامل.

---

## الإعداد (مرة واحدة)

### 1) مفتاح التشفير

على جهاز موثوق لدى الجمعية:

```bash
age-keygen -o albaraka-backup.key
# يطبع المفتاح العام: age1....
```

- **المفتاح العام** (`age1...`): يوضع في متغير GitHub `BACKUP_AGE_RECIPIENT`.
- **الملف الخاص** `albaraka-backup.key`: يُحفظ في مدير كلمات مرور الجمعية **ونسخة ورقية أو على وسيط خارجي في مكان آمن**. فقدانه يعني تعذّر فتح النسخ. يوضع محتواه أيضًا في سر GitHub `BACKUP_AGE_IDENTITY` ليتمكن اختبار الاستعادة الشهري من العمل (يمكن الاستغناء عنه إن فضّلت الجمعية إبقاءه خارج GitHub تمامًا، مع إجراء اختبار الاستعادة يدويًا).

### 2) التخزين الخارجي

أي خدمة متوافقة مع S3. الخيار الاقتصادي: **Cloudflare R2** (مساحة مجانية سخية ولا رسوم على التنزيل) أو **Backblaze B2**.

1. أنشئ حاوية خاصة (Private) باسم مثل `albaraka-backups`.
2. أنشئ مفتاح وصول مقيّدًا على هذه الحاوية فقط (قراءة وكتابة).

### 3) متغيرات وأسرار GitHub

Settings → Secrets and variables → Actions، ويُستحسن وضعها في Environment باسم `backups`:

| النوع | الاسم | القيمة |
|---|---|---|
| Variable | `BACKUP_ENABLED` | `true` |
| Variable | `BACKUP_AGE_RECIPIENT` | المفتاح العام `age1...` |
| Variable | `BACKUP_S3_BUCKET` | `albaraka-backups` |
| Variable | `BACKUP_S3_PREFIX` | `albaraka` |
| Variable | `BACKUP_S3_ENDPOINT` | لـ R2: `https://<ACCOUNT_ID>.r2.cloudflarestorage.com` (يُترك فارغًا مع AWS) |
| Variable | `BACKUP_S3_REGION` | `auto` لـ R2، أو منطقة AWS |
| Variable | `SUPABASE_URL` | رابط المشروع |
| Secret | `SUPABASE_DB_URL` | رابط **Session pooler** من Supabase (Connect → Session pooler، المنفذ 5432) مع كلمة المرور |
| Secret | `SUPABASE_SERVICE_ROLE_KEY` | مفتاح الخدمة (لقراءة الملفات الخاصة أثناء النسخ) |
| Secret | `BACKUP_S3_ACCESS_KEY_ID` / `BACKUP_S3_SECRET_ACCESS_KEY` | مفتاح الوصول للحاوية |
| Secret | `BACKUP_AGE_IDENTITY` | محتوى ملف المفتاح الخاص (لاختبار الاستعادة) |

> يُستخدم رابط Session pooler لأن الاتصال المباشر في Supabase يعمل عبر IPv6 فقط، وخوادم GitHub لا تدعمه.

### 4) أول تشغيل

من تبويب Actions شغّل يدويًا بالترتيب: «نسخة احتياطية يومية لقاعدة البيانات» ← «نسخة احتياطية أسبوعية للملفات» ← «اختبار استعادة النسخ الاحتياطية»، وتأكد أن الثلاثة نجحت.

---

## شكل النسخ في التخزين

```
albaraka/
  db/
    daily/db-2027-01-15T231700Z.tar.gz.age     ← نسخة يومية
    monthly/db-2027-02-01T231700Z.tar.gz.age   ← نسخة أول الشهر
    latest.json                                ← وصف آخر نسخة (الوقت، عدد الجداول، الحجم)
  storage/
    objects/attachments/expense/<id>/invoice.pdf.age
    objects/public-media/news/2027/cover.webp.age
    manifest.json                              ← الحالة الحالية لكل الملفات
    snapshots/20270115T004100Z.json            ← قائمة الملفات كما كانت يوم النسخ
```

داخل كل نسخة قاعدة بيانات (بعد فك التشفير): `roles.sql` و `schema.sql` و `data.sql` وعدد صفوف كل جدول `row-counts.tsv` وبصمات `SHA256SUMS` للتحقق من سلامة الملفات.

---

## الاستعادة

> الاستعادة تكون إلى **مشروع Supabase جديد وفارغ**، ثم يُوجَّه الموقع والنظام إليه. لا تُستعاد نسخة فوق المشروع العامل.

### استعادة قاعدة البيانات

```bash
# 1) أنشئ مشروع Supabase جديدًا (بدون تطبيق الترحيلات)، وخذ رابط Session pooler له
# 2) من نسخة المستودع على جهاز يتوفر فيه age و psql و aws:
export BACKUP_AGE_IDENTITY_FILE=~/albaraka-backup.key
export BACKUP_S3_BUCKET=albaraka-backups BACKUP_S3_ENDPOINT=... AWS_ACCESS_KEY_ID=... AWS_SECRET_ACCESS_KEY=... AWS_DEFAULT_REGION=auto
export TARGET_DB_URL='postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres'

# تحقق من سلامة نسخة دون استعادة:
./scripts/backup/restore-db.sh s3://albaraka-backups/albaraka/db/daily/db-2027-01-15T231700Z.tar.gz.age --verify-only

# الاستعادة الفعلية:
./scripts/backup/restore-db.sh s3://albaraka-backups/albaraka/db/daily/db-2027-01-15T231700Z.tar.gz.age
```

السكربت يفك التشفير، يتحقق من البصمات، يستعيد كل شيء **في معاملة واحدة** (إما تنجح كاملة أو لا يتغير شيء)، يعيد تطبيق مشغّلات الدخول وسياسات التخزين، ثم يقارن عدد الصفوف في كل جدول بما في النسخة ويطبع أي فرق.

### استعادة الملفات

```bash
export SUPABASE_URL=https://<new-ref>.supabase.co SUPABASE_SERVICE_ROLE_KEY=...
pnpm restore:storage -- --dry-run                       # عرض ما سيُستعاد
pnpm restore:storage                                     # آخر حالة
pnpm restore:storage -- --snapshot 20270115T004100Z      # الحالة كما كانت في تاريخ محدد
pnpm restore:storage -- --only attachments               # المرفقات فقط
```

### بعد الاستعادة

1. نشر الدالة وضبط النطاقات: `supabase functions deploy admin-users` و `supabase secrets set ALLOWED_ORIGINS=...`.
2. إعدادات الدخول والبريد كما في [docs/setup.md](setup.md#3-إعدادات-الدخول-authentication).
3. تحديث `SUPABASE_URL` و `SUPABASE_ANON_KEY` و `SUPABASE_PROJECT_REF` في GitHub، ثم تشغيل النشر.
4. حسابات الفريق وكلمات مرورهم مستعادة كما هي، فيدخلون مباشرة.

### استرجاع سجل حُذف بالخطأ (بدون استعادة كاملة)

1. استعد النسخة المناسبة إلى مشروع Supabase مؤقت (أو قاعدة Postgres مؤقتة).
2. انسخ السجل المطلوب منه وأعد إدخاله في المشروع العامل من SQL Editor.
3. احذف المشروع المؤقت.

---

## اختبار الاستعادة

- **آليًا كل شهر:** يشغّل GitHub Actions نسخة Supabase فارغة، ويستعيد فيها آخر نسخة، ويطابق عدد الصفوف لكل جدول. النتيجة في Actions → «اختبار استعادة النسخ الاحتياطية».
- **في كل تحديث للكود:** اختبار شامل (`pnpm test:backup`) ينشئ قاعدة بالبيانات التجريبية، ينسخها ويشفّرها، ثم يستعيدها في قاعدة جديدة ويتحقق من الصفوف ومن عمل مشغّلات الدخول وسياسات التخزين.
- **قبل الاستلام النهائي:** استعادة كاملة يدوية إلى مشروع مؤقت بحضور ممثل الجمعية، وتوثيق نتيجتها في [قائمة الاستلام](acceptance-checklist.md).
