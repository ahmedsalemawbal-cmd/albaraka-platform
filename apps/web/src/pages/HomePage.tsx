import { formatInteger, labelOf, PARTNER_TYPE, type PublicMedia, type PublicStats } from '@albaraka/shared';
import { cn } from '@albaraka/ui';
import {
  CircleCheck,
  ClipboardCheck,
  Heart,
  House,
  Leaf,
  MapPin,
  MessageCircle,
  Package,
  ShieldCheck,
  Truck,
  Users,
  Utensils,
  Wheat,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { InitiativeCard, NewsCard, SectionHead } from '@/components/Cards';
import { SurplusLink } from '@/components/Header';
import { Lightbox } from '@/components/Lightbox';
import { Img, PartnerMark } from '@/components/Media';
import { ErrorBlock, Shimmer } from '@/components/States';
import { env } from '@/env';
import { mediaUrl } from '@/lib/api';
import { SURPLUS_MESSAGE, whatsappLink } from '@/lib/contact';
import { useHome, useSite } from '@/lib/queries';
import { useSeo } from '@/lib/seo';

const brandImg = (name: string) => `${env.base}brand/${name}`;

/** يكسر عنوان «نحفظ النعمة.. ونوصلها لمستحقيها» إلى سطرين عند النقطتين كما في التصميم */
function HeroTitle({ text }: { text: string }) {
  const at = text.indexOf('..');
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at + 2)}
      <br className="hidden sm:block" /> {text.slice(at + 2).trim()}
    </>
  );
}

