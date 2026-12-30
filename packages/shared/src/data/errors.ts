import { AppError } from './types';

interface RawError {
  message?: string;
  code?: string;
  details?: string | null;
  hint?: string | null;
  status?: number;
}

const ARABIC = /[\u0600-\u06FF]/;

/** يحوّل أخطاء Postgres / PostgREST / Auth / Storage إلى رسالة عربية مفهومة */
export function translateError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  const raw = (error ?? {}) as RawError;
  const message = raw.message ?? String(error ?? '');
  const code = raw.code;

  // رسائل عربية صادرة من دوال ومشغلات قاعدة البيانات تُعرض كما هي
  if (ARABIC.test(message)) return new AppError(message, code, raw);

  switch (code) {
    case '23505':
      return new AppError('هذه القيمة مسجلة مسبقًا (مثل رقم الجوال أو رقم الهوية أو الرابط)', code, raw);
    case '23503':
      return /delete|update/i.test(message) || /still referenced/i.test(raw.details ?? '')
        ? new AppError('لا يمكن الحذف لارتباط السجل بسجلات أخرى. يمكنك تغيير حالته بدلًا من حذفه', code, raw)
        : new AppError('السجل المرتبط غير موجود أو لا تملك صلاحية عليه', code, raw);
    case '23514':
      return new AppError('إحدى القيم غير صالحة، راجع الحقول المطلوبة وصيغتها', code, raw);
    case '23502':
      return new AppError('يوجد حقل مطلوب لم يُعبأ', code, raw);
    case '22001':
      return new AppError('أحد النصوص أطول من المسموح', code, raw);
    case '22P02':
    case '22007':
    case '22008':
      return new AppError('صيغة إحدى القيم غير صحيحة', code, raw);
    case '42501':
      return new AppError('لا تملك صلاحية تنفيذ هذا الإجراء', code, raw);
    case 'PGRST116':
      return new AppError('السجل غير موجود أو لا تملك صلاحية عرضه', code, raw);
    case 'PGRST301':
    case 'PGRST303':
      return new AppError('انتهت الجلسة، سجّل الدخول من جديد', code, raw);
    default:
      break;
  }

  if (/row-level security/i.test(message)) return new AppError('لا تملك صلاحية تنفيذ هذا الإجراء', code ?? '42501', raw);
  if (/Invalid login credentials/i.test(message)) return new AppError('البريد الإلكتروني أو كلمة المرور غير صحيحة', code, raw);
  if (/Email not confirmed/i.test(message)) return new AppError('البريد الإلكتروني غير مؤكد بعد', code, raw);
  if (/User is banned|banned/i.test(message)) return new AppError('هذا الحساب موقوف، تواصل مع مدير النظام', code, raw);
  if (/Password should be at least/i.test(message)) return new AppError('كلمة المرور قصيرة، استخدم 8 أحرف على الأقل', code, raw);
  if (/rate limit|too many/i.test(message)) return new AppError('محاولات كثيرة، انتظر قليلًا ثم حاول مجددًا', code, raw);
  if (/Payload too large|exceeded the maximum allowed size|entity too large/i.test(message)) {
    return new AppError('حجم الملف أكبر من المسموح', code, raw);
  }
  if (/mime type|invalid_mime_type/i.test(message)) return new AppError('نوع الملف غير مسموح', code, raw);
  if (/Failed to fetch|NetworkError|Load failed/i.test(message)) {
    return new AppError('تعذر الاتصال بالخادم، تحقق من الإنترنت', code, raw);
  }
  if (/JWT expired|invalid JWT/i.test(message)) return new AppError('انتهت الجلسة، سجّل الدخول من جديد', code, raw);

  return new AppError(message ? `حدث خطأ غير متوقع: ${message}` : 'حدث خطأ غير متوقع', code, raw);
}
