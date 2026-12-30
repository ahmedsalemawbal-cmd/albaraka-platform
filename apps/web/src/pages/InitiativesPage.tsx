import { INITIATIVE_STATUS, labelOf } from '@albaraka/shared';
import { cn } from '@albaraka/ui';
import { useSearchParams } from 'react-router';
import { InitiativeCard } from '@/components/Cards';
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
                'h-11 rounded-full border-[1.5px] px-5 text-[15px] font-bold transition-colors',
                status === f.value ? 'border-brand-700 bg-brand-700 text-white' : 'border-line bg-white text-ink hover:border-brand-700 hover:text-brand-700',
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
          <div className="mt-10 grid gap-[26px] sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Shimmer key={i} className="h-[440px] rounded-3xl" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="mt-10">
            <EmptyBlock title="لا توجد مبادرات بهذه الحالة حاليًا">اختر حالة أخرى أو اعرض كل المبادرات.</EmptyBlock>
          </div>
        ) : (
          <ul className="mt-10 grid gap-[26px] sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <li key={item.id}>
                <InitiativeCard item={item} headingLevel={2} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
