import { formatDate, formatInteger, formatPercent } from '@albaraka/shared';
import { Markdown } from '@albaraka/ui';
import { CalendarDays, MapPin } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { InitiativeTags, NewsCard } from '@/components/Cards';
import { Img } from '@/components/Media';
import { PageHeader } from '@/components/PageHeader';
import { ShareBar } from '@/components/ShareBar';
import { ErrorBlock, NotFoundBlock, Shimmer } from '@/components/States';
import { mediaUrl } from '@/lib/api';
import { useInitiative } from '@/lib/queries';
import { useSeo } from '@/lib/seo';

function Figure({ label, value, children }: { label: string; value: ReactNode; children?: ReactNode }) {
  return (
    <div className="py-5 first:pt-0">
      <dt className="text-[14px] text-stone-500">{label}</dt>
      <dd className="mt-1 font-display text-[30px] font-bold leading-tight tabular-nums text-brand-900">{value}</dd>
      {children}
    </div>
  );
}

export default function InitiativePage() {
  const { slug = '' } = useParams();
  const { data: item, isLoading, isError, refetch } = useInitiative(slug);
  useSeo({ title: item?.title ?? 'مبادرة', description: item?.summary, image: mediaUrl(item?.cover_path) });

  if (isLoading) {
    return (
      <div className="container-site space-y-6 py-16">
        <Shimmer className="h-12 w-1/2" />
        <Shimmer className="aspect-[21/9]" />
      </div>
    );
  }
  if (isError) {
    return (
      <div className="container-site py-16">
        <ErrorBlock onRetry={() => void refetch()} />
      </div>
    );
  }
  if (!item) return <NotFoundBlock title="المبادرة غير موجودة" backTo="/initiatives" backLabel="كل المبادرات" />;

  const progress = item.target_meals ? Math.min(100, (item.meals_saved / item.target_meals) * 100) : null;
  const period = [item.start_date ? formatDate(item.start_date) : null, item.end_date ? formatDate(item.end_date) : null].filter(Boolean);

  return (
    <>
      <PageHeader title={item.title} description={item.summary} crumbs={[{ label: 'المبادرات', to: '/initiatives' }, { label: item.title }]}>
        <div className="mt-5">
          <InitiativeTags item={item} />
        </div>
      </PageHeader>

      <div className="container-site grid gap-12 py-12 sm:py-16 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          <Img path={item.cover_path} alt={item.title} ratio="aspect-[16/9]" className="rounded-[28px]" eager />
          <div className="measure mt-10">
            {item.description ? <Markdown source={item.description} className="prose-site" /> : <p className="prose-site">{item.summary}</p>}
          </div>
          <div className="mt-10">
            <ShareBar title={item.title} />
          </div>
        </div>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <dl className="divide-y divide-stone-200 rounded-[28px] border border-stone-200 p-6">
            <Figure label="وجبات حُفظت ضمن المبادرة" value={formatInteger(item.meals_saved)}>
              {progress !== null && item.target_meals ? (
                <div className="mt-3">
                  <div
                    className="h-2 overflow-hidden rounded-full bg-stone-100"
                    role="progressbar"
                    aria-valuenow={Math.round(progress)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="نسبة الإنجاز من المستهدف"
                  >
                    <div className="h-full rounded-full bg-brand-600" style={{ width: `${progress}%` }} />
                  </div>
                  <p className="mt-2 text-[14px] text-stone-500">
                    {formatPercent(progress)} من المستهدف ({formatInteger(item.target_meals)} وجبة)
                  </p>
                </div>
              ) : null}
            </Figure>
            <Figure label="وجبات وُزّعت على الأسر" value={formatInteger(item.meals_distributed)} />
            {item.location || period.length ? (
              <div className="space-y-2 pt-5 text-[15px] text-stone-700">
                {item.location ? (
                  <p className="flex items-center gap-2">
                    <MapPin className="size-4 text-brand-600" aria-hidden />
                    {item.location}
                  </p>
                ) : null}
                {period.length ? (
                  <p className="flex items-center gap-2">
                    <CalendarDays className="size-4 text-brand-600" aria-hidden />
                    {period.join(' إلى ')}
                  </p>
                ) : null}
              </div>
            ) : null}
          </dl>
          <Link to="/volunteer" className="btn-palm mt-5 w-full">
            تطوّع في هذه المبادرة
          </Link>
        </aside>
      </div>

      {item.albums.length ? (
        <section className="border-t border-stone-100 bg-leaf">
          <div className="container-site py-14">
            <h2 className="text-[28px] font-bold">صور المبادرة</h2>
            <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {item.albums.map((album) => (
                <li key={album.slug} className="group relative">
                  <Img path={album.cover_path} alt="" ratio="aspect-[3/2]" className="rounded-3xl" />
                  <h3 className="mt-4 text-[19px] font-bold">
                    <Link to={`/gallery/${album.slug}`} className="after:absolute after:inset-0 group-hover:text-brand-700">
                      {album.title}
                    </Link>
                  </h3>
                  {album.event_date ? <p className="mt-1 text-[14px] text-stone-500">{formatDate(album.event_date)}</p> : null}
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {item.news.length ? (
        <section className="container-site py-14">
          <h2 className="text-[28px] font-bold">أخبار المبادرة</h2>
          <div className="mt-8 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {item.news.slice(0, 3).map((n) => (
              <NewsCard key={n.id} item={n} />
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}
