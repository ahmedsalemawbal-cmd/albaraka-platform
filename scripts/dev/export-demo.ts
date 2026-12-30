/**
 * يصدّر بيانات وضع العرض التجريبي (Demo) من قاعدة حقيقية بعد تطبيق الترحيلات و seed.sql،
 * فتكون أرقام العرض ناتجة عن نفس دوال قاعدة البيانات التي ستعمل في الإنتاج.
 *
 *   pnpm tsx scripts/dev/export-demo.ts
 *
 * المخرجات:
 *   apps/admin/src/demo/demo-data.json   بيانات النظام الداخلي
 *   apps/web/src/demo/demo-data.json     بيانات الموقع العام
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type pg from 'pg';
import { as, createTestDatabase, repoRoot, USERS } from '../../supabase/tests/lib.ts';

const db = await createTestDatabase({ name: 'albaraka_demo_export', seed: true });

async function rpc(client: pg.PoolClient, sql: string, params: unknown[] = []) {
  const { rows } = await client.query(sql, params);
  return (rows[0] as Record<string, unknown> | undefined)?.r ?? null;
}

try {
  // ------------------------------------------------------------------ النظام الداخلي
  const { rows: rels } = await db.pool.query<{ relname: string; relkind: string }>(`
    select c.relname, c.relkind from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'v') order by c.relname`);
  const names = new Set(rels.map((r) => r.relname));

  const tables: Record<string, unknown[]> = {};
  for (const r of rels) {
    if (r.relkind === 'v') continue;
    // إذا كان للجدول عرض v_<الجدول> نصدّر العرض لأنه يحتوي كل الأعمدة + الحقول المحسوبة
    const source = r.relname === 'profiles' ? 'v_users' : names.has(`v_${r.relname}`) ? `v_${r.relname}` : r.relname;
    const order = r.relname === 'audit_log' ? 'order by id desc limit 300' : '';
    const { rows } = await db.pool.query(`select * from public.${source} ${order}`);
    tables[r.relname] = rows;
  }

  const perUser: Record<string, Record<string, unknown>> = {};
  for (const [key, id] of Object.entries(USERS)) {
    perUser[id] = await as(db.pool, { role: 'authenticated', user: key }, async (c) => ({
      key,
      my_access: await rpc(c, `select public.my_access() as r`),
      dashboard_summary: await rpc(c, `select public.dashboard_summary() as r`),
      dashboard_series: await rpc(c, `select public.dashboard_series(12) as r`),
      report_period: (await rpc(c, `select public.has_permission('reports', 'read') as r`))
        ? {
            month: await rpc(c, `select public.report_period(date_trunc('month', current_date)::date, current_date) as r`),
            quarter: await rpc(c, `select public.report_period((current_date - interval '3 months')::date, current_date) as r`),
            year: await rpc(c, `select public.report_period(date_trunc('year', current_date)::date, current_date) as r`),
          }
        : null,
    }));
  }

  const adminDir = join(repoRoot, 'apps', 'admin', 'src', 'demo');
  const publicStats = await as(db.pool, { role: 'anon' }, (c) => rpc(c, `select public.public_stats() as r`));
  mkdirSync(adminDir, { recursive: true });
  writeFileSync(
    join(adminDir, 'demo-data.json'),
    JSON.stringify({ generatedAt: new Date().toISOString(), tables, users: perUser, publicStats }),
  );

  // ------------------------------------------------------------------ الموقع العام
  const site = await as(db.pool, { role: 'anon' }, async (c) => {
    const initiatives = (await rpc(c, `select public.public_initiatives() as r`)) as { slug: string }[];
    const newsList = (await rpc(c, `select public.public_news_list(null, 1, 50) as r`)) as { items: { slug: string }[] };
    const albums = (await rpc(c, `select public.public_albums() as r`)) as { albums: { slug: string }[] };
    const { rows: pages } = await db.pool.query<{ slug: string }>(`select slug from public.pages where is_published`);

    const initiativeDetails: Record<string, unknown> = {};
    for (const i of initiatives) initiativeDetails[i.slug] = await rpc(c, `select public.public_initiative($1) as r`, [i.slug]);
    const newsDetails: Record<string, unknown> = {};
    for (const n of newsList.items) newsDetails[n.slug] = await rpc(c, `select public.public_news_item($1) as r`, [n.slug]);
    const albumDetails: Record<string, unknown> = {};
    for (const a of albums.albums) albumDetails[a.slug] = await rpc(c, `select public.public_album($1) as r`, [a.slug]);
    const pageDetails: Record<string, unknown> = {};
    for (const p of pages) pageDetails[p.slug] = await rpc(c, `select public.public_page($1) as r`, [p.slug]);

    return {
      site: await rpc(c, `select public.public_site() as r`),
      home: await rpc(c, `select public.public_home() as r`),
      stats: await rpc(c, `select public.public_stats() as r`),
      initiatives,
      initiativeDetails,
      news: newsList.items,
      newsDetails,
      pages: pageDetails,
      publications: await rpc(c, `select public.public_publications() as r`),
      partners: await rpc(c, `select public.public_partners() as r`),
      albums,
      albumDetails,
    };
  });

  const webDir = join(repoRoot, 'apps', 'web', 'src', 'demo');
  mkdirSync(webDir, { recursive: true });
  writeFileSync(join(webDir, 'demo-data.json'), JSON.stringify({ generatedAt: new Date().toISOString(), ...site }));

  console.log(`✓ بيانات العرض: ${Object.keys(tables).length} جدولًا، ${Object.keys(perUser).length} مستخدمين، وبيانات الموقع العام`);
} finally {
  await db.drop();
}
