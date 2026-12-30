#!/usr/bin/env bash
# دوال مشتركة لسكربتات النسخ الاحتياطي

# أمر aws مع عنوان التخزين المتوافق مع S3 (Cloudflare R2 / Backblaze B2 / Wasabi / AWS)
s3() {
  if [[ -n "${BACKUP_S3_ENDPOINT:-}" ]]; then
    aws --endpoint-url "$BACKUP_S3_ENDPOINT" "$@"
  else
    aws "$@"
  fi
}

backup_root() {
  echo "s3://${BACKUP_S3_BUCKET:?BACKUP_S3_BUCKET مطلوب}/${BACKUP_S3_PREFIX:-albaraka}"
}

require() {
  for cmd in "$@"; do
    command -v "$cmd" >/dev/null 2>&1 || { echo "الأداة $cmd غير مثبتة" >&2; exit 1; }
  done
}

log() { echo "[$(date -u +%H:%M:%S)] $*"; }
