import { isSaudiMobile, normalizeSaudiPhone, type Values } from '@albaraka/shared';
import { z } from 'zod';
import type { FieldDef, Row } from './types';

const REQUIRED = 'هذا الحقل مطلوب';

/** يبني مخطط تحقق zod من تعريف الحقول، برسائل عربية */
export function buildSchema(fields: FieldDef[]) {
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const f of fields) {
    let s: z.ZodTypeAny;
    switch (f.type) {
      case 'number':
      case 'money': {
        let n = z.number({ invalid_type_error: 'أدخل رقمًا صحيحًا' });
        if (f.min != null) n = n.min(f.min, `الحد الأدنى ${f.min}`);
        if (f.max != null) n = n.max(f.max, `الحد الأعلى ${f.max}`);
        const base = z.preprocess((v) => (v === '' || v == null ? null : Number(v)), f.required ? n : n.nullable());
        s = f.required ? base.refine((v) => v != null, REQUIRED) : base;
        break;
      }
      case 'boolean':
        s = z.boolean().default(false);
        break;
      case 'tags':
        s = z.array(z.string()).default([]);
        break;
      default: {
        let str = z.string().trim();
        if (f.maxLength) str = str.max(f.maxLength, `الحد الأقصى ${f.maxLength} حرف`);
        let base: z.ZodTypeAny = z.preprocess((v) => (v == null ? '' : String(v)), str);
        if (f.required) base = base.refine((v) => String(v).length > 0, REQUIRED);
        if (f.type === 'email') base = base.refine((v) => !v || /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(String(v)), 'البريد الإلكتروني غير صحيح');
        if (f.type === 'mobile') base = base.refine((v) => !v || isSaudiMobile(String(v)), 'رقم الجوال بصيغة 05XXXXXXXX');
        if (f.type === 'national_id') base = base.refine((v) => !v || /^[12]\d{9}$/.test(String(v)), 'رقم الهوية 10 أرقام يبدأ بـ 1 أو 2');
        if (f.type === 'url') base = base.refine((v) => !v || /^https?:\/\/\S+$/.test(String(v)), 'الرابط يبدأ بـ https://');
        s = base;
      }
    }
    shape[f.name] = s;
  }
  return z.object(shape).passthrough();
}

/** "2026-12-30T09:30:00Z" ← → "2026-12-30T12:30" بتوقيت الرياض لحقل datetime-local */
export function toLocalInput(iso: unknown): string {
  if (!iso) return '';
  const d = new Date(String(iso));
  if (Number.isNaN(d.getTime())) return '';
  const riyadh = new Date(d.getTime() + 3 * 3600_000);
  return riyadh.toISOString().slice(0, 16);
}

export function fromLocalInput(value: unknown): string | null {
  if (!value) return null;
  return `${String(value)}:00+03:00`;
}

/** القيم الابتدائية للنموذج من سجل قائم أو من الافتراضيات */
export function initialValues(fields: FieldDef[], row: Row | null, defaults: Values = {}): Values {
  const values: Values = {};
  for (const f of fields) {
    const raw = row ? row[f.name] : (defaults[f.name] ?? f.defaultValue);
    if (f.type === 'boolean') values[f.name] = Boolean(raw);
    else if (f.type === 'tags') values[f.name] = Array.isArray(raw) ? raw : [];
    else if (f.type === 'datetime') values[f.name] = toLocalInput(raw);
    else if (f.type === 'number' || f.type === 'money') values[f.name] = raw == null ? '' : raw;
    else values[f.name] = raw == null ? '' : raw;
  }
  return values;
}

/** تحويل قيم النموذج إلى ما تتوقعه قاعدة البيانات */
export function toPayload(fields: FieldDef[], values: Values): Values {
  const payload: Values = {};
  for (const f of fields) {
    if (f.showIf && !f.showIf(values)) continue;
    const v = values[f.name];
    switch (f.type) {
      case 'boolean':
        payload[f.name] = Boolean(v);
        break;
      case 'tags':
        payload[f.name] = Array.isArray(v) ? v : [];
        break;
      case 'number':
      case 'money':
        payload[f.name] = v === '' || v == null ? null : Number(v);
        break;
      case 'datetime':
        payload[f.name] = fromLocalInput(v);
        break;
      case 'mobile':
        payload[f.name] = v ? normalizeSaudiPhone(String(v)) : null;
        break;
      case 'email':
        payload[f.name] = v ? String(v).trim().toLowerCase() : null;
        break;
      default:
        payload[f.name] = v === '' || v == null ? null : typeof v === 'string' ? v.trim() : v;
    }
  }
  return payload;
}