function Hero({ stats }: { stats: PublicStats | undefined }) {
  const { data: site } = useSite();
  const hero = site?.settings['site.hero'];
  const identity = site?.settings['site.identity'];
  return (
    <section aria-labelledby="hero-title" className="pat-light relative overflow-hidden bg-night text-white">
      <img
        src={brandImg('logo-mark-white.png')}
        alt=""
        aria-hidden
        className="pointer-events-none absolute -top-14 -end-16 h-[620px] w-auto opacity-[0.06] select-none"
      />
      <div className="container-site relative flex flex-wrap items-center gap-14 pt-14 pb-36 sm:pt-20 sm:pb-40">
        <div className="min-w-0 flex-[1_1_480px]">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.08] px-3.5 py-1.5 text-[14px] font-bold text-[#f6d7ad]">
            <Wheat className="size-4" aria-hidden />
            جمعية أهلية لحفظ النعمة في {identity?.city ?? 'محافظة بيش'}
          </span>
          <h1 id="hero-title" className="mt-5 text-[34px] leading-[1.3] font-black tracking-[-0.5px] text-white min-[400px]:text-[38px] sm:text-[50px] lg:text-[60px]">
            <HeroTitle text={hero?.title || 'نحفظ النعمة.. ونوصلها لمستحقيها'} />
          </h1>
          <p className="mt-5 max-w-[560px] text-[17px] leading-[1.95] text-[#cfe1d6] sm:text-[18px]">
            {hero?.subtitle ||
              'نستلم فائض الطعام من الولائم والمطاعم والمخابز، نفحصه ونغلّفه، ثم نوصله لأسر محتاجة في اليوم نفسه، بأيدي متطوعين من أبناء المحافظة.'}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <SurplusLink className="btn-mango h-[58px] text-[17px]">
              <MessageCircle className="size-5" aria-hidden />
              {hero?.primary_cta || 'بلّغ عن فائض طعام'}
            </SurplusLink>
            <Link to="/volunteer" className="btn-glass h-[58px] text-[17px]">
              {hero?.secondary_cta || 'سجّل متطوعًا'}
            </Link>
          </div>
          <ul className="mt-9 flex flex-wrap gap-x-7 gap-y-3 text-[15px] font-semibold text-[#d9e8df]">
            {['استلام في نفس اليوم', 'فحص جودة لكل وجبة', 'توزيع يحفظ الكرامة'].map((point) => (
              <li key={point} className="inline-flex items-center gap-2">
                <CircleCheck className="size-5 text-accent-400" strokeWidth={2.2} aria-hidden />
                {point}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative hidden h-[520px] min-w-0 flex-[1_1_420px] md:block" aria-hidden>
          <div className="absolute top-0 start-9 h-[80%] w-[78%] rounded-[32px] border-2 border-accent-500/60" />
          <img
            src={brandImg('hero-1.jpg')}
            alt=""
            className="absolute top-6 start-0 h-[80%] w-[78%] rounded-[32px] object-cover shadow-[0_30px_60px_rgb(0_0_0/0.35)]"
            fetchPriority="high"
          />
          <img
            src={brandImg('hero-2.jpg')}
            alt=""
            loading="lazy"
            className="absolute end-0 bottom-0 aspect-square w-[44%] rounded-[26px] border-[6px] border-night object-cover shadow-[0_20px_40px_rgb(0_0_0/0.3)]"
          />
          <div className="absolute bottom-16 -start-5 flex items-center gap-3.5 rounded-[20px] bg-white px-5 py-4 text-ink shadow-[0_22px_44px_rgb(0_0_0/0.28)]">
            <span className="flex size-[50px] items-center justify-center rounded-[14px] bg-peach text-accent-600">
              <Utensils className="size-6" />
            </span>
            <span className="flex flex-col">
              <span className="text-[27px] leading-[1.15] font-black text-night">{stats ? formatInteger(stats.meals_saved) : '—'}</span>
              <span className="text-[13px] font-semibold text-muted">وجبة حُفظت من الهدر</span>
            </span>
          </div>
          {stats?.families ? (
            <div className="absolute top-11 end-2.5 rounded-full bg-accent-500 px-[18px] py-2.5 text-[14.5px] font-extrabold text-[#1a1206] shadow-[0_14px_28px_rgb(0_0_0/0.25)]">
              <span dir="ltr">+{formatInteger(stats.families)}</span> أسرة مستفيدة
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

const IMPACT: { key: keyof PublicStats; label: string; icon: LucideIcon; tone: 'green' | 'orange' }[] = [
  { key: 'meals_saved', label: 'وجبة حُفظت من الهدر', icon: Utensils, tone: 'green' },
  { key: 'kg_saved', label: 'كجم طعام أُنقذ', icon: Leaf, tone: 'orange' },
  { key: 'families', label: 'أسرة مستفيدة', icon: House, tone: 'green' },
  { key: 'volunteers', label: 'متطوع ومتطوعة', icon: Users, tone: 'orange' },
];

/** سجل الأثر: أرقام محسوبة من سجلات الاستلام والتوزيع، لا أرقام تسويقية ثابتة */
function ImpactCard({ stats }: { stats: PublicStats | undefined }) {
  return (
    <section aria-labelledby="impact-title" className="relative z-[2] -mt-[92px]">
      <div className="container-site">
        <h2 id="impact-title" className="sr-only">
          أثر الجمعية بالأرقام
        </h2>
        <dl className="grid gap-y-7 rounded-[28px] bg-white px-4 py-8 shadow-[0_26px_60px_rgb(11_61_35/0.14)] sm:grid-cols-2 lg:grid-cols-4 lg:py-[34px]">
          {IMPACT.map(({ key, label, icon: Icon, tone }, i) => (
            <div
              key={key}
              className={cn(
                'flex min-w-0 items-center gap-4 px-5',
                i > 0 && 'lg:border-s lg:border-[#e6eee9]',
                i % 2 === 1 && 'sm:border-s sm:border-[#e6eee9]',
              )}
            >
              <span
                className={cn(
                  'flex size-[60px] flex-none items-center justify-center rounded-[18px]',
                  tone === 'green' ? 'bg-mint text-brand-700' : 'bg-peach text-accent-600',
                )}
              >
                <Icon className="size-7" aria-hidden />
              </span>
              <div className="flex min-w-0 flex-col-reverse">
                <dt className="text-[15px] font-semibold text-soft">{label}</dt>
                <dd className="text-[34px] leading-[1.15] font-black text-night">
                  {stats ? formatInteger(stats[key]) : <Shimmer className="my-1 h-9 w-24" />}
                </dd>
              </div>
            </div>
          ))}
        </dl>
        <p className="mx-1.5 mt-3 text-[12.5px] text-muted">تُحسب هذه الأرقام تلقائيًا من سجلات الاستلام والتوزيع لدى الجمعية.</p>
      </div>
    </section>
  );
}

const PILLARS: { title: string; text: string; icon: LucideIcon }[] = [
  { title: 'شبكة استلام سريعة', text: 'فرق ميدانية تستلم الفائض من الولائم والمطاعم والمخابز في وقته.', icon: Truck },
  { title: 'سلامة الغذاء أولًا', text: 'كل وجبة تُفحص قبل تغليفها، ولا يُوزّع إلا الصالح.', icon: ShieldCheck },
  { title: 'كرامة المستفيد', text: 'تغليف نظيف وتوزيع منظم لأسر مسجلة لدى الجمعية.', icon: Heart },
];

function About() {
  const { data: site } = useSite();
  const identity = site?.settings['site.identity'];
  return (
    <section aria-labelledby="about-title" className="py-20 sm:pt-[110px] sm:pb-[100px]">
      <div className="container-site flex flex-wrap items-center gap-16">
        <div className="min-w-0 flex-[1_1_460px]">
          <span className="pill">عن الجمعية</span>
          <h2 id="about-title" className="section-title mt-4">
            جمعية أهلية تحفظ فائض الطعام وتوصله لمستحقيه بكرامة
          </h2>
          <p className="mt-4 text-[17px] leading-[1.95] text-body">
            {identity?.description ||
              'جمعية البركة لحفظ النعمة جمعية أهلية في محافظة بيش، تجمع جهود المجتمع في الحد من الهدر الغذائي، وتوصل الطعام الصالح إلى الأسر المستحقة بأمان وكرامة.'}
          </p>
          <ul className="mt-7 flex flex-col gap-[18px]">
            {PILLARS.map(({ title, text, icon: Icon }) => (
              <li key={title} className="flex items-start gap-4">
                <span className="flex size-[52px] flex-none items-center justify-center rounded-2xl bg-brand-700 text-white">
                  <Icon className="size-6" aria-hidden />
                </span>
                <span>
                  <span className="block text-[18px] font-extrabold text-ink">{title}</span>
                  <span className="mt-0.5 block text-[15.5px] leading-[1.8] text-soft">{text}</span>
                </span>
              </li>
            ))}
          </ul>
          <Link to="/about" className="btn-palm mt-8 h-[54px]">
            تعرّف على الجمعية
          </Link>
        </div>
        <div className="relative h-[380px] min-w-0 flex-[1_1_420px] sm:h-[480px]" aria-hidden>
          <img src={brandImg('about-1.jpg')} alt="" loading="lazy" className="absolute top-0 end-0 h-[78%] w-[80%] rounded-[30px] object-cover" />
          <img
            src={brandImg('about-2.jpg')}
            alt=""
            loading="lazy"
            className="absolute start-0 bottom-0 aspect-square w-1/2 rounded-[26px] border-8 border-white object-cover shadow-[0_22px_44px_rgb(11_61_35/0.18)]"
          />
          <div className="absolute top-7 start-1.5 flex items-center gap-2.5 rounded-[18px] bg-night px-[18px] py-3.5 text-white shadow-[0_18px_36px_rgb(11_61_35/0.25)]">
            <MapPin className="size-[22px] text-accent-400" />
            <span className="text-[15px] font-bold">نخدم {identity?.city ?? 'محافظة بيش'} وقراها</span>
          </div>
        </div>
      </div>
    </section>
  );
}

const STEPS: { title: string; text: string; icon: LucideIcon }[] = [
  { title: 'بلاغ من المانح', text: 'مطعم أو قاعة أو أسرة لديها طعام فائض صالح تتواصل معنا.', icon: MessageCircle },
  { title: 'الاستلام وفحص الجودة', text: 'يصل فريقنا الميداني ويتحقق من سلامة الطعام وصلاحيته.', icon: ClipboardCheck },
  { title: 'الفرز والتغليف', text: 'يُفرز الطعام ويُغلّف في عبوات نظيفة تحفظ كرامة المستفيد.', icon: Package },
  { title: 'التوزيع على الأسر', text: 'يصل إلى أسر مسجلة لدى الجمعية، غالبًا في اليوم نفسه.', icon: House },
];

/** مسار الوجبة: أربع مراحل متتابعة فعلًا، لذلك تحمل أرقامًا */
function MealJourney() {
  return (
    <section aria-labelledby="journey-title" className="pat-green bg-leaf py-20 sm:py-[100px]">
      <div className="container-site">
        <SectionHead
          center
          id="journey-title"
          eyebrow="مسار الوجبة"
          eyebrowTone="white"
          title="كيف تصل الوجبة من المائدة إلى المستحق؟"
          description="أربع خطوات يمر بها كل بلاغ فائض، من لحظة تواصلك معنا حتى يصل الطعام لبيت أسرة محتاجة."
        />
        <div className="relative mt-14">
          <div aria-hidden className="absolute inset-x-[12.5%] top-[46px] hidden border-t-2 border-dashed border-[#b4d2bf] lg:block" />
          <ol className="relative grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ title, text, icon: Icon }, i) => {
            const last = i === STEPS.length - 1;
            return (
              <li key={title} className="relative text-center">
                <span
                  className={cn(
                    'relative mx-auto flex size-[92px] items-center justify-center rounded-full',
                    last ? 'bg-brand-700 text-white shadow-[0_14px_30px_rgb(11_61_35/0.22)]' : 'bg-white text-brand-700 shadow-[0_14px_30px_rgb(11_61_35/0.12)]',
                  )}
                >
                  <Icon className="size-9" strokeWidth={1.8} aria-hidden />
                  <span className="absolute -top-1 -start-1 flex size-8 items-center justify-center rounded-full bg-accent-500 text-[15px] font-black text-[#1a1206]">
                    {i + 1}
                  </span>
                </span>
                <h3 className="mt-5 text-[19px] font-extrabold text-ink">{title}</h3>
                <p className="mx-auto mt-2 max-w-[240px] text-[15px] leading-[1.85] text-soft">{text}</p>
              </li>
            );
          })}
          </ol>
        </div>
      </div>
    </section>
  );
}

function Initiatives() {
  const { data, isLoading } = useHome();
  const list = (data?.initiatives ?? []).slice(0, 3);
  if (!isLoading && list.length === 0) return null;
  return (
    <section aria-labelledby="initiatives-title" className="py-20 sm:py-[100px]">
      <div className="container-site">
        <SectionHead
          id="initiatives-title"
          eyebrow="مبادراتنا"
          title="برامج ميدانية تحفظ النعمة كل يوم"
          action={
            <Link to="/initiatives" className="btn-line">
              كل المبادرات
            </Link>
          }
        />
        <ul className="mt-10 grid gap-[26px] md:grid-cols-2 lg:grid-cols-3">
          {isLoading
            ? Array.from({ length: 3 }).map((_, i) => (
                <li key={i}>
                  <Shimmer className="h-[460px] rounded-3xl" />
                </li>
              ))
            : list.map((item) => (
                <li key={item.id}>
                  <InitiativeCard item={item} />
                </li>
              ))}
        </ul>
      </div>
    </section>
  );
}

function JoinUs() {
  const { data: site } = useSite();
  const hasWhatsapp = Boolean(whatsappLink(site?.settings['site.contact'], SURPLUS_MESSAGE));
  return (
    <section aria-label="شارك معنا" className="pb-20 sm:pb-[100px]">
      <div className="container-site grid gap-6 lg:grid-cols-2">
        <div className="relative overflow-hidden rounded-[28px] bg-accent-500 px-7 py-10 text-[#1a1206] sm:px-11 sm:py-[46px]">
          <Wheat aria-hidden className="absolute -end-10 -bottom-12 size-[260px] text-[#1a1206] opacity-[0.09]" strokeWidth={1.2} />
          <span className="relative flex size-[62px] items-center justify-center rounded-[18px] bg-[#1a1206]/10">
            <MessageCircle className="size-[30px]" aria-hidden />
          </span>
          <h2 className="relative mt-5 text-[26px] leading-[1.4] font-black text-[#1a1206] sm:text-[32px]">عندك فائض من وليمة أو مطعم؟</h2>
          <p className="relative mt-3 max-w-[470px] text-[16.5px] leading-[1.9] font-medium text-[#3a2608]">
            أرسل لنا نوع الطعام والكمية والموقع، ويتواصل معك فريق الاستلام في أقرب وقت. لا نترك طعامًا صالحًا يُهدر.
          </p>
          <SurplusLink className="btn-night relative mt-6">
            <MessageCircle className="size-5" aria-hidden />
            {hasWhatsapp ? 'أرسل بلاغًا عبر واتساب' : 'تواصل معنا لترتيب الاستلام'}
          </SurplusLink>
        </div>
        <div className="pat-light relative overflow-hidden rounded-[28px] bg-brand-700 px-7 py-10 text-white sm:px-11 sm:py-[46px]">
          <span className="relative flex size-[62px] items-center justify-center rounded-[18px] bg-white/[0.12]">
            <Users className="size-[30px]" aria-hidden />
          </span>
          <h2 className="relative mt-5 text-[26px] leading-[1.4] font-black text-white sm:text-[32px]">ساعة من وقتك تصنع فرقًا</h2>
          <p className="relative mt-3 max-w-[470px] text-[16.5px] leading-[1.9] text-[#d9e8df]">
            انضم لفرق الاستلام والفرز والتوزيع والتوعية في الأوقات التي تناسبك، وتُسجَّل ساعاتك التطوعية في سجلك لدى الجمعية.
          </p>
          <Link to="/volunteer" className="btn-white relative mt-6">
            سجّل متطوعًا
          </Link>
        </div>
      </div>
    </section>
  );
}

function LatestNews() {
  const { data, isLoading } = useHome();
  const news = (data?.news ?? []).slice(0, 3);
  if (!isLoading && news.length === 0) return null;
  return (
    <section aria-labelledby="news-title" className="bg-[#f7faf8] py-20 sm:py-[100px]">
      <div className="container-site">
        <SectionHead
          id="news-title"
          eyebrow="المركز الإعلامي"
          title="آخر الأخبار والفعاليات"
          action={
            <Link to="/news" className="btn-line">
              كل الأخبار
            </Link>
          }
        />
        <ul className="mt-10 grid gap-[26px] md:grid-cols-2 lg:grid-cols-3">
          {isLoading
            ? Array.from({ length: 3 }).map((_, i) => (
                <li key={i}>
                  <Shimmer className="h-[400px] rounded-3xl" />
                </li>
              ))
            : news.map((item) => (
                <li key={item.id}>
                  <NewsCard item={item} />
                </li>
              ))}
        </ul>
      </div>
    </section>
  );
}

/** توزيع البلاطات حسب عدد الصور حتى لا تبقى خانات فارغة في الشبكة */
function tileClass(index: number, count: number) {
  if (count === 1) return 'col-span-2 row-span-2 md:col-span-4';
  if (count === 2) return 'col-span-2 row-span-2';
  if (index === 0) return 'col-span-2 row-span-2';
  if (count === 3) return 'col-span-2';
  if (count === 4 && index === 3) return 'col-span-2';
  return '';
}

function GalleryMosaic({ items }: { items: PublicMedia[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const images = items.filter((m) => m.media_type === 'image' && m.storage_path).slice(0, 5);
  if (images.length === 0) return null;
  return (
    <section aria-labelledby="gallery-title" className="py-20 sm:py-[100px]">
      <div className="container-site">
        <SectionHead
          id="gallery-title"
          eyebrow="من الميدان"
          title="لقطات من أعمال الجمعية"
          action={
            <Link to="/gallery" className="btn-line">
              معرض الصور
            </Link>
          }
        />
        <ul className="mt-10 grid auto-rows-[160px] grid-cols-2 gap-3 sm:auto-rows-[210px] sm:gap-4 md:grid-cols-4">
          {images.map((item, i) => (
            <li key={item.id} className={tileClass(i, images.length)}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                className="zoom relative block size-full overflow-hidden rounded-3xl text-start"
                aria-label={`عرض صورة: ${item.title ?? 'من أعمال الجمعية'}`}
              >
                <Img path={item.storage_path} alt="" ratio="" className="absolute inset-0" />
                {item.title ? (
                  <span
                    className={cn(
                      'absolute start-3.5 bottom-3.5 max-w-[calc(100%-1.75rem)] truncate rounded-[10px] bg-white px-3 py-1.5 text-[13.5px] font-extrabold text-ink',
                      i === 0 && images.length > 2 && 'sm:start-[18px] sm:bottom-[18px] sm:rounded-xl sm:px-3.5 sm:py-2 sm:text-[15px]',
                    )}
                  >
                    {item.title}
                  </span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      </div>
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
  const partners = (data?.partners ?? []).slice(0, 12);
  if (partners.length === 0) return null;
  return (
    <section aria-labelledby="partners-title" className="pb-20 sm:pb-[100px]">
      <div className="container-site">
        <SectionHead center id="partners-title" title="شركاء النعمة" description="جهات تشاركنا الأثر بالتوريد والرعاية والدعم." />
        <ul className="mt-10 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
          {partners.map((p, i) => (
            <li key={p.id} className="flex flex-col items-center rounded-[20px] border border-line px-4 py-6 text-center">
              <PartnerMark name={p.name} path={p.logo_path} type={p.partner_type} tone={i % 2 ? 'orange' : 'green'} />
              <span className="mt-3 text-[15.5px] leading-[1.6] font-extrabold text-ink">{p.name}</span>
              {p.partner_type ? <span className="text-[13px] text-muted">{labelOf(PARTNER_TYPE, p.partner_type)}</span> : null}
            </li>
          ))}
        </ul>
        <div className="mt-9 text-center">
          <Link to="/partners#join" className="btn-palm h-[54px]">
            اطلب شراكة مع الجمعية
          </Link>
        </div>
      </div>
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
      <Hero stats={data?.stats} />
      <ImpactCard stats={data?.stats} />
      <About />
      <MealJourney />
      {isError ? (
        <div className="container-site py-16">
          <ErrorBlock onRetry={() => void refetch()} />
        </div>
      ) : (
        <>
          <Initiatives />
          <JoinUs />
          <LatestNews />
          <GalleryMosaic items={data?.gallery ?? []} />
          <Partners />
        </>
      )}
    </>
  );
}
