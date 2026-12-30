/**
 * تشغيل اختبارات قاعدة البيانات:
 *   pnpm test:db                 (يستخدم DATABASE_URL أو postgres://postgres:postgres@localhost:5432/postgres)
 *   pnpm test:db -- --keep       (يُبقي القاعدة المؤقتة للفحص اليدوي)
 */
import './cases.ts';
import { createTestDatabase, runAll } from './lib.ts';

const keep = process.argv.includes('--keep');

console.log('• إنشاء قاعدة مؤقتة وتطبيق الترحيلات والبيانات التجريبية...');
const started = Date.now();
const db = await createTestDatabase({ seed: true });
console.log(`• جاهزة (${db.name}) خلال ${Date.now() - started}ms\n`);

let ok = false;
try {
  ok = await runAll(db);
} finally {
  if (keep) {
    await db.pool.end();
    console.log(`\nأُبقيت القاعدة: ${db.name}`);
  } else {
    await db.drop();
  }
}

process.exit(ok ? 0 : 1);
