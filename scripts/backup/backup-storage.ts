/**
 * نسخة احتياطية تزايدية مشفرة لملفات التخزين (الصور العامة والمرفقات الخاصة).
 *
 * - يقرأ قائمة كل الملفات في الحاويتين public-media و attachments.
 * - يقارنها بآخر سجل (manifest.json) في تخزين النسخ، ولا ينزّل إلا الجديد أو المتغير.
 * - يشفّر كل ملف بـ age (المفتاح العام) ويرفعه، ثم يحفظ لقطة بقائمة الملفات لتلك اللحظة
 *   (snapshots/<التاريخ>.json) حتى يمكن استعادة الحالة كما كانت في أي يوم ضمن مدة الاحتفاظ.
 * - الملفات المحذوفة من النظام تبقى في النسخ، فيمكن استرجاع ما حُذف بالخطأ.
 *
 * المتغيرات: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, BACKUP_AGE_RECIPIENT,
 *            BACKUP_S3_BUCKET, BACKUP_S3_PREFIX, BACKUP_S3_ENDPOINT, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY
 * التشغيل:   pnpm tsx scripts/backup/backup-storage.ts
 */
import { createClient } from '@supabase/supabase-js';
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const BUCKETS = ['public-media', 'attachments'] as const;

type Entry = { size: number; etag: string; updated_at: string; content_type: string };
type Manifest = { updated_at: string; objects: Record<string, Entry> };

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`المتغير ${name} مطلوب`);
  return value;
}

const root = `s3://${env('BACKUP_S3_BUCKET')}/${process.env.BACKUP_S3_PREFIX ?? 'albaraka'}/storage`;

function aws(args: string[], input?: string): string {
  const full = process.env.BACKUP_S3_ENDPOINT ? ['--endpoint-url', process.env.BACKUP_S3_ENDPOINT, ...args] : args;
  return execFileSync('aws', full, { encoding: 'utf8', input, maxBuffer: 64 * 1024 * 1024 });
}

function readRemoteManifest(): Manifest {
  try {
    return JSON.parse(aws(['s3', 'cp', `${root}/manifest.json`, '-'])) as Manifest;
  } catch {
    return { updated_at: '', objects: {} };
  }
}

const supabase = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function listAll(bucket: string, prefix = ''): Promise<Array<{ path: string } & Entry>> {
  const out: Array<{ path: string } & Entry> = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await supabase.storage.from(bucket).list(prefix, { limit: 1000, offset, sortBy: { column: 'name', order: 'asc' } });
    if (error) throw new Error(`تعذّر سرد ${bucket}/${prefix}: ${error.message}`);
    for (const item of data) {
      const path = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id === null) {
        out.push(...(await listAll(bucket, path))); // مجلد
      } else {
        const meta = (item.metadata ?? {}) as { size?: number; eTag?: string; mimetype?: string };
        out.push({
          path,
          size: Number(meta.size ?? 0),
          etag: String(meta.eTag ?? ''),
          updated_at: String(item.updated_at ?? item.created_at ?? ''),
          content_type: String(meta.mimetype ?? 'application/octet-stream'),
        });
      }
    }
    if (data.length < 1000) break;
  }
  return out;
}

async function main() {
  const recipient = env('BACKUP_AGE_RECIPIENT');
  const stamp = new Date().toISOString().replace(/[:.]/g, '').slice(0, 15) + 'Z';
  const work = mkdtempSync(join(tmpdir(), 'albaraka-storage-'));
  const staging = join(work, 'objects');
  mkdirSync(staging, { recursive: true });

  try {
    const previous = readRemoteManifest();
    const next: Manifest = { updated_at: new Date().toISOString(), objects: {} };
    let changed = 0;
    let bytes = 0;

    for (const bucket of BUCKETS) {
      const objects = await listAll(bucket);
      console.log(`${bucket}: ${objects.length} ملف`);
      for (const obj of objects) {
        const key = `${bucket}/${obj.path}`;
        const entry: Entry = { size: obj.size, etag: obj.etag, updated_at: obj.updated_at, content_type: obj.content_type };
        next.objects[key] = entry;
        const old = previous.objects[key];
        if (old && old.etag === entry.etag && old.size === entry.size && old.updated_at === entry.updated_at) continue;

        const { data, error } = await supabase.storage.from(bucket).download(obj.path);
        if (error || !data) throw new Error(`تعذّر تنزيل ${key}: ${error?.message ?? 'بدون بيانات'}`);
        const plain = join(work, 'plain.bin');
        writeFileSync(plain, Buffer.from(await data.arrayBuffer()));
        const target = join(staging, `${key}.age`);
        mkdirSync(dirname(target), { recursive: true });
        execFileSync('age', ['-r', recipient, '-o', target, plain]);
        changed += 1;
        bytes += obj.size;
      }
    }

    if (changed > 0) {
      console.log(`رفع ${changed} ملف جديد أو متغير (${(bytes / 1024 / 1024).toFixed(1)} م.ب)...`);
      aws(['s3', 'cp', staging, `${root}/objects`, '--recursive', '--only-show-errors']);
    } else {
      console.log('لا توجد ملفات جديدة منذ آخر نسخة.');
    }

    const manifestJson = JSON.stringify(next, null, 1);
    aws(['s3', 'cp', '-', `${root}/snapshots/${stamp}.json`, '--only-show-errors'], manifestJson);
    aws(['s3', 'cp', '-', `${root}/manifest.json`, '--only-show-errors'], manifestJson);

    const total = Object.keys(next.objects).length;
    const summary = `### نسخة الملفات ✅\n- إجمالي الملفات: ${total}\n- الجديد أو المتغير في هذه النسخة: ${changed}\n- اللقطة: \`snapshots/${stamp}.json\`\n`;
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
    console.log(summary);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
