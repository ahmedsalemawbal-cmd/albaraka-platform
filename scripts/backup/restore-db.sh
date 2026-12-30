#!/usr/bin/env bash
# =============================================================================
# استعادة قاعدة البيانات من نسخة احتياطية مشفرة إلى مشروع Supabase جديد وفارغ
#
# الاستخدام:
#   BACKUP_AGE_IDENTITY_FILE=~/albaraka-backup.key \
#   TARGET_DB_URL='postgresql://postgres.xxxx:PASSWORD@aws-0-REGION.pooler.supabase.com:5432/postgres' \
#   ./scripts/backup/restore-db.sh db-2027-01-15T020000Z.tar.gz.age
#
#   يمكن تمرير مسار s3://... بدل الملف المحلي (مع متغيرات التخزين).
#   أضف --verify-only لفك التشفير والتحقق من سلامة الملفات دون استعادة.
#
# تنبيه: الاستعادة تتم إلى مشروع جديد لم تُطبّق عليه الترحيلات، وليس فوق المشروع العامل.
# =============================================================================
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=lib.sh
source "$here/lib.sh"

source_file="${1:?حدد ملف النسخة الاحتياطية}"
mode="${2:-restore}"
: "${BACKUP_AGE_IDENTITY_FILE:?BACKUP_AGE_IDENTITY_FILE مطلوب (ملف المفتاح الخاص)}"
require age tar sha256sum psql

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

if [[ "$source_file" == s3://* ]]; then
  require aws
  log "تنزيل النسخة..."
  s3 s3 cp "$source_file" "$work/backup.tar.gz.age" --only-show-errors
else
  cp "$source_file" "$work/backup.tar.gz.age"
fi

cd "$work"
log "فك التشفير والتحقق..."
age -d -i "$BACKUP_AGE_IDENTITY_FILE" -o backup.tar.gz backup.tar.gz.age
tar -xzf backup.tar.gz
sha256sum -c SHA256SUMS
cat manifest.json; echo

if [[ "$mode" == "--verify-only" ]]; then
  log "النسخة سليمة (لم تتم الاستعادة)."
  exit 0
fi

: "${TARGET_DB_URL:?TARGET_DB_URL مطلوب}"
hooks="$here/../../supabase/migrations/20261230000015_auth_storage_hooks.sql"
[[ -f "$hooks" ]] || { echo "لم يُعثر على $hooks (شغّل السكربت من نسخة المستودع)" >&2; exit 1; }

log "الاستعادة إلى قاعدة الهدف (في معاملة واحدة: إما تنجح كاملة أو لا يتغير شيء)..."
PGOPTIONS='-c client_min_messages=warning' psql \
  --quiet \
  --single-transaction \
  --variable ON_ERROR_STOP=1 \
  --command 'create schema if not exists extensions; create extension if not exists pg_trgm with schema extensions;' \
  --file roles.sql \
  --file schema.sql \
  --command 'SET session_replication_role = replica' \
  --file data.sql \
  --command 'SET session_replication_role = DEFAULT' \
  --file "$hooks" \
  --dbname "$TARGET_DB_URL" >/dev/null

log "مقارنة عدد الصفوف بعد الاستعادة..."
status=0
while IFS=$'\t' read -r table expected; do
  actual="$(psql --dbname "$TARGET_DB_URL" -tA -c "select count(*) from $table" 2>/dev/null || echo "?")"
  if [[ "$actual" != "$expected" ]]; then
    echo "✗ $table: المتوقع $expected، الفعلي $actual"
    status=1
  fi
done < row-counts.tsv
[[ $status -eq 0 ]] && log "✓ كل الجداول مطابقة لعدد الصفوف في النسخة"
exit $status
