import { formatInteger, INITIATIVE_STATUS, labelOf } from '@albaraka/shared';
import { cn } from '@albaraka/ui';
import { Link, useSearchParams } from 'react-router';
import { InitiativeTags } from '@/components/Cards';
import { Img } from '@/components/Media';
import { PageHeader } from '@/components/PageHeader';
import { EmptyBlock, ErrorBlock, Shimmer } from '@/components/States';
import { useInitiatives } from '@/lib/queries';
import { useSeo } from '@/lib/seo';

const FILTERS = [
  { value: '', label: 'كل المبادرات' },
  { value: 'active', label: labelOf(INITIATIVE_STATUS, 'active') },
  { value: 'planned', label: labelOf(INITIATIVE_STATUS, 'planned') },
  { value: 'completed', label: labelOf(INITIATIVE_STATUS, 'completed') },
];

export default function InitiativesPage() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? '';
  const { data, isLoading, isError, refetch } = useInitiatives();
  useSeo({ title: 'المبادرات', description: 'مبادرات جمعية البركة لحفظ النعمة في محافظة بيش: حفظ الفائض اليومي وولائم الخير والتوعية والتطوع.' });

  const items = (data ?? []).filter((i) => !status || i.status === status);

  return (
    <>
      <PageHeader
        title="المبادرات"
        description="برامج ميدانية تنفذها الجمعية مع متطوعيها وشركائها لحفظ الطعام الفائض وإيصاله، ولنشر ثقافة حفظ النعمة."
        crumbs={[{ label: 'المبادرات' }]}
      />
      <div className="container-site py-12 sm:py-16">
        <div role="group" aria-label="تصفية حسب الحالة" className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={status === f.value}
              onClick={() => setParams(f.value ? { status: f.value } : {}, { replace: true })}
              className={cn(
                'rounded-full border px-4 py-2 text-[15px] font-semibold transition-colors',
                status === f.value ? 'border-brand-700 bg-brand-700 text-white' : 'border-stone-300 text-stone-700 hover:border-brand-500',
              )}
            >
              {f.label}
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
              <Shimmer key={i} className="aspect-[4/3]" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="mt-10">
            <EmptyBlock title="لا توجد مبادرات بهذه الحالة حاليًا">اختر حالة أخرى أو اعرض كل المبادرات.</EmptyBlock>
          </div>
        ) : (
          <ul className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <li key={item.id}>
                <article className="group relative">
                  <Img path={item.cover_path} alt="" ratio="aspect-[4/3]" className="rounded-3xl" />
                  <div className="mt-5">
                    <InitiativeTags item={item} />
                    <h2 className="mt-3 text-[22px] font-bold">
                      <Link to={`/initiatives/${item.slug}`} className="after:absolute after:inset-0 group-hover:text-brand-700">
                        {item.title}
                      </Link>
                    </h2>
                    {item.summary ? <p className="mt-2 line-clamp-3 text-[16px] leading-8 text-stone-600">{item.summary}</p> : null}
                    {item.target_meals ? (
                      <p className="mt-3 text-[14px] text-stone-500">
                        المستهدف <span className="font-bold tabular-nums text-brand-800">{formatInteger(item.target_meals)}</span> وجبة
                      </p>
                    ) : null}
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
