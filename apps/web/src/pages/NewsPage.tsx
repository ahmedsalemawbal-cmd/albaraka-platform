import { labelOf, NEWS_CATEGORY } from '@albaraka/shared';
import { cn } from '@albaraka/ui';
import { useSearchParams } from 'react-router';
import { NewsCard } from '@/components/Cards';
import { PageHeader } from '@/components/PageHeader';
import { EmptyBlock, ErrorBlock, Shimmer } from '@/components/States';
import { useNewsList } from '@/lib/queries';
import { useSeo } from '@/lib/seo';

const PAGE_SIZE = 9;
const CATEGORIES = ['', 'news', 'event', 'awareness', 'announcement'];

export default function NewsPage() {
  const [params, setParams] = useSearchParams();
  const category = params.get('category') ?? '';
  const page = Math.max(1, Number(params.get('page') ?? '1') || 1);
  const { data, isLoading, isError, refetch, isFetching } = useNewsList(category || undefined, page, PAGE_SIZE);
  useSeo({ title: 'الأخبار', description: 'أخبار جمعية البركة لحفظ النعمة وفعالياتها ومقالاتها التوعوية.' });

  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const update = (next: { category?: string; page?: number }) => {
    const c = next.category ?? category;
    const p = next.page ?? 1;
    const search: Record<string, string> = {};
    if (c) search.category = c;
    if (p > 1) search.page = String(p);
    setParams(search);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <PageHeader title="الأخبار" description="آخر أعمال الجمعية وفعالياتها، ومقالات توعوية عن حفظ النعمة." crumbs={[{ label: 'المركز الإعلامي' }, { label: 'الأخبار' }]} />
      <div className="container-site py-12 sm:py-16">
        <div role="group" aria-label="تصفية حسب التصنيف" className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c || 'all'}
              type="button"
              aria-pressed={category === c}
              onClick={() => update({ category: c, page: 1 })}
              className={cn(
                'rounded-full border px-4 py-2 text-[15px] font-semibold transition-colors',
                category === c ? 'border-brand-700 bg-brand-700 text-white' : 'border-line bg-white text-ink hover:border-brand-700 hover:text-brand-700',
              )}
            >
              {c ? labelOf(NEWS_CATEGORY, c) : 'الكل'}
            </button>
          ))}
        </div>

        {isError ? (
          <div className="mt-10">
            <ErrorBlock onRetry={() => void refetch()} />
          </div>
        ) : isLoading ? (
          <div className="mt-10 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Shimmer key={i} className="aspect-[3/2]" />
            ))}
          </div>
        ) : (data?.items.length ?? 0) === 0 ? (
          <div className="mt-10">
            <EmptyBlock title="لا توجد أخبار في هذا التصنيف بعد">جرّب تصنيفًا آخر أو عد لاحقًا.</EmptyBlock>
          </div>
        ) : (
          <div className={cn('mt-10 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3', isFetching && 'opacity-60')}>
            {data?.items.map((item) => (
              <NewsCard key={item.id} item={item} />
            ))}
          </div>
        )}

        {pages > 1 ? (
          <nav aria-label="صفحات الأخبار" className="mt-14 flex items-center justify-center gap-2">
            {Array.from({ length: pages }).map((_, i) => {
              const n = i + 1;
              return (
                <button
                  key={n}
                  type="button"
                  aria-current={n === page ? 'page' : undefined}
                  onClick={() => update({ page: n })}
                  className={cn(
                    'size-11 rounded-xl text-[15px] font-bold tabular-nums',
                    n === page ? 'bg-brand-700 text-white' : 'border border-line bg-white text-ink hover:border-brand-700 hover:text-brand-700',
                  )}
                >
                  {n}
                </button>
              );
            })}
          </nav>
        ) : null}
      </div>
    </>
  );
}
