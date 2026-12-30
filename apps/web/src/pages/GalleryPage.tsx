import { formatDate, formatInteger } from '@albaraka/shared';
import { cn } from '@albaraka/ui';
import { Link, useSearchParams } from 'react-router';
import { Img } from '@/components/Media';
import { PageHeader } from '@/components/PageHeader';
import { EmptyBlock, ErrorBlock, Shimmer } from '@/components/States';
import { useAlbums } from '@/lib/queries';
import { useSeo } from '@/lib/seo';

export default function GalleryPage() {
  const [params, setParams] = useSearchParams();
  const category = params.get('category') ?? '';
  const { data, isLoading, isError, refetch } = useAlbums();
  useSeo({ title: 'معرض الصور', description: 'ألبومات صور من مبادرات جمعية البركة لحفظ النعمة وفرقها التطوعية.' });

  const albums = (data?.albums ?? []).filter((a) => !category || a.category_slug === category);
  const categories = data?.categories ?? [];

  return (
    <>
      <PageHeader title="معرض الصور" description="لقطات من الاستلام والفرز والتوزيع، ومن برامج التوعية والتطوع." crumbs={[{ label: 'المركز الإعلامي' }, { label: 'معرض الصور' }]} />
      <div className="container-site py-12 sm:py-16">
        {categories.length > 1 ? (
          <div role="group" aria-label="تصفية الألبومات" className="flex flex-wrap gap-2">
            {[{ slug: '', name: 'كل الألبومات' }, ...categories].map((c) => (
              <button
                key={c.slug || 'all'}
                type="button"
                aria-pressed={category === c.slug}
                onClick={() => setParams(c.slug ? { category: c.slug } : {}, { replace: true })}
                className={cn(
                  'rounded-full border px-4 py-2 text-[15px] font-semibold transition-colors',
                  category === c.slug ? 'border-brand-700 bg-brand-700 text-white' : 'border-line bg-white text-ink hover:border-brand-700 hover:text-brand-700',
                )}
              >
                {c.name}
              </button>
            ))}
          </div>
        ) : null}

        {isError ? (
          <div className="mt-10">
            <ErrorBlock onRetry={() => void refetch()} />
          </div>
        ) : isLoading ? (
          <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Shimmer key={i} className="aspect-[4/3]" />
            ))}
          </div>
        ) : albums.length === 0 ? (
          <div className="mt-10">
            <EmptyBlock title="لا توجد ألبومات بعد">ستُضاف صور الأعمال الميدانية هنا قريبًا.</EmptyBlock>
          </div>
        ) : (
          <ul className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {albums.map((album) => (
              <li key={album.slug} className="group relative">
                <Img path={album.cover_path} alt="" ratio="aspect-[4/3]" className="rounded-3xl" />
                <h2 className="mt-5 text-[21px] font-extrabold">
                  <Link to={`/gallery/${album.slug}`} className="after:absolute after:inset-0 group-hover:text-brand-700">
                    {album.title}
                  </Link>
                </h2>
                <p className="mt-1 flex flex-wrap gap-x-4 text-[14px] text-muted">
                  <span>
                    <span className="tabular-nums">{formatInteger(album.items_count)}</span> {album.items_count === 1 ? 'صورة' : 'صور'}
                  </span>
                  {album.event_date ? <time dateTime={album.event_date}>{formatDate(album.event_date)}</time> : null}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
