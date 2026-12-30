/**
 * حالات اختبار الأمان والمنطق في قاعدة البيانات.
 */
import { anon, as, assert, assertEqual, count, expectFailure, test, user, USERS } from './lib.ts';

// -----------------------------------------------------------------------------
// العزل والحماية العامة
// -----------------------------------------------------------------------------
test('كل جداول public مفعّل عليها RLS', async ({ pool }) => {
  const { rows } = await pool.query(`
    select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity`);
  assertEqual(rows.length, 0, `جداول بدون RLS: ${rows.map((r) => r.relname).join(', ')}`);
});

test('كل العروض (views) تعمل بصلاحيات المستعلم security_invoker', async ({ pool }) => {
  const { rows } = await pool.query(`
    select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'v'
      and not coalesce(c.reloptions @> array['security_invoker=true'], false)`);
  assertEqual(rows.length, 0, `عروض بدون security_invoker: ${rows.map((r) => r.relname).join(', ')}`);
});

test('الزائر (anon) لا يقرأ أي جدول أو عرض مباشرة', async ({ pool }) => {
  const { rows: relations } = await pool.query(`
    select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'v')`);
  await as(pool, anon, async (c) => {
    for (const r of relations) {
      const n = await count(c, `select count(*) from public.${r.relname}`);
      assertEqual(n, 0, `anon قرأ من ${r.relname}`);
    }
  });
});

test('الزائر لا يستطيع الإضافة مباشرة في جدول المتطوعين', async ({ pool }) => {
  await as(pool, anon, async (c) => {
    await expectFailure(c, `insert into public.volunteers (full_name, phone) values ('اختبار', '0500000000')`, [],
      /row-level security|permission denied/, 'إضافة anon');
  });
});

test('دوال لوحة التحكم غير متاحة للزائر', async ({ pool }) => {
  await as(pool, anon, async (c) => {
    await expectFailure(c, `select public.dashboard_summary()`, [], /permission denied/, 'dashboard_summary');
    await expectFailure(c, `select public.my_access()`, [], /permission denied/, 'my_access');
    await expectFailure(c, `select public.global_search('أسرة')`, [], /permission denied/, 'global_search');
  });
});

// -----------------------------------------------------------------------------
// واجهة الموقع العام
// -----------------------------------------------------------------------------
test('الموقع العام: الصفحة الرئيسية تُرجع الإحصاءات والمبادرات المنشورة فقط', async ({ pool }) => {
  await as(pool, anon, async (c) => {
    const { rows } = await c.query(`select public.public_home() as home`);
    const home = rows[0].home;
    assert(Number(home.stats.meals_saved) > 12500, 'إحصاء الوجبات يشمل الأساس + المسجل');
    assert(home.initiatives.length > 0, 'توجد مبادرات');
    assert(home.initiatives.every((i: Record<string, unknown>) => !('budget_amount' in i) && !('manager_id' in i)),
      'لا تظهر الحقول الداخلية للمبادرة');
    assert(home.partners.every((p: Record<string, unknown>) => !('phone' in p) && !('email' in p)), 'لا تظهر بيانات تواصل الشركاء');
    assert(home.news.length <= 3, 'آخر 3 أخبار');
  });
});

test('الموقع العام: المسودات وغير المنشور لا يظهر', async ({ pool }) => {
  await as(pool, anon, async (c) => {
    const { rows } = await c.query(`select public.public_news_list(null, 1, 50) as r`);
    const titles = rows[0].r.items.map((i: { title: string }) => i.title);
    assert(!titles.some((t: string) => t.startsWith('مسودة')), 'المسودة لا تظهر');
    const page = await c.query(`select public.public_page('board') as p`);
    assertEqual(page.rows[0].p, null, 'صفحة مجلس الإدارة غير منشورة');
    const missing = await c.query(`select public.public_initiative('not-exists') as i`);
    assertEqual(missing.rows[0].i, null, 'مبادرة غير موجودة');
  });
});

