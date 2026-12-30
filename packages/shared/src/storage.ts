/**
 * مسارات الملفات في التخزين. أول جزء من المسار يحدد الوحدة والصلاحية (انظر ترحيل 0002).
 */

/** اسم ملف آمن: يحتفظ بالحروف العربية واللاتينية والأرقام */
export function safeFileName(name: string): string {
  const dot = name.lastIndexOf('.');
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) : '';
  const stem = (dot > 0 ? name.slice(0, dot) : name)
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${stem || 'file'}${ext ? `.${ext}` : ''}`;
}

function shortId(): string {
  return crypto.randomUUID().replace(/-/g, '').slice(0, 12);
}

/** مرفق خاص بسجل: {entity_type}/{entity_id}/{id}-{name} */
export function attachmentPath(entityType: string, entityId: string, fileName: string): string {
  return `${entityType}/${entityId}/${shortId()}-${safeFileName(fileName)}`;
}

export type PublicArea = 'site' | 'news' | 'pages' | 'publications' | 'media' | 'partners' | 'initiatives' | 'avatars';

/** ملف في الحاوية العامة: {area}/{id}-{name} */
export function publicMediaPath(area: PublicArea, fileName: string): string {
  return `${area}/${shortId()}-${safeFileName(fileName)}`;
}

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
export const MAX_PUBLIC_FILE = 10 * 1024 * 1024;
export const MAX_ATTACHMENT = 25 * 1024 * 1024;

/** يصغّر الصورة قبل الرفع (أقصى بُعد 1920) لتوفير المساحة وتسريع الموقع */
export async function compressImage(file: File, maxSize = 1920, quality = 0.85): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif' || typeof createImageBitmap !== 'function') return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 1.5 * 1024 * 1024) return file;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' });
  } catch {
    return file;
  }
}
