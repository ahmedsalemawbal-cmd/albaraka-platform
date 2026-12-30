/**
 * عميل خفيف للموقع العام: يستدعي دوال public_* عبر PostgREST مباشرة بمفتاح anon،
 * بدون تحميل مكتبة supabase-js (موقع أسرع على الجوال).
 */
import { translateError } from './data/errors';

export interface PublicSettings {
  'site.identity'?: {
    name?: string;
    short_name?: string;
    tagline?: string;
    description?: string;
    license_no?: string;
    city?: string;
    region?: string;
  };
  'site.contact'?: {
    phone?: string;
    whatsapp?: string;
    email?: string;
    address?: string;
    map_url?: string;
    working_hours?: string;
  };
  'site.social'?: Record<string, string>;
  'site.hero'?: { title?: string; subtitle?: string; primary_cta?: string; secondary_cta?: string };
  'site.donation'?: { bank_name?: string; account_name?: string; iban?: string; note?: string };
}

export interface PublicSite {
  settings: PublicSettings;
  /** الصفحات المنشورة المختارة للظهور في القائمة الرئيسية */
  menu_pages: { slug: string; title: string }[];
  /** كل الصفحات المنشورة */
  pages: { slug: string; title: string }[];
}

export interface PublicStats {
  meals_saved: number;
  families: number;
  volunteers: number;
  partners: number;
  kg_saved: number;
  distributions: number;
}

export interface PublicInitiative {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  cover_path: string | null;
  category: string;
  status: string;
  start_date: string | null;
  end_date: string | null;
  location: string | null;
  target_meals: number | null;
  is_featured: boolean;
  /** الوجبات المحفوظة ضمن المبادرة (من سجلات الاستلام) */
  meals_saved?: number;
}

export interface PublicInitiativeDetail extends PublicInitiative {
  description: string | null;
  meals_saved: number;
  meals_distributed: number;
  albums: { slug: string; title: string; cover_path: string | null; event_date: string | null }[];
  news: PublicNews[];
}

export interface PublicNews {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  cover_path: string | null;
  category: string;
  published_at: string;
  is_featured: boolean;
}

export interface PublicNewsDetail extends PublicNews {
  body: string;
  initiative: { slug: string; title: string } | null;
  related: PublicNews[];
}

export interface PublicPage {
  slug: string;
  title: string;
  summary: string | null;
  body: string;
  seo_description: string | null;
  updated_at: string;
}

export interface PublicPublication {
  id: string;
  title: string;
  pub_type: string;
  year: number | null;
  summary: string | null;
  file_path: string | null;
  cover_path: string | null;
  published_at: string | null;
}

export interface PublicPartner {
  id: string;
  name: string;
  logo_path: string | null;
  website: string | null;
  partner_type?: string;
  sector?: string | null;
}

export interface PublicMedia {
  id: string;
  title: string | null;
  caption?: string | null;
  media_type: 'image' | 'video';
  storage_path: string | null;
  video_url: string | null;
  thumbnail_path: string | null;
  width?: number | null;
  height?: number | null;
}

export interface PublicAlbumSummary {
  slug: string;
  title: string;
  description: string | null;
  event_date: string | null;
  category_slug: string | null;
  cover_path: string | null;
  items_count: number;
}

export interface PublicAlbums {
  categories: { slug: string; name: string }[];
  albums: PublicAlbumSummary[];
}

export interface PublicAlbum {
  slug: string;
  title: string;
  description: string | null;
  event_date: string | null;
  initiative: { slug: string; title: string } | null;
  items: PublicMedia[];
}

export interface PublicHome {
  stats: PublicStats;
  initiatives: PublicInitiative[];
  news: PublicNews[];
  partners: PublicPartner[];
  gallery: PublicMedia[];
}

export interface VolunteerApplication {
  full_name: string;
  phone: string;
  email?: string;
  gender?: string;
  birth_date?: string;
  city?: string;
  district?: string;
  education?: string;
  occupation?: string;
  skills?: string[];
  interests?: string[];
  availability?: string;
  notes?: string;
  website?: string;
}

export interface PartnershipRequest {
  org_name: string;
  contact_name: string;
  phone: string;
  email?: string;
  partner_type?: string;
  message?: string;
  website?: string;
}

export interface ContactMessage {
  name: string;
  phone?: string;
  email?: string;
  subject?: string;
  message: string;
  website?: string;
}

export interface PublicApi {
  readonly mode: 'supabase' | 'demo';
  site(): Promise<PublicSite>;
  home(): Promise<PublicHome>;
  stats(): Promise<PublicStats>;
  initiatives(status?: string): Promise<PublicInitiative[]>;
  initiative(slug: string): Promise<PublicInitiativeDetail | null>;
  newsList(params: { category?: string; page?: number; pageSize?: number }): Promise<{ total: number; items: PublicNews[] }>;
  newsItem(slug: string): Promise<PublicNewsDetail | null>;
  page(slug: string): Promise<PublicPage | null>;
  publications(): Promise<PublicPublication[]>;
  partners(): Promise<PublicPartner[]>;
  albums(): Promise<PublicAlbums>;
  album(slug: string): Promise<PublicAlbum | null>;
  submitVolunteer(payload: VolunteerApplication): Promise<{ ok: boolean; duplicate?: boolean }>;
  submitPartnership(payload: PartnershipRequest): Promise<{ ok: boolean }>;
  submitContact(payload: ContactMessage): Promise<{ ok: boolean }>;
  mediaUrl(path: string | null | undefined): string | null;
}

export function createPublicApi(config: { url: string; anonKey: string }): PublicApi {
  const base = config.url.replace(/\/+$/, '');

  async function call<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
    let response: Response;
    try {
      response = await fetch(`${base}/rest/v1/rpc/${fn}`, {
        method: 'POST',
        headers: {
          apikey: config.anonKey,
          Authorization: `Bearer ${config.anonKey}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(args),
      });
    } catch (error) {
      throw translateError(error);
    }
    const payload = (await response.json().catch(() => null)) as unknown;
    if (!response.ok) throw translateError(payload ?? { message: response.statusText });
    return payload as T;
  }

  return {
    mode: 'supabase',
    site: () => call('public_site'),
    home: () => call('public_home'),
    stats: () => call('public_stats'),
    initiatives: (status) => call('public_initiatives', status ? { p_status: status } : {}),
    initiative: (slug) => call('public_initiative', { p_slug: slug }),
    newsList: ({ category, page = 1, pageSize = 9 }) =>
      call('public_news_list', { p_category: category ?? null, p_page: page, p_page_size: pageSize }),
    newsItem: (slug) => call('public_news_item', { p_slug: slug }),
    page: (slug) => call('public_page', { p_slug: slug }),
    publications: () => call('public_publications'),
    partners: () => call('public_partners'),
    albums: () => call('public_albums'),
    album: (slug) => call('public_album', { p_slug: slug }),
    submitVolunteer: (payload) => call('submit_volunteer_application', { p_payload: payload }),
    submitPartnership: (payload) => call('submit_partnership_request', { p_payload: payload }),
    submitContact: (payload) => call('submit_contact_message', { p_payload: payload }),
    mediaUrl: (path) => (path ? `${base}/storage/v1/object/public/public-media/${path.split('/').map(encodeURIComponent).join('/')}` : null),
  };
}
