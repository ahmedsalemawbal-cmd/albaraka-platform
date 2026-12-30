/**
 * استعادة ملفات التخزين من النسخ الاحتياطية المشفرة إلى مشروع Supabase.
 *
 * الاستخدام:
 *   BACKUP_AGE_IDENTITY_FILE=~/albaraka-backup.key SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... \
 *   pnpm tsx scripts/backup/restore-storage.ts [--snapshot 20270115T020000Z] [--only attachments] [--dry-run]
 *
 * - بدون --snapshot تُستعاد آخر حالة (manifest.json).
 * - الملفات الموجودة بنفس المسار تُستبدل (upsert).
 * - يلزم إنشاء الحاويتين (public-media و attachments) أولًا، وهما تُنشآن تلقائيًا بتطبيق الترحيلات.
 */
import { createClient } from '@supabase/supabase-js';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

type Entry = { size: number; etag: string; updated_at: string; content_type: string };
type Manifest = { updated_at: string; objects: Record<string, Entry> };

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`المتغير ${name} مطلوب`);
  return value;
}

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : undefined;
}

const root = `s3://${env('BACKUP_S3_BUCKET')}/${process.env.BACKUP_S3_PREFIX ?? 'albaraka'}/storage`;

function aws(args: string[]): string {
  const full = process.env.BACKUP_S3_ENDPOINT ? ['--endpoint-url', process.env.BACKUP_S3_ENDPOINT, ...args] : args;
  return execFileSync('aws', full, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

async function main() {
  const identity = env('BACKUP_AGE_IDENTITY_FILE');
  const snapshot = arg('--snapshot');
  const only = arg('--only');
  const dryRun = process.argv.includes('--dry-run');
  const supabase = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const manifest = JSON.parse(aws(['s3', 'cp', `${root}/${snapshot ? `snapshots/${snapshot}.json` : 'manifest.json'}`, '-'])) as Manifest;
  const keys = Object.keys(manifest.objects).filter((k) => !only || k.startsWith(`${only}/`));
  console.log(`سيُستعاد ${keys.length} ملف من نسخة ${manifest.updated_at}${dryRun ? ' (تجربة بدون رفع)' : ''}`);

  const work = mkdtempSync(join(tmpdir(), 'albaraka-restore-'));
  let done = 0;
  let failed = 0;
  try {
    for (const key of keys) {
      const slash = key.indexOf('/');
      const bucket = key.slice(0, slash);
      const path = key.slice(slash + 1);
      if (dryRun) {
        console.log(`  ${key}`);
        continue;
      }
      try {
        const enc = join(work, 'file.age');
        const plain = join(work, 'file.bin');
        aws(['s3', 'cp', `${root}/objects/${key}.age`, enc, '--only-show-errors']);
        execFileSync('age', ['-d', '-i', identity, '-o', plain, enc]);
        const { error } = await supabase.storage
          .from(bucket)
          .upload(path, readFileSync(plain), { upsert: true, contentType: manifest.objects[key]?.content_type });
        if (error) throw new Error(error.message);
        done += 1;
        if (done % 25 === 0) console.log(`  ${done}/${keys.length}`);
      } catch (error) {
        failed += 1;
        console.error(`✗ ${key}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
  console.log(dryRun ? 'انتهت التجربة.' : `تمت استعادة ${done} ملف${failed ? `، وتعذّر ${failed}` : ''}.`);
  if (failed) process.exit(1);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
