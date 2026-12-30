import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { env } from '@/env';
import { SURPLUS_MESSAGE, telLink, whatsappLink } from '@/lib/contact';
import { useSite } from '@/lib/queries';
import { ABOUT_PAGES, aboutPath, extraMenuPages } from './nav';

const SOCIAL_LABELS: Record<string, string> = {
  x: 'إكس',
  instagram: 'إنستقرام',
  snapchat: 'سناب شات',
  tiktok: 'تيك توك',
  youtube: 'يوتيوب',
  whatsapp_channel: 'قناة واتساب',
};

function FooterLinks({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="font-display text-[17px] font-bold text-white">{title}</h2>
      <ul className="mt-4 space-y-2.5 text-[15px]">{children}</ul>
    </div>
  );
}

function FLink({ to, children, external }: { to: string; children: ReactNode; external?: boolean }) {
  const className = 'text-white/75 transition-colors hover:text-white';
  return (
    <li>
      {external ? (
        <a href={to} target="_blank" rel="noreferrer" className={className}>
          {children}
        </a>
      ) : (
        <Link to={to} className={className}>
          {children}
        </Link>
      )}
    </li>
  );
}

export function Footer() {
  const { data: site } = useSite();
  const identity = site?.settings['site.identity'];
  const contact = site?.settings['site.contact'];
  const social = Object.entries(site?.settings['site.social'] ?? {}).filter(([, url]) => typeof url === 'string' && /^https?:\/\//.test(url));
  const published = new Map((site?.pages ?? []).map((p) => [p.slug, p.title]));
  const surplus = whatsappLink(contact, SURPLUS_MESSAGE);
  const tel = telLink(contact?.phone);
  const adminUrl = (import.meta.env.VITE_ADMIN_URL as string | undefined) ?? '';
  const year = new Date().getFullYear();

  return (
    <footer className="bg-night text-white/80">
      <div className="container-site grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
        <div>
          <img src={`${env.base}brand/logo-white.png`} alt="جمعية البركة لحفظ النعمة في محافظة بيش" className="h-28 w-auto" width={119} height={112} loading="lazy" />
          <p className="mt-5 max-w-sm text-[15px] leading-8 text-white/75">
            {identity?.description ?? 'جمعية أهلية في محافظة بيش تحفظ فائض الطعام وتوصله لمستحقيه.'}
          </p>
          {identity?.license_no ? <p className="mt-3 text-[14px] text-white/60">رقم الترخيص: <span className="ltr-nums">{identity.license_no}</span></p> : null}
        </div>

        <FooterLinks title="الجمعية">
          {ABOUT_PAGES.filter((slug) => slug === 'about' || published.has(slug)).map((slug) => (
            <FLink key={slug} to={aboutPath(slug)}>
              {published.get(slug) ?? 'عن الجمعية'}
            </FLink>
          ))}
          <FLink to="/publications">الإصدارات والتقارير</FLink>
          {extraMenuPages(site).map((p) => (
            <FLink key={p.to} to={p.to}>
              {p.label}
            </FLink>
          ))}
        </FooterLinks>

        <FooterLinks title="شارك معنا">
          {surplus ? (
            <FLink to={surplus} external>
              بلّغ عن فائض طعام
            </FLink>
          ) : null}
          <FLink to="/volunteer">سجّل متطوعًا</FLink>
          <FLink to="/partners#join">كن شريكًا</FLink>
          <FLink to="/contact">تواصل معنا</FLink>
          {adminUrl ? (
            <li>
              <a href={adminUrl} className="text-white/75 transition-colors hover:text-white">
                دخول فريق الجمعية
              </a>
            </li>
          ) : null}
        </FooterLinks>

        <div>
          <h2 className="font-display text-[17px] font-bold text-white">التواصل</h2>
          <ul className="mt-4 space-y-3 text-[15px]">
            {contact?.phone && tel ? (
              <li className="flex items-center gap-3">
                <Phone className="size-4 shrink-0 text-accent-300" aria-hidden />
                <a href={tel} className="ltr-nums hover:text-white">
                  {contact.phone}
                </a>
              </li>
            ) : null}
            {whatsappLink(contact) ? (
              <li className="flex items-center gap-3">
                <MessageCircle className="size-4 shrink-0 text-accent-300" aria-hidden />
                <a href={whatsappLink(contact) ?? undefined} target="_blank" rel="noreferrer" className="hover:text-white">
                  واتساب الجمعية
                </a>
              </li>
            ) : null}
            {contact?.email ? (
              <li className="flex items-center gap-3">
                <Mail className="size-4 shrink-0 text-accent-300" aria-hidden />
                <a href={`mailto:${contact.email}`} className="hover:text-white" dir="ltr">
                  {contact.email}
                </a>
              </li>
            ) : null}
            {contact?.address ? (
              <li className="flex items-start gap-3">
                <MapPin className="mt-1.5 size-4 shrink-0 text-accent-300" aria-hidden />
                {contact.map_url ? (
                  <a href={contact.map_url} target="_blank" rel="noreferrer" className="hover:text-white">
                    {contact.address}
                  </a>
                ) : (
                  <span>{contact.address}</span>
                )}
              </li>
            ) : null}
            {contact?.working_hours ? (
              <li className="flex items-start gap-3">
                <Clock className="mt-1.5 size-4 shrink-0 text-accent-300" aria-hidden />
                <span>{contact.working_hours}</span>
              </li>
            ) : null}
          </ul>
          {social.length ? (
            <ul className="mt-6 flex flex-wrap gap-2" aria-label="حسابات الجمعية">
              {social.map(([key, url]) => (
                <li key={key}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex rounded-full border border-white/20 px-3 py-1 text-[13px] text-white/80 transition-colors hover:border-white/60 hover:text-white"
                  >
                    {SOCIAL_LABELS[key] ?? key}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-site flex flex-col gap-2 py-6 text-[13px] text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © <span className="ltr-nums">{year}</span> {identity?.name ?? 'جمعية البركة لحفظ النعمة'}. جميع الحقوق محفوظة.
          </p>
          <p>تطوير مؤسسة الموجات المتقدمة</p>
        </div>
      </div>
    </footer>
  );
}