test('الموقع العام: تفاصيل المبادرة والخبر والألبوم', async ({ pool }) => {
  await as(pool, anon, async (c) => {
    const init = (await c.query(`select public.public_initiative('daily-surplus') as i`)).rows[0].i;
    assert(init && Number(init.meals_saved) > 0, 'المبادرة تعرض الوجبات المحفوظة');
    const list = (await c.query(`select public.public_news_list('news', 1, 2) as r`)).rows[0].r;
    assert(list.items.length <= 2 && Number(list.total) >= list.items.length, 'ترقيم الأخبار');
    const item = (await c.query(`select public.public_news_item($1) as n`, [list.items[0].slug])).rows[0].n;
    assert(item && typeof item.body === 'string', 'تفاصيل الخبر');
    const albums = (await c.query(`select public.public_albums() as a`)).rows[0].a;
    assert(albums.albums.length === 3, 'ثلاثة ألبومات');
    const album = (await c.query(`select public.public_album($1) as a`, [albums.albums[0].slug])).rows[0].a;
    assert(album.items.length > 0, 'صور الألبوم');
  });
});

test('نموذج التطوع: يسجل طلبًا بحالة pending ويوحّد رقم الجوال', async ({ pool }) => {
  await as(pool, anon, async (c) => {
    const r = await c.query(`select public.submit_volunteer_application($1) as r`, [
      { full_name: 'متطوع جديد للاختبار', phone: '+966 55 123 4567', gender: 'male', skills: ['تصوير'], availability: 'weekends' },
    ]);
    assertEqual(r.rows[0].r.ok, true, 'تم الإرسال');
    assertEqual(r.rows[0].r.duplicate, false, 'ليس مكررًا');
    const dup = await c.query(`select public.submit_volunteer_application($1) as r`, [
      { full_name: 'متطوع جديد للاختبار', phone: '0551234567' },
    ]);
    assertEqual(dup.rows[0].r.duplicate, true, 'اكتشاف التكرار بنفس الرقم بعد التوحيد');
  });
  // التحقق بصلاحية مسؤول
  await as(pool, user('volunteers'), async (c) => {
    const n = await count(c, `select count(*) from public.volunteers where status = 'pending' and source = 'website'`);
    assert(n >= 4, 'منسق التطوع يرى طلبات الموقع');
  });
});

test('نموذج التطوع: يرفض الرقم غير الصحيح ويتجاهل حقل الاصطياد', async ({ pool }) => {
  await as(pool, anon, async (c) => {
    await expectFailure(c, `select public.submit_volunteer_application($1)`, [{ full_name: 'اسم كامل', phone: '12345' }],
      /رقم الجوال غير صحيح/, 'رقم خاطئ');
    const honeypot = await c.query(`select public.submit_volunteer_application($1) as r`, [
      { full_name: 'روبوت', phone: '0559999999', website: 'http://spam' },
    ]);
    assertEqual(honeypot.rows[0].r.ok, true, 'يُرجع نجاحًا وهميًا');
  });
  await as(pool, { role: 'service_role' }, async (c) => {
    assertEqual(await count(c, `select count(*) from public.volunteers where phone = '0559999999'`), 0, 'لم يُحفظ طلب الروبوت');
  });
});

test('النماذج العامة: حد المحاولات (5 في الساعة لكل عنوان)', async ({ pool }) => {
  await as(pool, anon, async (c) => {
    for (let i = 0; i < 5; i += 1) {
      await c.query(`select public.submit_contact_message($1)`, [{ name: 'زائر', phone: '0550000000', message: `رسالة رقم ${i}` }]);
    }
    await expectFailure(c, `select public.submit_contact_message($1)`, [{ name: 'زائر', phone: '0550000000', message: 'رسالة زائدة' }],
      /تجاوز عدد المحاولات/, 'الرسالة السادسة');
  });
});

