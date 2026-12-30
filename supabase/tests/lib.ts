/**
 * أدوات اختبار قاعدة البيانات على Postgres حقيقي.
 * تنشئ قاعدة مؤقتة، تحاكي بيئة Supabase، تطبق الترحيلات والبيانات التجريبية،
 * وتشغّل الاستعلامات بصلاحيات مستخدم محدد (anon / authenticated / service_role).
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

// نفس تمثيل PostgREST: التاريخ نص YYYY-MM-DD، والأرقام أرقام
pg.types.setTypeParser(1082, (value: string) => value);
pg.types.setTypeParser(1700, (value: string) => Number(value));
pg.types.setTypeParser(20, (value: string) => Number(value));

const here = dirname(fileURLToPath(import.meta.url));
export const repoRoot = join(here, '..', '..');
const migrationsDir = join(repoRoot, 'supabase', 'migrations');

export const USERS = {
  admin: 'a0000000-0000-4000-8000-000000000001',
  manager: 'a0000000-0000-4000-8000-000000000002',
  finance: 'a0000000-0000-4000-8000-000000000003',
  operations: 'a0000000-0000-4000-8000-000000000004',
  volunteers: 'a0000000-0000-4000-8000-000000000005',
  media: 'a0000000-0000-4000-8000-000000000006',
  governance: 'a0000000-0000-4000-8000-000000000007',
  viewer: 'a0000000-0000-4000-8000-000000000008',
} as const;

export type UserKey = keyof typeof USERS;

export interface TestDatabase {
  name: string;
  pool: pg.Pool;
  drop(): Promise<void>;
}

function adminUrl(): string {
  return process.env.DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/postgres';
}

export async function createTestDatabase(options: { seed?: boolean; name?: string } = {}): Promise<TestDatabase> {
  const name = options.name ?? `albaraka_test_${Date.now()}`;
  if (!/^[a-z0-9_]+$/.test(name)) throw new Error('اسم قاعدة غير صالح');

  const admin = new pg.Client({ connectionString: adminUrl() });
  await admin.connect();
  await admin.query(`drop database if exists ${name} with (force)`);
  await admin.query(`create database ${name}`);
  await admin.end();

  const url = new URL(adminUrl());
  url.pathname = `/${name}`;

  const bootstrap = new pg.Client({ connectionString: url.toString() });
  await bootstrap.connect();
  const stubs = readFileSync(join(here, 'supabase-stubs.sql'), 'utf8').replace('current_database_placeholder', name);
  await bootstrap.query(stubs);
  await bootstrap.end();

  // اتصالات جديدة لتطبيق search_path المحدد على القاعدة
  const pool = new pg.Pool({ connectionString: url.toString(), max: 4 });

  const files = readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();
  for (const file of files) {
    const sql = readFileSync(join(migrationsDir, file), 'utf8');
    try {
      await pool.query(`begin;\n${sql}\ncommit;`);
    } catch (error) {
      await pool.query('rollback').catch(() => undefined);
      throw new Error(`فشل الترحيل ${file}: ${(error as Error).message}`);
    }
  }

  if (options.seed) {
    const seed = readFileSync(join(repoRoot, 'supabase', 'seed.sql'), 'utf8');
    try {
      await pool.query(`begin;\n${seed}\ncommit;`);
    } catch (error) {
      await pool.query('rollback').catch(() => undefined);
      throw new Error(`فشل seed.sql: ${(error as Error).message}`);
    }
  }

  return {
    name,
    pool,
    async drop() {
      await pool.end();
      const c = new pg.Client({ connectionString: adminUrl() });
      await c.connect();
      await c.query(`drop database if exists ${name} with (force)`);
      await c.end();
    },
  };
}

export type Actor = { role: 'anon' } | { role: 'service_role' } | { role: 'authenticated'; user: UserKey | string };

/** يشغّل دالة داخل معاملة بصلاحيات الممثل المحدد، ثم يتراجع عن كل التغييرات. */
export async function as<T>(pool: pg.Pool, actor: Actor, fn: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('begin');
    const sub =
      actor.role === 'authenticated' ? ((USERS as Record<string, string>)[actor.user] ?? actor.user) : undefined;
    await client.query(`select set_config('request.jwt.claims', $1, true)`, [
      JSON.stringify(sub ? { sub, role: actor.role } : { role: actor.role }),
    ]);
    await client.query(
      `select set_config('request.headers', $1, true)`,
      [JSON.stringify({ 'x-forwarded-for': '203.0.113.10' })],
    );
    await client.query(`set local role ${actor.role}`);
    return await fn(client);
  } finally {
    await client.query('rollback').catch(() => undefined);
    client.release();
  }
}

export const anon: Actor = { role: 'anon' };
export const user = (key: UserKey | string): Actor => ({ role: 'authenticated', user: key });

// -----------------------------------------------------------------------------
// تسجيل وتشغيل الحالات
// -----------------------------------------------------------------------------
type Case = { name: string; fn: (db: TestDatabase) => Promise<void> };
const cases: Case[] = [];

export function test(name: string, fn: (db: TestDatabase) => Promise<void>): void {
  cases.push({ name, fn });
}

export class AssertionError extends Error {}

export function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new AssertionError(message);
}

export function assertEqual<T>(actual: T, expected: T, message: string): void {
  if (actual !== expected) {
    throw new AssertionError(`${message} (المتوقع: ${String(expected)}، الفعلي: ${String(actual)})`);
  }
}

export async function assertRejects(promise: Promise<unknown>, pattern: RegExp, message: string): Promise<void> {
  try {
    await promise;
  } catch (error) {
    const text = (error as Error).message;
    if (!pattern.test(text)) {
      throw new AssertionError(`${message}: الخطأ لا يطابق ${pattern} → ${text}`);
    }
    return;
  }
  throw new AssertionError(`${message}: كان متوقعًا أن يفشل`);
}

/** يتحقق من فشل استعلام داخل معاملة باستخدام savepoint حتى لا تنكسر المعاملة. */
export async function expectFailure(
  client: pg.PoolClient,
  sql: string,
  params: unknown[],
  pattern: RegExp,
  message: string,
): Promise<void> {
  await client.query('savepoint expect_failure');
  try {
    await client.query(sql, params);
  } catch (error) {
    await client.query('rollback to savepoint expect_failure');
    const text = (error as Error).message;
    if (!pattern.test(text)) {
      throw new AssertionError(`${message}: الخطأ لا يطابق ${pattern} → ${text}`);
    }
    return;
  }
  await client.query('rollback to savepoint expect_failure');
  throw new AssertionError(`${message}: كان متوقعًا أن يفشل`);
}

export async function count(client: pg.PoolClient, sql: string, params: unknown[] = []): Promise<number> {
  const result = await client.query(sql, params);
  const row = result.rows[0] as Record<string, unknown> | undefined;
  return Number(row ? Object.values(row)[0] : 0);
}

export async function runAll(db: TestDatabase): Promise<boolean> {
  let failed = 0;
  for (const c of cases) {
    const started = Date.now();
    try {
      await c.fn(db);
      console.log(`  ✓ ${c.name} (${Date.now() - started}ms)`);
    } catch (error) {
      failed += 1;
      console.log(`  ✗ ${c.name}\n      ${(error as Error).message}`);
    }
  }
  console.log(`\n${cases.length - failed}/${cases.length} نجحت`);
  return failed === 0;
}
