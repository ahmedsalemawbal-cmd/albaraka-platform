import { formatDate } from '@albaraka/shared';
import { cn, Markdown } from '@albaraka/ui';
import { Link, useLocation, useParams } from 'react-router';
import { NewsCard } from '@/components/Cards';
import { ABOUT_PAGES, aboutPath } from '@/components/nav';
import { PageHeader, type Crumb } from '@/components/PageHeader';
import { ErrorBlock, NotFoundBlock, Shimmer } from '@/components/States';
import { useNewsList, usePage, useSite } from '@/lib/queries';
import { useSeo } from '@/lib/seo';

/** القائمة الجانبية لصفحات «عن الجمعية» المنشورة */
function AboutNav({ current }: { current: string }) {
  const { data: site } = useSite();
  const published = new Map((site?.pages ?? []).map((p) => [p.slug, p.title]));
  const items = ABOUT_PAGES.filter((slug) => published.has(slug));
  if (items.length < 2) return null;
  return (
    <nav aria-label="صفحات عن الجمعية" className="lg:sticky lg:top-28">
      <ul className="flex gap-2 overflow-x-auto lg:flex-col lg:gap-1 lg:border-s lg:border-stone-200">
        {items.map((slug) => (
          <li key={slug} className="shrink-0">
            <Link
              to={aboutPath(slug)}
              aria-current={slug === current ? 'page' : undefined}
              className={cn(
                'block rounded-full border px-4 py-2 text-[15px] font-semibold lg:-ms-px lg:rounded-none lg:border-0 lg:border-s-2 lg:px-5',
                slug === current ? 'border-brand-700 bg-brand-700 text-white lg:bg-transparent lg:text-brand-800' : 'border-stone-300 text-stone-600 hover:text-brand-700 lg:border-transparent',
              )}
            >
              {published.get(slug)}
            </Link>
          </li>
        ))}
        <li className="shrink-0">
          <Link to="/publications" className="block rounded-full border border-stone-300 px-4 py-2 text-[15px] font-semibold text-stone-600 hover:text-brand-700 lg:-ms-px lg:rounded-none lg:border-0 lg:border-s-2 lg:border-transparent lg:px-5">
            الإصدارات والتقارير
          </Link>
        </li>
      </ul>
    </nav>
  );
}

function AwarenessArticles() {
  const { data } = useNewsList('awareness', 1, 6);
  if (!data?.items.length) return null;
  return (
    <section className="mt-16 border-t border-stone-200 pt-12">
      <h2 className="text-[28px] font-bold">مقالات توعوية</h2>
      <div className="mt-8 grid gap-10 sm:grid-cols-2">
        {data.items.map((item) => (
          <NewsCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}

/**
 * صفحة محتوى من النظام: «عن الجمعية» وصفحاتها الفرعية، وركن التوعية، والصفحات المخصصة.
 * المسار يحدد الرابط المختصر: /about أو /about/:slug أو /awareness أو /p/:slug
 */
export default function ContentPage() {
  const params = useParams();
  const { pathname } = useLocation();
  const slug = pathname === '/about' ? 'about' : pathname === '/awareness' ? 'awareness' : (params.slug ?? '');
  const isAbout = (ABOUT_PAGES as readonly string[]).includes(slug);
  const { data: page, isLoading, isError, refetch } = usePage(slug);
  useSeo({ title: page?.title ?? null, description: page?.seo_description ?? page?.summary });

  if (isLoading) {
    return (
      <div className="container-site space-y-5 py-16">
        <Shimmer className="h-12 w-1/3" />
        <Shimmer className="h-5 w-2/3" />
        <Shimmer className="h-72" />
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
  if (!page) return <NotFoundBlock />;

  const crumbs: Crumb[] = isAbout && slug !== 'about' ? [{ label: 'عن الجمعية', to: '/about' }, { label: page.title }] : [{ label: page.title }];

  return (
    <>
      <PageHeader title={page.title} description={page.summary} crumbs={crumbs} />
      <div className={cn('container-site py-12 sm:py-16', isAbout && 'grid gap-10 lg:grid-cols-[220px_1fr]')}>
        {isAbout ? <AboutNav current={slug} /> : null}
        <div className="min-w-0">
          <Markdown source={page.body} className="prose-site measure" />
          <p className="mt-12 text-[14px] text-stone-500">آخر تحديث: {formatDate(page.updated_at)}</p>
          {slug === 'awareness' ? <AwarenessArticles /> : null}
        </div>
      </div>
    </>
  );
}