test('نموذج الشراكة يُنشئ طلبًا جديدًا', async ({ pool }) => {
  await as(pool, anon, async (c) => {
    await c.query(`select public.submit_partnership_request($1)`, [
      { org_name: 'مطعم الاختبار', contact_name: 'المدير', phone: '0551112222', partner_type: 'restaurant', message: 'نرغب بالشراكة' },
    ]);
  });
});

// -----------------------------------------------------------------------------
// الأدوار والصلاحيات
// -----------------------------------------------------------------------------
test('المحاسب يقرأ المالية ولا يرى المستفيدين (حتى عبر العروض)', async ({ pool }) => {
  await as(pool, user('finance'), async (c) => {
    assert((await count(c, `select count(*) from public.revenues`)) > 0, 'يرى الإيرادات');
    assertEqual(await count(c, `select count(*) from public.beneficiaries`), 0, 'لا يرى المستفيدين');
    assertEqual(await count(c, `select count(*) from public.v_beneficiaries`), 0, 'ولا عبر العرض');
    assertEqual(await count(c, `select count(*) from public.benefit_records`), 0, 'ولا سجل الاستفادة');
  });
});

test('مسؤول العمليات يضيف استلامًا ولا يضيف إيرادًا', async ({ pool }) => {
  await as(pool, user('operations'), async (c) => {
    const r = await c.query(
      `insert into public.food_receipts (source_name, quantity, unit, estimated_meals) values ('متبرع', 10, 'kg', 30) returning receipt_no, created_by`);
    assert(/^REC-\d{4}-\d{4}$/.test(r.rows[0].receipt_no), 'رقم استلام تلقائي');
    assertEqual(r.rows[0].created_by, USERS.operations, 'منشئ السجل هو المستخدم الحالي');
    const cat = await c.query(`select id from public.finance_categories limit 1`);
    assertEqual(cat.rows.length, 0, 'لا يرى تصنيفات المالية');
    await expectFailure(c,
      `insert into public.revenues (category_id, amount) values ((select id from public.initiatives limit 1), 100)`, [],
      /row-level security|foreign key/, 'إضافة إيراد');
  });
});

test('الاطلاع (عضو المجلس) يقرأ ولا يعدّل', async ({ pool }) => {
  await as(pool, user('viewer'), async (c) => {
    assert((await count(c, `select count(*) from public.expenses`)) > 0, 'يقرأ المصروفات');
    const updated = await c.query(`update public.initiatives set title = title || ' معدل' returning id`);
    assertEqual(updated.rowCount, 0, 'التحديث لا يمس أي صف');
    assertEqual(await count(c, `select count(*) from public.beneficiaries`), 0, 'لا يرى المستفيدين');
  });
});

test('مصفوفة الصلاحيات في my_access تعكس الدور', async ({ pool }) => {
  await as(pool, user('media'), async (c) => {
    const access = (await c.query(`select public.my_access() as a`)).rows[0].a;
    assertEqual(access.roles[0], 'media', 'الدور');
    assertEqual(access.permissions.content.delete, true, 'حذف المحتوى');
    assertEqual(access.permissions.finance.read, false, 'لا يقرأ المالية');
    assertEqual(access.permissions.initiatives.update, true, 'يعدّل المبادرات');
    assertEqual(access.permissions.initiatives.delete, false, 'لا يحذف المبادرات');
  });
  await as(pool, user('admin'), async (c) => {
    const access = (await c.query(`select public.my_access() as a`)).rows[0].a;
    assert(Object.values(access.permissions).every((p) => (p as { delete: boolean }).delete), 'مدير النظام يملك كل شيء');
  });
});

test('الحساب الموقوف يفقد كل الصلاحيات فورًا', async ({ pool }) => {
  await as(pool, user('admin'), async (c) => {
    await c.query(`update public.profiles set is_active = false where id = $1`, [USERS.finance]);
    await c.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: USERS.finance, role: 'authenticated' })]);
    assertEqual(await count(c, `select count(*) from public.revenues`), 0, 'المستخدم الموقوف لا يرى شيئًا');
  });
});

