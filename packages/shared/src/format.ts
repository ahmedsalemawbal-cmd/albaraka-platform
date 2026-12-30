/**
 * تنسيق الأرقام والتواريخ والعملة بالعربية (بأرقام لاتينية واضحة)،
 * مع دعم التقويم الهجري (أم القرى) المدمج في المتصفح.
 */

const LOCALE = 'ar-SA-u-nu-latn';
const TIME_ZONE = 'Asia/Riyadh';

const numberFmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });
const integerFmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const moneyFmt = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const compactFmt = new Intl.NumberFormat(LOCALE, { notation: 'compact', maximumFractionDigits: 1 });
const gregorianFmt = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, year: 'numeric', month: 'long', day: 'numeric' });
const gregorianShortFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' });
const hijriFmt = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: 'long',
  day: 'numeric',
});
const timeFmt = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, hour: 'numeric', minute: '2-digit' });
const monthFmt = new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', month: 'short' });
const monthYearFmt = new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', month: 'long', year: 'numeric' });

type DateInput = string | number | Date | null | undefined;

/** يحوّل نص تاريخ (YYYY-MM-DD) أو طابعًا زمنيًا إلى Date. التاريخ المجرد يُعامل كمنتصف النهار لتفادي انزياح المنطقة الزمنية. */
export function toDate(value: DateInput): Date | null {
  if (value == null || value === '') return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'number') return new Date(value);
  const d = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00+03:00`) : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatNumber(value: number | string | null | undefined, fallback = '—'): string {
  if (value == null || value === '') return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? numberFmt.format(n) : fallback;
}

export function formatInteger(value: number | string | null | undefined, fallback = '—'): string {
  if (value == null || value === '') return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? integerFmt.format(n) : fallback;
}

export function formatCompact(value: number | string | null | undefined): string {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? compactFmt.format(n) : '0';
}

export function formatMoney(value: number | string | null | undefined, options: { withCurrency?: boolean } = {}): string {
  if (value == null || value === '') return '—';
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  const text = moneyFmt.format(n);
  return options.withCurrency === false ? text : `${text} ر.س`;
}

export function formatPercent(value: number | null | undefined, digits = 0): string {
  if (value == null || !Number.isFinite(value)) return '—';
  return `${value.toFixed(digits)}%`;
}

export function formatDate(value: DateInput, options: { hijri?: boolean; both?: boolean } = {}): string {
  const d = toDate(value);
  if (!d) return '—';
  if (options.both) return `${gregorianFmt.format(d)} (${hijriFmt.format(d)})`;
  return options.hijri ? hijriFmt.format(d) : gregorianFmt.format(d);
}

export function formatHijri(value: DateInput): string {
  const d = toDate(value);
  return d ? hijriFmt.format(d) : '—';
}

/** تاريخ رقمي قصير ثابت الاتجاه: 2026-12-30 */
export function formatDateShort(value: DateInput): string {
  const d = toDate(value);
  return d ? gregorianShortFmt.format(d) : '—';
}

export function formatDateTime(value: DateInput): string {
  const d = toDate(value);
  if (!d) return '—';
  return `${gregorianFmt.format(d)} · ${timeFmt.format(d)}`;
}

export function formatTime(value: DateInput): string {
  const d = toDate(value);
  return d ? timeFmt.format(d) : '—';
}

/** "2026-03" → "مارس" */
export function formatMonthKey(key: string, withYear = false): string {
  const [y, m] = key.split('-').map(Number);
  if (!y || !m) return key;
  const d = new Date(Date.UTC(y, m - 1, 15));
  return withYear ? monthYearFmt.format(d) : monthFmt.format(d);
}

const rtf = new Intl.RelativeTimeFormat('ar', { numeric: 'auto' });

export function formatRelative(value: DateInput, now: Date = new Date()): string {
  const d = toDate(value);
  if (!d) return '—';
  const seconds = Math.round((d.getTime() - now.getTime()) / 1000);
  const abs = Math.abs(seconds);
  if (abs < 60) return rtf.format(seconds, 'second');
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(seconds / 3600), 'hour');
  if (abs < 86400 * 30) return rtf.format(Math.round(seconds / 86400), 'day');
  if (abs < 86400 * 365) return rtf.format(Math.round(seconds / (86400 * 30)), 'month');
  return rtf.format(Math.round(seconds / (86400 * 365)), 'year');
}

export function formatFileSize(bytes: number | null | undefined): string {
  if (bytes == null) return '—';
  if (bytes < 1024) return `${bytes} بايت`;
  if (bytes < 1024 * 1024) return `${formatNumber(bytes / 1024)} ك.ب`;
  return `${formatNumber(bytes / (1024 * 1024))} م.ب`;
}

/** تاريخ اليوم بتوقيت الرياض بصيغة YYYY-MM-DD */
export function todayISO(): string {
  return gregorianShortFmt.format(new Date());
}

export function addDaysISO(iso: string, days: number): string {
  const d = toDate(iso) ?? new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return gregorianShortFmt.format(d);
}

/** يوحّد رقم الجوال السعودي إلى 05XXXXXXXX (يقبل الأرقام العربية و +966) */
export function normalizeSaudiPhone(input: string | null | undefined): string {
  const digits = (input ?? '')
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x06f0))
    .replace(/\D/g, '');
  if (/^9665\d{8}$/.test(digits)) return `0${digits.slice(3)}`;
  if (/^009665\d{8}$/.test(digits)) return `0${digits.slice(5)}`;
  if (/^5\d{8}$/.test(digits)) return `0${digits}`;
  return digits;
}

export function isSaudiMobile(input: string | null | undefined): boolean {
  return /^05\d{8}$/.test(normalizeSaudiPhone(input));
}
