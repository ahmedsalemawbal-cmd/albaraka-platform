import { formatInteger, type PublicMedia, type PublicStats } from '@albaraka/shared';
import { MessageCircle, Phone } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { InitiativeRow, InitiativeTags, NewsCard, SectionHead } from '@/components/Cards';
import { Lightbox } from '@/components/Lightbox';
import { MealRoute } from '@/components/MealRoute';
import { Img, PartnerMark } from '@/components/Media';
import { ErrorBlock, Shimmer } from '@/components/States';
import { env } from '@/env';
import { mediaUrl } from '@/lib/api';
import { SURPLUS_MESSAGE, telLink, whatsappLink } from '@/lib/contact';
import { useHome, useSite } from '@/lib/queries';
import { useSeo } from '@/lib/seo';

function Hero() {
  const { data: site } = useSite();
  const hero = site?.settings['site.hero'];
  const contact = site?.settings['site.contact'];
  const surplus = whatsappLink(contact, SURPLUS_MESSAGE);
  const tel = telLink(contact?.phone);
  return (
    <section className="container-site grid items-center gap-12 pt-10 pb-16 sm:pt-16 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pb-24">
      <div>
        <h1 className="text-[42px] font-bold leading-[1.3] sm:text-[60px] lg:text-[66px]">{hero?.title ?? 'نحفظ النعمة.. ونوصلها لمستحقيها'}</h1>
        <p className="measure mt-6 text-[19px] leading-9 text-stone-600">
          {hero?.subtitle ?? 'جمعية البركة لحفظ النعمة في محافظة بيش، نعمل مع المتطوعين والشركاء للحد من الهدر الغذائي.'}
        </p>
        <div className="mt-9 flex flex-wrap gap-3">
          {surplus ? (
            <a href={surplus} target="_blank" rel="noreferrer" className="btn-mango">
              <MessageCircle className="size-5" aria-hidden />
              {hero?.primary_cta || 'بلّغ عن فائض طعام'}
            </a>
          ) : (
            <Link to="/contact" className="btn-mango">
              {hero?.primary_cta || 'بلّغ عن فائض طعام'}
            </Link>
          )}
          <Link to="/volunteer" className="btn-line">
            {hero?.secondary_cta || 'سجّل متطوعًا'}
          </Link>
        </div>
        {contact?.phone && tel ? (
          <p className="mt-5 flex items-center gap-2 text-[15px] text-stone-600">
            <Phone className="size-4 text-brand-600" aria-hidden />
            تفضّل الاتصال؟
            <a href={tel} className="ltr-nums font-bold text-brand-800 hover:underline">
              {contact.phone}
            </a>
          </p>
        ) : null}
      </div>
      <MealRoute />
    </section>
  );
}

const LEDGER: { key: keyof PublicStats; label: string }[] = [
  { key: 'meals_saved', label: 'وجبة حُفظت من الهدر' },
  { key: 'kg_saved', label: 'كجم طعام أُنقذ' },
  { key: 'families', label: 'أسرة مستفيدة' },
  { key: 'volunteers', label: 'متطوع ومتطوعة' },
  { key: 'partners', label: 'شريك ومانح' },
];