test('لا يستطيع المستخدم إيقاف حسابه أو تغيير بريده', async ({ pool }) => {
  await as(pool, user('media'), async (c) => {
    await c.query(`update public.profiles set full_name = 'نورة' where id = $1`, [USERS.media]);
    await expectFailure(c, `update public.profiles set is_active = false where id = $1`, [USERS.media],
      /لا تملك صلاحية/, 'تعديل is_active');
  });
});

test('حماية الأدوار: لا يمنح admin إلا admin، ولا يُحذف آخر مدير نظام', async ({ pool }) => {
  await as(pool, user('manager'), async (c) => {
    await expectFailure(c, `insert into public.user_roles (user_id, role) values ($1, 'finance')`, [USERS.media],
      /row-level security/, 'المدير التنفيذي لا يدير الأدوار');
  });
  await as(pool, user('admin'), async (c) => {
    await c.query(`insert into public.user_roles (user_id, role) values ($1, 'viewer')`, [USERS.media]);
    await expectFailure(c, `delete from public.user_roles where user_id = $1 and role = 'admin'`, [USERS.admin],
      /آخر مدير نظام/, 'حذف آخر admin');
  });
});

test('ضبط الأدوار دفعة واحدة: يستبدل الأدوار ويحمي دور مدير النظام وآخر مدير نشط', async ({ pool }) => {
  await as(pool, user('admin'), async (c) => {
    await c.query(`select public.set_user_roles($1, array['volunteers', 'viewer']::public.app_role[])`, [USERS.media]);
    const roles = await c.query(`select role::text from public.user_roles where user_id = $1 order by role`, [USERS.media]);
    assertEqual(roles.rows.map((r) => r.role).sort().join(','), 'viewer,volunteers', 'الأدوار استُبدلت بالكامل');
    await expectFailure(c, `select public.set_user_roles($1, array['manager']::public.app_role[])`, [USERS.admin],
      /حسابك/, 'مدير النظام لا يزيل دوره عن نفسه');
    await expectFailure(c, `update public.profiles set is_active = false where id = $1`, [USERS.admin],
      /آخر مدير نظام/, 'لا يوقف آخر مدير نظام نشط');
  });
  await as(pool, user('manager'), async (c) => {
    await expectFailure(c, `select public.set_user_roles($1, array['viewer']::public.app_role[])`, [USERS.media],
      /صلاحية إدارة المستخدمين/, 'المدير التنفيذي لا يدير الأدوار');
  });
  await as(pool, anon, async (c) => {
    await expectFailure(c, `select public.set_user_roles($1, array['admin']::public.app_role[])`, [USERS.media],
      /permission denied/, 'الزائر لا يصل للدالة');
  });
});

test('مصفوفة الصلاحيات يعدّلها مدير النظام فقط', async ({ pool }) => {
  await as(pool, user('manager'), async (c) => {
    const r = await c.query(`update public.role_permissions set can_delete = true where role = 'viewer' returning role`);
    assertEqual(r.rowCount, 0, 'المدير التنفيذي لا يعدّل المصفوفة');
  });
  await as(pool, user('admin'), async (c) => {
    const r = await c.query(`update public.role_permissions set can_create = true where role = 'viewer' and module = 'food' returning role`);
    assertEqual(r.rowCount, 1, 'مدير النظام يعدّل المصفوفة');
  });
});

