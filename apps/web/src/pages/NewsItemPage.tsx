import { Markdown } from '@albaraka/ui';
import { Link, useParams } from 'react-router';
import { NewsCard, NewsMeta } from '@/components/Cards';
import { Img } from '@/components/Media';
import { ShareBar } from '@/components/ShareBar';
import { ErrorBlock, NotFoundBlock, Shimmer } from '@/components/States';
import { mediaUrl } from '@/lib/api';
import { useNewsItem } from '@/lib/queries';
import { useSeo } from '@/lib/seo';

export default function NewsItemPage() {
  const { slug = '' } = useParams();
  const { data: item, isLoading, isError, refetch } = useNewsItem(slug);
  useSeo({ title: item?.title ?? 'خبر', description: item?.excerpt, image: mediaUrl(item?.cover_path) });

  if (isLoading) {
    return (
      <div className="container-site max-w-3xl space-y-6 py-16">
        <Shimmer className="h-6 w-40" />
        <Shimmer className="h-14" />
        <Shimmer className="aspect-[16/9]" />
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
  if (!item) return <NotFoundBlock title="الخبر غير موجود" backTo="/news" backLabel="كل الأخبار" />;

  return (
    <>
      <article className="pt-10 pb-16 sm:pt-14">
        <header className="container-site max-w-[860px]">
          <nav aria-label="مسار التنقل" className="text-[14px] text-stone-600">
            <Link to="/" className="hover:text-brand-700">
              الرئيسية
            </Link>
            <span aria-hidden className="mx-2 text-stone-400">/</span>
            <Link to="/news" className="hover:text-brand-700">
              الأخبار
            </Link>
          </nav>
          <div className="mt-6">
            <NewsMeta item={item} />
          </div>
          <h1 className="mt-3 text-[32px] font-bold leading-[1.45] sm:text-[44px]">{item.title}</h1>
          {item.excerpt ? <p className="mt-4 text-[19px] leading-9 text-stone-600">{item.excerpt}</p> : null}
        </header>

        {item.cover_path ? (
          <div className="container-site mt-10 max-w-[1040px]">
            <Img path={item.cover_path} alt={item.title} ratio="aspect-[16/9]" className="rounded-[28px]" eager />
          </div>
        ) : null}

        <div className="container-site mt-10 max-w-[860px]">
          <Markdown source={item.body} className="prose-site measure" />
          {item.initiative ? (
            <p className="mt-8 rounded-2xl bg-leaf px-5 py-4 text-[16px] text-stone-700">
              ضمن{' '}
              <Link to={`/initiatives/${item.initiative.slug}`} className="link-quiet">
                {item.initiative.title}
              </Link>
            </p>
          ) : null}
          <div className="mt-10 border-t border-stone-200 pt-6">
            <ShareBar title={item.title} />
          </div>
        </div>
      </article>

      {item.related.length ? (
        <section className="border-t border-stone-100 bg-leaf">
          <div className="container-site py-14">
            <h2 className="text-[28px] font-bold">أخبار ذات صلة</h2>
            <div className="mt-8 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
              {item.related.slice(0, 3).map((n) => (
                <NewsCard key={n.id} item={n} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