/** سجل الأثر: أرقام محسوبة من سجلات الاستلام والتوزيع، لا أرقام تسويقية ثابتة */
function Ledger({ stats }: { stats: PublicStats | undefined }) {
  return (
    <section aria-labelledby="ledger-title" className="bg-night text-white">
      <div className="container-site grid gap-10 py-14 lg:grid-cols-[260px_1fr] lg:items-center">
        <div>
          <h2 id="ledger-title" className="font-display text-[28px] font-bold text-white">
            أثرنا حتى اليوم
          </h2>
          <p className="mt-2 text-[15px] leading-7 text-white/70">تُحسب هذه الأرقام تلقائيًا من سجلات الاستلام والتوزيع لدى الجمعية.</p>
        </div>
        <dl className="grid grid-cols-2 gap-y-8 sm:grid-cols-3 lg:grid-cols-5 lg:divide-x lg:divide-white/15">
          {LEDGER.map(({ key, label }) => (
            <div key={key} className="lg:px-6 lg:first:ps-0 lg:last:pe-0">
              <dt className="sr-only">{label}</dt>
              <dd className="font-display text-[34px] font-bold leading-none tabular-nums text-white sm:text-[40px]">
                {stats ? formatInteger(stats[key]) : <Shimmer className="h-10 w-24 bg-white/10" />}
              </dd>
              <dd className="mt-3 text-[15px] text-white/75">{label}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function Initiatives() {
  const { data, isLoading } = useHome();
  const list = data?.initiatives ?? [];
  const [featured, ...rest] = list;
  if (!isLoading && !featured) return null;
  return (
    <section className="container-site py-20 sm:py-24">
      <SectionHead
        title="مبادراتنا"
        description="برامج ميدانية لحفظ الفائض وإيصاله، وتوعية المجتمع بقيمة النعمة."
        action={
          <Link to="/initiatives" className="link-quiet">
            كل المبادرات
          </Link>
        }
      />
      {isLoading || !featured ? (
        <div className="mt-10 grid gap-8 lg:grid-cols-2">
          <Shimmer className="aspect-[4/3]" />
          <Shimmer className="h-80" />
        </div>
      ) : (
        <div className="mt-10 grid gap-x-14 gap-y-6 lg:grid-cols-[1.15fr_1fr]">
          <article className="group relative">
            <Img path={featured.cover_path} alt="" ratio="aspect-[4/3]" className="rounded-[28px]" eager />
            <div className="mt-6">
              <InitiativeTags item={featured} />
              <h3 className="mt-3 text-[28px] font-bold">
                <Link to={`/initiatives/${featured.slug}`} className="after:absolute after:inset-0 group-hover:text-brand-700">
                  {featured.title}
                </Link>
              </h3>
              {featured.summary ? <p className="measure mt-2 text-[17px] leading-8 text-stone-600">{featured.summary}</p> : null}
              {featured.target_meals ? (
                <p className="mt-4 text-[15px] text-stone-500">
                  المستهدف: <span className="font-bold tabular-nums text-brand-800">{formatInteger(featured.target_meals)}</span> وجبة
                </p>
              ) : null}
            </div>
          </article>
          <div className="divide-y divide-stone-200 border-t border-stone-200 lg:border-t-0">
            {rest.slice(0, 4).map((item) => (
              <InitiativeRow key={item.id} item={item} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function WaysToHelp() {
  const { data: site } = useSite();
  const surplus = whatsappLink(site?.settings['site.contact'], SURPLUS_MESSAGE);
  return (
    <section className="bg-leaf">
      <div className="container-site py-20 sm:py-24">
        <SectionHead title="كيف تشارك معنا؟" description="ثلاثة أبواب للمشاركة، اختر ما يناسبك." />
        <div className="mt-12 grid gap-10 md:grid-cols-3">
          <div className="border-t-2 border-accent-400 pt-6">
            <h3 className="text-[22px] font-bold">عندك فائض طعام؟</h3>
            <p className="mt-2 text-[16px] leading-8 text-stone-600">من وليمة أو مطعم أو مخبز. تواصل معنا وسنستلمه ونوصله لأسرة محتاجة في اليوم نفسه.</p>
            {surplus ? (
              <a href={surplus} target="_blank" rel="noreferrer" className="link-quiet mt-4 inline-block">
                بلّغ عبر واتساب
              </a>
            ) : (
              <Link to="/contact" className="link-quiet mt-4 inline-block">
                تواصل معنا
              </Link>
            )}
          </div>
          <div className="border-t-2 border-brand-300 pt-6">
            <h3 className="text-[22px] font-bold">ساعة من وقتك تصنع فرقًا</h3>
            <p className="mt-2 text-[16px] leading-8 text-stone-600">انضم لفرق الاستلام والفرز والتوزيع والتوعية، في الأوقات التي تناسبك.</p>
            <Link to="/volunteer" className="link-quiet mt-4 inline-block">
              سجّل متطوعًا
            </Link>
          </div>
          <div className="border-t-2 border-brand-300 pt-6">
            <h3 className="text-[22px] font-bold">شراكة تمتد أثرًا</h3>
            <p className="mt-2 text-[16px] leading-8 text-stone-600">للمطاعم والقاعات والفنادق والشركات والجهات الحكومية: توريد منتظم للفائض أو رعاية مبادرة.</p>
            <Link to="/partners#join" className="link-quiet mt-4 inline-block">
              اطلب شراكة
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function LatestNews() {
  const { data, isLoading } = useHome();
  const news = data?.news ?? [];
  if (!isLoading && news.length === 0) return null;
  const [lead, ...others] = news;
  return (
    <section className="container-site py-20 sm:py-24">
      <SectionHead
        title="آخر الأخبار"
        action={
          <Link to="/news" className="link-quiet">
            كل الأخبار
          </Link>
        }
      />
      {isLoading || !lead ? (
        <div className="mt-10 grid gap-10 lg:grid-cols-2">
          <Shimmer className="aspect-[16/10]" />
          <div className="space-y-6">
            <Shimmer className="h-28" />
            <Shimmer className="h-28" />
            <Shimmer className="h-28" />
          </div>
        </div>
      ) : (
        <div className="mt-10 grid gap-12 lg:grid-cols-[1.2fr_1fr]">
          <NewsCard item={lead} size="lg" />
          <div className="space-y-8">
            {others.slice(0, 3).map((item) => (
              <NewsCard key={item.id} item={item} size="sm" />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function GalleryStrip({ items }: { items: PublicMedia[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const images = items.filter((m) => m.media_type === 'image' && m.storage_path);
  if (images.length === 0) return null;
  return (
    <section className="border-t border-stone-100 py-20 sm:py-24">
      <div className="container-site">
        <SectionHead
          title="من الميدان"
          description="صور من أعمال فرق الجمعية ومتطوعيها."
          action={
            <Link to="/gallery" className="link-quiet">
              معرض الصور
            </Link>
          }
        />
      </div>
      <ul className="no-scrollbar bleed-x mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto">
        {images.map((item, i) => (
          <li key={item.id} className="w-[72vw] max-w-[340px] shrink-0 snap-start">
            <button type="button" onClick={() => setIndex(i)} className="block w-full overflow-hidden rounded-3xl text-start" aria-label={`عرض صورة: ${item.title ?? 'من أعمال الجمعية'}`}>
              <Img path={item.storage_path} alt={item.title ?? ''} ratio="aspect-[4/5]" className="transition-transform duration-500 hover:scale-[1.02]" />
            </button>
            {item.title ? <p className="mt-3 text-[15px] text-stone-600">{item.title}</p> : null}
          </li>
        ))}
      </ul>
      <Lightbox
        items={images.map((m) => ({ src: mediaUrl(m.storage_path), alt: m.title ?? 'من أعمال الجمعية', caption: m.caption }))}
        index={index}
        onIndexChange={setIndex}
        onClose={() => setIndex(null)}
      />
    </section>
  );
}

function Partners() {
  const { data } = useHome();
  const partners = data?.partners ?? [];
  if (partners.length === 0) return null;
  return (
    <section className="container-site pb-24">
      <SectionHead
        title="شركاء النعمة"
        description="جهات تشاركنا الأثر بالتوريد والرعاية والدعم."
        action={
          <Link to="/partners" className="link-quiet">
            كل الشركاء
          </Link>
        }
      />
      <ul className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {partners.slice(0, 12).map((p) => (
          <li key={p.id} className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-stone-200 px-4 py-8 text-center">
            <PartnerMark name={p.name} path={p.logo_path} type={p.partner_type} />
            <span className="text-[14px] font-semibold leading-6 text-stone-700">{p.name}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function HomePage() {
  const { data, isError, refetch } = useHome();
  const { data: site } = useSite();
  useSeo({ description: site?.settings['site.identity']?.description });

  const identity = site?.settings['site.identity'];
  const contact = site?.settings['site.contact'];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NGO',
    name: identity?.name ?? 'جمعية البركة لحفظ النعمة',
    description: identity?.description,
    url: env.siteUrl || undefined,
    logo: env.siteUrl ? `${env.siteUrl}/brand/logo.png` : undefined,
    email: contact?.email || undefined,
    telephone: contact?.phone || undefined,
    address: { '@type': 'PostalAddress', addressLocality: identity?.city ?? 'بيش', addressRegion: identity?.region ?? 'جازان', addressCountry: 'SA' },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <Hero />
      <Ledger stats={data?.stats} />
      {isError ? (
        <div className="container-site py-16">
          <ErrorBlock onRetry={() => void refetch()} />
        </div>
      ) : (
        <>
          <Initiatives />
          <WaysToHelp />
          <LatestNews />
          <GalleryStrip items={data?.gallery ?? []} />
          <Partners />
        </>
      )}
    </>
  );
}