// -----------------------------------------------------------------------------
// منطق الأعمال
// -----------------------------------------------------------------------------
test('فصل المهام: المحاسب لا يعتمد المصروف، والمدير التنفيذي يعتمده', async ({ pool }) => {
  await as(pool, user('finance'), async (c) => {
    const cat = (await c.query(`select id from public.finance_categories where kind = 'expense' limit 1`)).rows[0].id;
    const r = await c.query(
      `insert into public.expenses (category_id, amount, payee, approval_status) values ($1, 500, 'مورد', 'approved') returning id, approval_status`,
      [cat]);
    assertEqual(r.rows[0].approval_status, 'pending', 'المصروف يدخل معلقًا مهما طُلب');
    await expectFailure(c, `update public.expenses set approval_status = 'approved' where id = $1`, [r.rows[0].id],
      /اعتماد المصروفات/, 'اعتماد المحاسب');
  });
  await as(pool, user('manager'), async (c) => {
    const id = (await c.query(`select id from public.expenses where approval_status = 'pending' limit 1`)).rows[0].id;
    const r = await c.query(`update public.expenses set approval_status = 'approved' where id = $1 returning approved_by, approved_at`, [id]);
    assertEqual(r.rows[0].approved_by, USERS.manager, 'المعتمِد مسجل');
    assert(r.rows[0].approved_at, 'وقت الاعتماد مسجل');
  });
});

test('تعديل مبلغ مصروف معتمد يعيده للمراجعة', async ({ pool }) => {
  await as(pool, user('finance'), async (c) => {
    const id = (await c.query(`select id from public.expenses where approval_status = 'approved' limit 1`)).rows[0].id;
    const r = await c.query(`update public.expenses set amount = amount + 1 where id = $1 returning approval_status, approved_by`, [id]);
    assertEqual(r.rows[0].approval_status, 'pending', 'عاد للمراجعة');
    assertEqual(r.rows[0].approved_by, null, 'أُزيل المعتمِد');
  });
});

test('اكتمال التوزيع يغيّر حالة الاستلام إلى موزع', async ({ pool }) => {
  await as(pool, user('operations'), async (c) => {
    const receipt = (await c.query(
      `insert into public.food_receipts (source_name, quantity, unit, estimated_meals) values ('اختبار', 5, 'kg', 15) returning id`)).rows[0].id;
    await c.query(`insert into public.food_distributions (receipt_id, meals_count, status) values ($1, 15, 'completed')`, [receipt]);
    const status = (await c.query(`select status from public.food_receipts where id = $1`, [receipt])).rows[0].status;
    assertEqual(status, 'distributed', 'حالة الاستلام');
  });
});

test('المهام: يراها المكلَّف حتى بدون صلاحية الشؤون الإدارية، ولا يراها غيره', async ({ pool }) => {
  await as(pool, user('operations'), async (c) => {
    const n = await count(c, `select count(*) from public.tasks`);
    const mine = await count(c, `select count(*) from public.tasks where assignee_id = $1`, [USERS.operations]);
    assert(n > 0 && n === mine, 'يرى مهامه فقط');
    const r = await c.query(`update public.tasks set status = 'done' where assignee_id = $1 returning completed_at`, [USERS.operations]);
    assert(r.rows.every((row) => row.completed_at), 'تسجيل وقت الإنجاز');
  });
  await as(pool, user('finance'), async (c) => {
    const others = await count(c, `select count(*) from public.tasks where assignee_id <> $1 or assignee_id is null`, [USERS.finance]);
    assertEqual(others, 0, 'لا يرى مهام غيره');
  });
});

test('الأرشيف السري للمدير التنفيذي ومدير النظام فقط، ومرفقاته كذلك', async ({ pool }) => {
  let secretId = '';
  await as(pool, user('manager'), async (c) => {
    secretId = (await c.query(`select id from public.archive_documents where confidentiality = 'confidential'`)).rows[0].id;
    await c.query(
      `insert into public.attachments (entity_type, entity_id, storage_path, file_name) values ('archive_documents', $1, $2, 'lease.pdf')`,
      [secretId, `archive_documents/${secretId}/x-lease.pdf`]);
    assertEqual(await count(c, `select count(*) from public.attachments where entity_id = $1`, [secretId]), 1, 'المدير يرى المرفق');
  });
  await as(pool, user('governance'), async (c) => {
    assertEqual(await count(c, `select count(*) from public.archive_documents where confidentiality = 'confidential'`), 0,
      'الحوكمة لا ترى السري');
    assert((await count(c, `select count(*) from public.archive_documents`)) > 0, 'وترى العادي');
  });
});

