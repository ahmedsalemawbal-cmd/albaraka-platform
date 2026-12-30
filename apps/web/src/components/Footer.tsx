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

const linkClass = 'text-[#d9e8df] transition-colors hover:text-accent-400';

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="text-[17px] font-extrabold text-white">{title}</h2>
      <ul className="mt-4 space-y-3 text-[15px]">{children}</ul>
    </div>
  );
}

function FLink({ to, children, external }: { to: string; children: ReactNode; external?: boolean }) {
  return (
    <li>
      {external ? (
        <a href={to} target="_blank" rel="noreferrer" className={linkClass}>
          {children}
        </a>
      ) : (
        <Link to={to} className={linkClass}>
          {children}
        </Link>
      )}
    </li>
  );
}

function ContactRow({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-start gap-2.5">
      <span className="mt-[5px] shrink-0 text-accent-400">{icon}</span>
      <span className="min-w-0">{children}</span>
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
  const whatsapp = whatsappLink(contact);
  const tel = telLink(contact?.phone);
  const adminUrl = (import.meta.env.VITE_ADMIN_URL as string | undefined) ?? '';
  const year = new Date().getFullYear();

  return (
    <footer className="pat-light bg-night text-[#cfe1d6]">
      <div className="container-site grid gap-11 pt-[72px] pb-11 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.35fr]">
        <div>
          <img
            src={`${env.base}brand/logo-white.png`}
            alt="جمعية البركة لحفظ النعمة في محافظة بيش"
            className="h-[110px] w-auto"
            width={117}
            height={110}
            loading="lazy"
          />
          <p className="mt-5 max-w-[340px] text-[15px] leading-[1.95]">
            {identity?.description ?? 'جمعية أهلية في محافظة بيش تحفظ فائض الطعام وتوصله لمستحقيه.'}
          </p>
          {identity?.license_no ? (
            <p className="mt-3 text-[14px] text-[#9fc2ad]">
              رقم الترخيص <span className="ltr-nums">{identity.license_no}</span>
            </p>
          ) : null}
        </div>

        <Column title="روابط سريعة">
          {ABOUT_PAGES.filter((slug) => slug === 'about' || published.has(slug)).map((slug) => (
            <FLink key={slug} to={aboutPath(slug)}>
              {published.get(slug) ?? 'عن الجمعية'}
            </FLink>
          ))}
          <FLink to="/initiatives">المبادرات</FLink>
          <FLink to="/news">الأخبار</FLink>
          <FLink to="/gallery">معرض الصور</FLink>
          <FLink to="/publications">الإصدارات والتقارير</FLink>
          {extraMenuPages(site).map((p) => (
            <FLink key={p.to} to={p.to}>
              {p.label}
            </FLink>
          ))}
        </Column>

        <Column title="شارك معنا">
          {surplus ? (
            <FLink to={surplus} external>
              بلّغ عن فائض
            </FLink>
          ) : (
            <FLink to="/contact">بلّغ عن فائض</FLink>
          )}
          <FLink to="/volunteer">سجّل متطوعًا</FLink>
          <FLink to="/partners#join">اطلب شراكة</FLink>
          <FLink to="/contact">تواصل معنا</FLink>
          {adminUrl ? (
            <li>
              <a href={adminUrl} className={linkClass}>
                دخول فريق الجمعية
              </a>
            </li>
          ) : null}
        </Column>

        <div>
          <h2 className="text-[17px] font-extrabold text-white">تواصل معنا</h2>
          <ul className="mt-4 space-y-3 text-[15px]">
            {contact?.email ? (
              <ContactRow icon={<Mail className="size-[18px]" aria-hidden />}>
                <a href={`mailto:${contact.email}`} className={linkClass} dir="ltr">
                  {contact.email}
                </a>
              </ContactRow>
            ) : null}
            {whatsapp ? (
              <ContactRow icon={<MessageCircle className="size-[18px]" aria-hidden />}>
                <a href={whatsapp} target="_blank" rel="noreferrer" className={linkClass}>
                  واتساب الجمعية
                </a>
              </ContactRow>
            ) : null}
            {contact?.phone && tel ? (
              <ContactRow icon={<Phone className="size-[18px]" aria-hidden />}>
                <a href={tel} className={`${linkClass} ltr-nums`}>
                  {contact.phone}
                </a>
              </ContactRow>
            ) : null}
            {contact?.address ? (
              <ContactRow icon={<MapPin className="size-[18px]" aria-hidden />}>
                {contact.map_url ? (
                  <a href={contact.map_url} target="_blank" rel="noreferrer" className={linkClass}>
                    {contact.address}
                  </a>
                ) : (
                  contact.address
                )}
              </ContactRow>
            ) : null}
            {contact?.working_hours ? (
              <ContactRow icon={<Clock className="size-[18px]" aria-hidden />}>{contact.working_hours}</ContactRow>
            ) : null}
          </ul>
          {social.length ? (
            <ul className="mt-5 flex flex-wrap gap-2" aria-label="حسابات الجمعية">
              {social.map(([key, url]) => (
                <li key={key}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex rounded-full border border-white/25 px-3.5 py-1.5 text-[13.5px] font-semibold text-[#d9e8df] transition-colors hover:border-accent-400 hover:text-accent-400"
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
        <div className="container-site flex flex-col gap-2 py-5 text-[13.5px] text-[#9fc2ad] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © <span className="ltr-nums">{year}</span> {identity?.name ?? 'جمعية البركة لحفظ النعمة'}. جميع الحقوق محفوظة.
          </p>
          <p>تطوير مؤسسة الموجات المتقدمة</p>
        </div>
      </div>
    </footer>
  );
}
