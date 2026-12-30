import {
  AppError,
  isSaudiMobile,
  normalizeSaudiPhone,
  type ContactMessage,
  type PartnershipRequest,
  type PublicAlbum,
  type PublicAlbums,
  type PublicApi,
  type PublicHome,
  type PublicInitiative,
  type PublicInitiativeDetail,
  type PublicNews,
  type PublicNewsDetail,
  type PublicPage,
  type PublicPartner,
  type PublicPublication,
  type PublicSite,
  type PublicStats,
  type VolunteerApplication,
} from '@albaraka/shared';

/** شكل ملف demo-data.json الذي يُصدّره scripts/dev/export-demo.ts من قاعدة بيانات حقيقية */
export interface WebDemoData {
  site: PublicSite;
  home: PublicHome;
  stats: PublicStats;
  initiatives: PublicInitiative[];
  initiativeDetails: Record<string, PublicInitiativeDetail>;
  news: PublicNews[];
  newsDetails: Record<string, PublicNewsDetail>;
  pages: Record<string, PublicPage>;
  publications: PublicPublication[];
  partners: PublicPartner[];
  albums: PublicAlbums;
  albumDetails: Record<string, PublicAlbum>;
}

const SUBMITTED_KEY = 'albaraka-demo-volunteers';
const wait = (ms = 450) => new Promise((resolve) => setTimeout(resolve, ms));
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function fail(message: string): never {
  throw new AppError(message, 'P0001');
}

function honeypot(payload: { website?: string }) {
  return Boolean(payload.website && payload.website.trim());
}

/**
 * نسخة من واجهة الموقع العام تعمل في المتصفح فقط (للعرض التجريبي).
 * تحاكي التحقق الذي تجريه دوال قاعدة البيانات حتى تظهر رسائل الأخطاء نفسها.
 */
export function createDemoPublicApi(data: WebDemoData, base: string): PublicApi {
  const read = async <T>(value: T): Promise<T> => {
    await wait(120);
    return structuredClone(value);
  };

  return {
    mode: 'demo',
    site: () => read(data.site),
    home: () => read(data.home),
    stats: () => read(data.stats),
    initiatives: (status) => read(status ? data.initiatives.filter((i) => i.status === status) : data.initiatives),
    initiative: (slug) => read(data.initiativeDetails[slug] ?? null),
    newsList: async ({ category, page = 1, pageSize = 9 }) => {
      const all = category ? data.news.filter((n) => n.category === category) : data.news;
      const start = (Math.max(page, 1) - 1) * pageSize;
      return read({ total: all.length, items: all.slice(start, start + pageSize) });
    },
    newsItem: (slug) => read(data.newsDetails[slug] ?? null),
    page: (slug) => read(data.pages[slug] ?? null),
    publications: () => read(data.publications),
    partners: () => read(data.partners),
    albums: () => read(data.albums),
    album: (slug) => read(data.albumDetails[slug] ?? null),

    async submitVolunteer(payload: VolunteerApplication) {
      await wait();
      if (honeypot(payload)) return { ok: true, duplicate: false };
      if (!payload.full_name || payload.full_name.trim().length < 3) fail('الرجاء كتابة الاسم الكامل');
      const phone = normalizeSaudiPhone(payload.phone);
      if (!isSaudiMobile(phone)) fail('رقم الجوال غير صحيح، اكتبه بصيغة 05XXXXXXXX');
      if (payload.email && !EMAIL.test(payload.email)) fail('البريد الإلكتروني غير صحيح');
      let submitted: string[] = [];
      try {
        submitted = JSON.parse(localStorage.getItem(SUBMITTED_KEY) ?? '[]') as string[];
      } catch {
        submitted = [];
      }
      if (submitted.includes(phone)) return { ok: true, duplicate: true };
      try {
        localStorage.setItem(SUBMITTED_KEY, JSON.stringify([...submitted, phone]));
      } catch {
        /* التخزين غير متاح: نكمل بدون تذكر */
      }
      return { ok: true, duplicate: false };
    },

    async submitPartnership(payload: PartnershipRequest) {
      await wait();
      if (honeypot(payload)) return { ok: true };
      if (!payload.org_name || payload.org_name.trim().length < 2) fail('الرجاء كتابة اسم الجهة');
      if (!payload.contact_name || payload.contact_name.trim().length < 2) fail('الرجاء كتابة اسم المسؤول');
      const digits = normalizeSaudiPhone(payload.phone);
      if (digits.length < 9 || digits.length > 15) fail('رقم التواصل غير صحيح');
      if (payload.email && !EMAIL.test(payload.email)) fail('البريد الإلكتروني غير صحيح');
      return { ok: true };
    },

    async submitContact(payload: ContactMessage) {
      await wait();
      if (honeypot(payload)) return { ok: true };
      if (!payload.name || payload.name.trim().length < 2) fail('الرجاء كتابة الاسم');
      const phone = payload.phone ? normalizeSaudiPhone(payload.phone) : '';
      if (!phone && !payload.email) fail('الرجاء كتابة رقم الجوال أو البريد للتواصل معك');
      if (phone && (phone.length < 9 || phone.length > 15)) fail('رقم الجوال غير صحيح');
      if (payload.email && !EMAIL.test(payload.email)) fail('البريد الإلكتروني غير صحيح');
      if (!payload.message || payload.message.trim().length < 5) fail('الرجاء كتابة الرسالة');
      return { ok: true };
    },

    mediaUrl(path) {
      if (!path) return null;
      if (/^https?:\/\//.test(path)) return path;
      const file = path.split('/').pop() ?? '';
      return path.startsWith('media/demo/') || path.startsWith('demo/') ? `${base}demo/${file}` : `${base}demo/placeholder.svg`;
    },
  };
}