test('المرفقات والتخزين يتبعان صلاحية الوحدة من مسار الملف', async ({ pool }) => {
  await as(pool, user('operations'), async (c) => {
    const receipt = (await c.query(`select id from public.food_receipts limit 1`)).rows[0].id;
    await c.query(
      `insert into storage.objects (bucket_id, name, owner_id) values ('attachments', $1, $2)`,
      [`food_receipts/${receipt}/abc-photo.jpg`, USERS.operations]);
    await c.query(
      `insert into public.attachments (entity_type, entity_id, storage_path, file_name) values ('food_receipts', $1, $2, 'photo.jpg')`,
      [receipt, `food_receipts/${receipt}/abc-photo.jpg`]);
    await expectFailure(c,
      `insert into storage.objects (bucket_id, name) values ('attachments', 'revenues/00000000-0000-4000-8000-000000000000/x.pdf')`, [],
      /row-level security/, 'رفع مستند مالي');
    await expectFailure(c,
      `insert into public.attachments (entity_type, entity_id, storage_path, file_name) values ('food_receipts', $1, 'wrong/path.jpg', 'x')`,
      [receipt], /لا يطابق|row-level security/, 'مسار لا يطابق السجل');
  });
  await as(pool, user('finance'), async (c) => {
    assertEqual(await count(c, `select count(*) from storage.objects where bucket_id = 'attachments'`), 0,
      'المحاسب لا يرى مرفقات حفظ النعمة');
  });
});

test('سجل العمليات يوثق التعديل مع الفاعل والحقول المتغيرة', async ({ pool }) => {
  await as(pool, user('operations'), async (c) => {
    const id = (await c.query(`select id from public.food_sources limit 1`)).rows[0].id;
    await c.query(`update public.food_sources set notes = 'ملاحظة اختبار' where id = $1`, [id]);
  });
  await as(pool, user('admin'), async (c) => {
    const id = (await c.query(`select id from public.food_sources limit 1`)).rows[0].id;
    await c.query(`update public.food_sources set notes = 'ملاحظة اختبار' where id = $1`, [id]);
    const log = await c.query(
      `select actor_id, changed_fields from public.audit_log where table_name = 'food_sources' and record_id = $1 order by id desc limit 1`,
      [id]);
    assertEqual(log.rows[0].actor_id, USERS.admin, 'الفاعل');
    assert(log.rows[0].changed_fields.includes('notes'), 'الحقول المتغيرة');
  });
  await as(pool, user('manager'), async (c) => {
    const before = await count(c, `select count(*) from public.audit_log`);
    assert(before > 0, 'المدير التنفيذي يقرأ السجل');
    const deleted = await c.query(`delete from public.audit_log returning id`);
    const updated = await c.query(`update public.audit_log set action = 'DELETE' returning id`);
    assertEqual((deleted.rowCount ?? 0) + (updated.rowCount ?? 0), 0, 'السجل غير قابل للحذف أو التعديل');
  });
});

test('الموعد المتكرر يُنشئ الموعد التالي عند التسليم', async ({ pool }) => {
  await as(pool, user('governance'), async (c) => {
    const d = (await c.query(`select id, title, due_date from public.compliance_deadlines where recurrence = 'quarterly' and status = 'pending' limit 1`)).rows[0];
    await c.query(`update public.compliance_deadlines set status = 'submitted' where id = $1`, [d.id]);
    const next = await count(c,
      `select count(*) from public.compliance_deadlines where title = $1 and due_date = $2::date + interval '3 months'`,
      [d.title, d.due_date]);
    assertEqual(next, 1, 'الموعد التالي');
  });
});

