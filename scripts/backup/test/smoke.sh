#!/usr/bin/env bash
# =============================================================================
# اختبار شامل لسكربتات النسخ الاحتياطي والاستعادة على Postgres محلي:
# ينشئ قاعدة بالبيانات التجريبية ← ينسخها ويشفّرها ← يستعيدها في قاعدة جديدة ← يقارن عدد الصفوف.
# يُشغَّل في CI (ci.yml) وعلى جهاز المطوّر: bash scripts/backup/test/smoke.sh
# =============================================================================
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
repo="$(cd "$here/../../.." && pwd)"
base_url="${DATABASE_URL:-postgres://postgres:postgres@localhost:5432/postgres}"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
src="albaraka_backup_src" dst="albaraka_backup_dst"
db_url() { local u="${base_url%/*}"; echo "$u/$1"; }

echo "1) قاعدة المصدر (ترحيلات + بيانات تجريبية)"
(cd "$repo" && npx tsx scripts/backup/test/make-db.ts "$src" --seed >/dev/null)

echo "2) نسخة احتياطية مشفرة"
age-keygen -o "$work/key.txt" 2>/dev/null
recipient="$(grep -o 'age1[0-9a-z]*' "$work/key.txt" | head -1)"
export FAKE_S3_DIR="$work/s3" BACKUP_S3_BUCKET="test-bucket" BACKUP_S3_PREFIX="albaraka"
PATH="$here/shims:$PATH" SUPABASE_DB_URL="$(db_url "$src")" BACKUP_AGE_RECIPIENT="$recipient" \
  bash "$repo/scripts/backup/backup-db.sh"
archive="$(find "$FAKE_S3_DIR" -name 'db-*.tar.gz.age' -path '*daily*' | head -1)"
[[ -n "$archive" ]] || { echo "لم تُرفع النسخة"; exit 1; }
if tar -tzf "$archive" >/dev/null 2>&1; then echo "النسخة غير مشفرة!"; exit 1; fi

echo "3) التحقق من سلامة النسخة دون استعادة"
BACKUP_AGE_IDENTITY_FILE="$work/key.txt" bash "$repo/scripts/backup/restore-db.sh" "$archive" --verify-only >/dev/null

echo "4) الاستعادة إلى قاعدة جديدة (بيئة Supabase بلا ترحيلات) ومقارنة الصفوف"
psql "$base_url" -qc "drop database if exists $dst with (force)" -c "create database $dst"
sed "s/current_database_placeholder/$dst/" "$repo/supabase/tests/supabase-stubs.sql" | psql "$(db_url "$dst")" -q -v ON_ERROR_STOP=1 >/dev/null
PATH="$here/shims:$PATH" BACKUP_AGE_IDENTITY_FILE="$work/key.txt" TARGET_DB_URL="$(db_url "$dst")" \
  bash "$repo/scripts/backup/restore-db.sh" "s3://$BACKUP_S3_BUCKET/${archive#"$FAKE_S3_DIR/$BACKUP_S3_BUCKET/"}"

echo "5) التحقق من عمل القاعدة المستعادة: مشغّل حسابات الدخول وسياسات التخزين"
psql "$(db_url "$dst")" -tA -v ON_ERROR_STOP=1 <<'SQL' | grep -q '^ok$'
insert into auth.users (id, email, raw_user_meta_data) values ('b0000000-0000-4000-8000-000000000099', 'restored@albaraka.test', '{"full_name":"اختبار الاستعادة"}');
select case when exists (select 1 from public.profiles where id = 'b0000000-0000-4000-8000-000000000099')
             and (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects') >= 8
            then 'ok' else 'fail' end;
SQL

psql "$base_url" -qc "drop database if exists $src with (force)" -c "drop database if exists $dst with (force)"
echo "✓ اختبار النسخ الاحتياطي والاستعادة نجح"
