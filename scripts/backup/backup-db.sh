#!/usr/bin/env bash
# =============================================================================
# نسخة احتياطية مشفرة لقاعدة البيانات (الأدوار + البنية + البيانات بما فيها حسابات الدخول)
# تُرفع إلى تخزين خارجي تملكه الجمعية، ويشغّلها GitHub Actions يوميًا (.github/workflows/backup-db.yml)
#
# المتغيرات:
#   SUPABASE_DB_URL        رابط الاتصال (Session pooler على المنفذ 5432)
#   BACKUP_AGE_RECIPIENT   المفتاح العام لـ age (يبدأ بـ age1...)؛ المفتاح الخاص لا يُحفظ هنا أبدًا
#   BACKUP_S3_BUCKET / BACKUP_S3_PREFIX / BACKUP_S3_ENDPOINT / AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY
#   BACKUP_DAILY_KEEP_DAYS   (افتراضي 35)  BACKUP_MONTHLY_KEEP_DAYS (افتراضي 400)
# =============================================================================
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=lib.sh
source "$here/lib.sh"

: "${SUPABASE_DB_URL:?SUPABASE_DB_URL مطلوب}"
: "${BACKUP_AGE_RECIPIENT:?BACKUP_AGE_RECIPIENT مطلوب}"
require supabase age aws jq tar sha256sum

stamp="$(date -u +%Y-%m-%dT%H%M%SZ)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
cd "$work"

log "تصدير الأدوار والبنية والبيانات..."
supabase db dump --db-url "$SUPABASE_DB_URL" -f roles.sql --role-only
supabase db dump --db-url "$SUPABASE_DB_URL" -f schema.sql
supabase db dump --db-url "$SUPABASE_DB_URL" -f data.sql --use-copy --data-only

# فحوص سلامة قبل الرفع: لا نرفع نسخة فارغة أو ناقصة
for f in roles.sql schema.sql data.sql; do
  [[ -s "$f" ]] || { echo "الملف $f فارغ" >&2; exit 1; }
done
grep -q 'CREATE TABLE' schema.sql || { echo "schema.sql لا يحتوي جداول" >&2; exit 1; }
grep -q 'COPY "public"\."volunteers"\|COPY public.volunteers' data.sql || { echo "data.sql لا يحتوي بيانات الجداول الأساسية" >&2; exit 1; }

# عدد الصفوف لكل جدول (من كتل COPY) لمقارنته عند اختبار الاستعادة
awk '
  /^COPY / { table=$2; n=0; inside=1; next }
  inside && /^\\\.$/ { print table "\t" n; inside=0; next }
  inside { n++ }
' data.sql | sort > row-counts.tsv

sha256sum roles.sql schema.sql data.sql row-counts.tsv > SHA256SUMS
jq -n \
  --arg stamp "$stamp" \
  --arg tables "$(wc -l < row-counts.tsv | tr -d ' ')" \
  --arg bytes "$(cat roles.sql schema.sql data.sql | wc -c | tr -d ' ')" \
  '{created_at: $stamp, kind: "database", tables: ($tables|tonumber), bytes: ($bytes|tonumber), format: "supabase db dump (roles/schema/data)"}' > manifest.json

archive="db-$stamp.tar.gz"
tar -czf "$archive" roles.sql schema.sql data.sql row-counts.tsv SHA256SUMS manifest.json
age -r "$BACKUP_AGE_RECIPIENT" -o "$archive.age" "$archive"
size="$(du -h "$archive.age" | cut -f1)"

root="$(backup_root)"
log "رفع النسخة ($size)..."
s3 s3 cp "$archive.age" "$root/db/daily/$archive.age" --only-show-errors
s3 s3 cp manifest.json "$root/db/latest.json" --only-show-errors
# أول نسخة في كل شهر تُحفظ أيضًا كنسخة شهرية طويلة المدى
if [[ "$(date -u +%d)" == "01" ]]; then
  s3 s3 cp "$archive.age" "$root/db/monthly/$archive.age" --only-show-errors
fi

# تنظيف النسخ القديمة حسب مدة الاحتفاظ
prune() {
  local prefix="$1" keep_days="$2"
  local cutoff
  cutoff="$(date -u -d "-$keep_days days" +%Y-%m-%dT%H:%M:%S)"
  local bucket="${BACKUP_S3_BUCKET}" key_prefix="${BACKUP_S3_PREFIX:-albaraka}/db/$prefix/"
  s3 s3api list-objects-v2 --bucket "$bucket" --prefix "$key_prefix" --output json \
    | jq -r --arg cutoff "$cutoff" '.Contents // [] | .[] | select(.LastModified < $cutoff) | .Key' \
    | while read -r key; do
        [[ -n "$key" ]] && s3 s3 rm "s3://$bucket/$key" --only-show-errors && log "حُذفت نسخة قديمة: $key"
      done
}
prune daily "${BACKUP_DAILY_KEEP_DAYS:-35}"
prune monthly "${BACKUP_MONTHLY_KEEP_DAYS:-400}"

log "تمت النسخة الاحتياطية: $archive.age"
echo "### نسخة قاعدة البيانات ✅" >> "${GITHUB_STEP_SUMMARY:-/dev/null}"
echo "- الملف: \`$archive.age\` ($size)" >> "${GITHUB_STEP_SUMMARY:-/dev/null}"
echo "- عدد الجداول: $(wc -l < row-counts.tsv | tr -d ' ')" >> "${GITHUB_STEP_SUMMARY:-/dev/null}"