test('لوحة المؤشرات تُظهر لكل دور أقسامه فقط', async ({ pool }) => {
  await as(pool, user('finance'), async (c) => {
    const s = (await c.query(`select public.dashboard_summary() as s`)).rows[0].s;
    assert(s.finance && Number(s.finance.revenue_year) > 0, 'قسم المالية');
    assert(!('beneficiaries' in s) && !('food' in s), 'لا أقسام لا يملك صلاحيتها');
  });
  await as(pool, user('admin'), async (c) => {
    const s = (await c.query(`select public.dashboard_summary() as s`)).rows[0].s;
    for (const key of ['initiatives', 'volunteers', 'beneficiaries', 'food', 'finance', 'partners', 'governance', 'tasks', 'inbox']) {
      assert(key in s, `مدير النظام يرى ${key}`);
    }
    assert(Number(s.food.meals_saved_month) > 0, 'وجبات هذا الشهر');
    assert('meals_saved_prev_period' in s.food && 'meals_distributed_prev_period' in s.food, 'مقارنة بالفترة المقابلة');
    const sources = s.food.sources_month as { type: string; meals: number }[];
    assert(Array.isArray(sources) && sources.length > 0, 'مصادر الفائض هذا الشهر');
    const sourcesTotal = sources.reduce((sum, x) => sum + Number(x.meals), 0);
    assertEqual(sourcesTotal, Number(s.food.meals_saved_month), 'مجموع المصادر = وجبات الشهر');
    sources.forEach((x, i) => assert(i === 0 || Number(sources[i - 1]?.meals) >= Number(x.meals), 'المصادر مرتبة تنازليًا'));
    const series = (await c.query(`select public.dashboard_series(6) as s`)).rows[0].s;
    assertEqual(series.length, 6, 'ستة أشهر');
  });
});

test('تقرير الفترة يحترم الصلاحيات ويرفض التواريخ المعكوسة', async ({ pool }) => {
  await as(pool, user('viewer'), async (c) => {
    const r = (await c.query(`select public.report_period(current_date - 90, current_date) as r`)).rows[0].r;
    assert(r.finance && r.food, 'أقسام مسموحة');
    assert(!('beneficiaries' in r), 'بدون المستفيدين');
    await expectFailure(c, `select public.report_period(current_date, current_date - 1)`, [], /قبل تاريخ البداية/, 'تواريخ معكوسة');
  });
  await as(pool, user('media'), async (c) => {
    await expectFailure(c, `select public.report_period(null, null)`, [], /صلاحية التقارير/, 'بدون صلاحية التقارير');
  });
});

test('البحث الشامل يُرجع فقط ما يحق للمستخدم رؤيته', async ({ pool }) => {
  await as(pool, user('admin'), async (c) => {
    const r = (await c.query(`select public.global_search('أسرة') as r`)).rows[0].r;
    assert(r.some((x: { type: string }) => x.type === 'beneficiaries'), 'مدير النظام يجد المستفيدين');
  });
  await as(pool, user('finance'), async (c) => {
    const r = (await c.query(`select public.global_search('أسرة') as r`)).rows[0].r;
    assert(!r.some((x: { type: string }) => x.type === 'beneficiaries'), 'المحاسب لا يجد المستفيدين');
  });
});

test('الروابط المختصرة تُولد من العنوان العربي ولا تتكرر', async ({ pool }) => {
  await as(pool, user('media'), async (c) => {
    const a = (await c.query(`insert into public.news (title) values ('خبر جديد: افتتاح المقر') returning slug`)).rows[0].slug;
    const b = (await c.query(`insert into public.news (title) values ('خبر جديد: افتتاح المقر') returning slug`)).rows[0].slug;
    assertEqual(a, 'خبر-جديد-افتتاح-المقر', 'الرابط العربي');
    assert(b !== a && b.startsWith(a), 'رابط فريد للمكرر');
  });
});
