import type { PublicSettings } from '@albaraka/shared';

type Contact = NonNullable<PublicSettings['site.contact']>;

/** رقم واتساب بالصيغة الدولية بدون رموز (9665XXXXXXXX) أو null */
export function whatsappNumber(contact: Contact | undefined): string | null {
  const digits = (contact?.whatsapp ?? '').replace(/\D/g, '');
  if (/^9665\d{8}$/.test(digits)) return digits;
  if (/^05\d{8}$/.test(digits)) return `966${digits.slice(1)}`;
  return null;
}

export function whatsappLink(contact: Contact | undefined, text?: string): string | null {
  const number = whatsappNumber(contact);
  if (!number) return null;
  return `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

/** رسالة جاهزة لبلاغ الفائض: تختصر على الفريق الأسئلة المتكررة */
export const SURPLUS_MESSAGE = [
  'السلام عليكم، عندي فائض طعام وأرغب في تسليمه لجمعية البركة.',
  'نوع الطعام: ',
  'الكمية التقريبية: ',
  'الموقع: ',
  'الوقت المناسب للاستلام: ',
].join('\n');

export function telLink(phone: string | undefined | null): string | null {
  const digits = (phone ?? '').replace(/[^\d+]/g, '');
  return digits.length >= 9 ? `tel:${digits}` : null;
}
