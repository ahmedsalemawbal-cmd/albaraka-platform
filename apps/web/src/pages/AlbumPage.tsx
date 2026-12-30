import { formatDate } from '@albaraka/shared';
import { Play } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { Lightbox, youtubeId } from '@/components/Lightbox';
import { Img } from '@/components/Media';
import { PageHeader } from '@/components/PageHeader';
import { ShareBar } from '@/components/ShareBar';
import { EmptyBlock, ErrorBlock, NotFoundBlock, Shimmer } from '@/components/States';
import { mediaUrl } from '@/lib/api';
import { useAlbum } from '@/lib/queries';
import { useSeo } from '@/lib/seo';

export default function AlbumPage() {
  const { slug = '' } = useParams();
  const { data: album, isLoading, isError, refetch } = useAlbum(slug);
  const [index, setIndex] = useState<number | null>(null);
  useSeo({ title: album?.title ?? 'ألبوم صور', description: album?.description, image: mediaUrl(album?.items[0]?.storage_path) });

  if (isLoading) {
    return (
      <div className="container-site grid gap-4 py-16 sm:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Shimmer key={i} className="aspect-square" />
        ))}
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
  if (!album) return <NotFoundBlock title="الألبوم غير موجود" backTo="/gallery" backLabel="معرض الصور" />;

  return (
    <>
      <PageHeader
        title={album.title}
        description={album.description}
        crumbs={[
          { label: 'معرض الصور', to: '/gallery' },
          { label: album.title },
        ]}
      >
        <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[15px] text-stone-600">
          {album.event_date ? <time dateTime={album.event_date}>{formatDate(album.event_date)}</time> : null}
          {album.initiative ? (
            <span>
              ضمن{' '}
              <Link to={`/initiatives/${album.initiative.slug}`} className="link-quiet">
                {album.initiative.title}
              </Link>
            </span>
          ) : null}
        </p>
      </PageHeader>
      <div className="container-site py-12 sm:py-16">
        {album.items.length === 0 ? (
          <EmptyBlock title="لا توجد صور في هذا الألبوم بعد" />
        ) : (
          <ul className={album.items.length > 6 ? 'columns-1 gap-4 sm:columns-2 lg:columns-3' : 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3'}>
            {album.items.map((item, i) => {
              // في الشبكة الصغيرة نوحّد الأبعاد، وفي العرض المتدرج نحترم أبعاد الصورة الأصلية
              const ratio = album.items.length > 6 && item.width && item.height ? `${item.width} / ${item.height}` : '4 / 3';
              const isVideo = item.media_type === 'video';
              const thumb = isVideo ? (item.thumbnail_path ?? null) : item.storage_path;
              const yt = isVideo ? youtubeId(item.video_url) : null;
              return (
                <li key={item.id} className="mb-4 break-inside-avoid">
                  <button
                    type="button"
                    onClick={() => setIndex(i)}
                    className="group relative block w-full overflow-hidden rounded-2xl text-start"
                    aria-label={`${isVideo ? 'تشغيل فيديو' : 'عرض صورة'}: ${item.title ?? album.title}`}
                  >
                    {thumb ? (
                      <Img path={thumb} alt={item.title ?? ''} ratio="" style={{ aspectRatio: ratio }} />
                    ) : yt ? (
                      <img src={`https://i.ytimg.com/vi/${yt}/hqdefault.jpg`} alt="" loading="lazy" className="aspect-video w-full object-cover" />
                    ) : (
                      <div className="aspect-video w-full bg-brand-900" />
                    )}
                    {isVideo ? (
                      <span className="absolute inset-0 flex items-center justify-center">
                        <span className="flex size-14 items-center justify-center rounded-full bg-white/90 text-brand-800 shadow-lift">
                          <Play className="size-6 translate-x-[-1px]" aria-hidden />
                        </span>
                      </span>
                    ) : null}
                  </button>
                  {item.title || item.caption ? <p className="mt-2 text-[14px] leading-6 text-stone-600">{item.caption ?? item.title}</p> : null}
                </li>
              );
            })}
          </ul>
        )}
        <div className="mt-12 border-t border-stone-200 pt-6">
          <ShareBar title={album.title} />
        </div>
      </div>
      <Lightbox
        items={album.items.map((m) => ({
          src: mediaUrl(m.storage_path),
          alt: m.title ?? album.title,
          caption: m.caption,
          videoUrl: m.media_type === 'video' ? m.video_url : null,
        }))}
        index={index}
        onIndexChange={setIndex}
        onClose={() => setIndex(null)}
      />
    </>
  );
}
