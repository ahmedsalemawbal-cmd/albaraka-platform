import type { PublicSite } from '@albaraka/shared';

export interface NavLinkItem {
  label: string;
  to: string;
}
export interface NavGroup {
  label: string;
  items: NavLinkItem[];
}
export type NavEntry = NavLinkItem | NavGroup;

export const isGroup = (entry: NavEntry): entry is NavGroup => 'items' in entry;

/** صفحات «عن الجمعية» المعروفة بترتيبها؛ تظهر فقط إذا كانت منشورة */
export const ABOUT_PAGES = ['about', 'vision-mission', 'goals', 'board'] as const;
export const RESERVED_PAGES = new Set<string>([...ABOUT_PAGES, 'awareness']);

export function aboutPath(slug: string) {
  return slug === 'about' ? '/about' : `/about/${slug}`;
}

export function pagePath(slug: string) {
  if ((ABOUT_PAGES as readonly string[]).includes(slug)) return aboutPath(slug);
  if (slug === 'awareness') return '/awareness';
  return `/p/${encodeURIComponent(slug)}`;
}

export function buildNav(site: PublicSite | undefined): NavEntry[] {
  const published = new Map((site?.pages ?? []).map((p) => [p.slug, p.title]));
  const aboutItems: NavLinkItem[] = ABOUT_PAGES.filter((slug) => slug === 'about' || published.has(slug)).map((slug) => ({
    label: published.get(slug) ?? 'عن الجمعية',
    to: aboutPath(slug),
  }));
  aboutItems.push({ label: 'الإصدارات والتقارير', to: '/publications' });

  const mediaItems: NavLinkItem[] = [
    { label: 'الأخبار', to: '/news' },
    { label: 'معرض الصور', to: '/gallery' },
  ];
  if (published.has('awareness')) mediaItems.push({ label: published.get('awareness') ?? 'ركن التوعية', to: '/awareness' });

  return [
    { label: 'الرئيسية', to: '/' },
    { label: 'عن الجمعية', items: aboutItems },
    { label: 'المبادرات', to: '/initiatives' },
    { label: 'المركز الإعلامي', items: mediaItems },
    { label: 'الشركاء', to: '/partners' },
    { label: 'تواصل معنا', to: '/contact' },
  ];
}

/** صفحات مخصصة أضافتها الجمعية واختارت ظهورها في القائمة (تظهر في التذييل) */
export function extraMenuPages(site: PublicSite | undefined): NavLinkItem[] {
  return (site?.menu_pages ?? []).filter((p) => !RESERVED_PAGES.has(p.slug)).map((p) => ({ label: p.title, to: pagePath(p.slug) }));
}

export function isActivePath(pathname: string, to: string) {
  if (to === '/') return pathname === '/';
  return pathname === to || pathname.startsWith(`${to}/`);
}
