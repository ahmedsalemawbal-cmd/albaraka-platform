import { useEffect } from 'react';
import { env } from '@/env';

const SITE = 'جمعية البركة لحفظ النعمة';
const DEFAULT_DESCRIPTION =
  'جمعية البركة لحفظ النعمة في محافظة بيش: نحفظ فائض الطعام ونوصله لمستحقيه مع المتطوعين والشركاء، ونحد من الهدر الغذائي.';

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

/** عنوان الصفحة ووصفها وصورة المشاركة. يُستدعى في كل صفحة. */
export function useSeo({ title, description, image }: { title?: string | null; description?: string | null; image?: string | null }) {
  useEffect(() => {
    const fullTitle = title ? `${title} | ${SITE}` : `${SITE} · محافظة بيش`;
    const desc = (description ?? DEFAULT_DESCRIPTION).replace(/\s+/g, ' ').slice(0, 300);
    document.title = fullTitle;
    setMeta('name', 'description', desc);
    setMeta('property', 'og:title', title ?? SITE);
    setMeta('property', 'og:description', desc);
    setMeta('property', 'og:url', window.location.href);
    if (image) setMeta('property', 'og:image', new URL(image, window.location.href).href);
    const canonical = env.siteUrl ? `${env.siteUrl}${window.location.pathname}` : window.location.href;
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'canonical';
      document.head.appendChild(link);
    }
    link.href = canonical;
  }, [title, description, image]);
}
