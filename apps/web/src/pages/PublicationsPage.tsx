import { formatDate, labelOf, PUBLICATION_TYPE, type PublicPublication } from '@albaraka/shared';
import { Download, FileText } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { EmptyBlock, ErrorBlock, Shimmer } from '@/components/States';
import { mediaUrl } from '@/lib/api';
import { usePublications } from '@/lib/queries';
import { useSeo } from '@/lib/seo';

function groupByYear(items: PublicPublication[]) {
  const groups = new Map<string, PublicPublication[]>();
  for (const item of items) {
    const year = String(item.year ?? (item.published_at ? new Date(item.published_at).getFullYear() : 'أخرى'));
    groups.set(year, [...(groups.get(year) ?? []), item]);
  }
  return [...groups.entries()].sort(([a], [b]) => b.localeCompare(a));
}

export default function PublicationsPage() {
  const { data, isLoading, isError, refetch } = usePublications();
  useSeo({ title: 'الإصدارات والتقارير', description: 'التقارير السنوية والمالية وتقارير الحوكمة والأدلة التوعوية الصادرة عن جمعية البركة لحفظ النعمة.' });

  return (
    <>
      <PageHeader
        title="الإصدارات والتقارير"
        description="نلتزم بالشفافية أمام المجتمع والجهات المشرفة: تقاريرنا السنوية والمالية وتقارير الحوكمة، وأدلة توعوية للأسر والمنشآت."
        crumbs={[{ label: 'عن الجمعية', to: '/about' }, { label: 'الإصدارات والتقارير' }]}
      />
      <div className="container-site py-12 sm:py-16">
        {isError ? (
          <ErrorBlock onRetry={() => void refetch()} />
        ) : isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Shimmer key={i} className="h-28" />
            ))}
          </div>
        ) : (data ?? []).length === 0 ? (
          <EmptyBlock title="لا توجد إصدارات منشورة بعد">تُنشر هنا التقارير السنوية والمالية فور اعتمادها.</EmptyBlock>
        ) : (
          <div className="space-y-14">
            {groupByYear(data ?? []).map(([year, items]) => (
              <section key={year} aria-labelledby={`y-${year}`} className="grid gap-6 lg:grid-cols-[160px_1fr]">
                <h2 id={`y-${year}`} className="font-display text-[34px] font-bold leading-none tabular-nums text-brand-800">
                  {year}
                </h2>
                <ul className="divide-y divide-stone-200 border-y border-stone-200">
                  {items.map((item) => {
                    const file = mediaUrl(item.file_path);
                    return (
                      <li key={item.id} className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex gap-4">
                          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-leaf text-brand-700">
                            <FileText className="size-6" aria-hidden />
                          </span>
                          <div>
                            <p className="text-[14px] font-semibold text-accent-700">{labelOf(PUBLICATION_TYPE, item.pub_type)}</p>
                            <h3 className="mt-0.5 text-[20px] font-bold">{item.title}</h3>
                            {item.summary ? <p className="mt-1 text-[15px] leading-7 text-stone-600">{item.summary}</p> : null}
                            {item.published_at ? <p className="mt-1 text-[13px] text-stone-500">نُشر في {formatDate(item.published_at)}</p> : null}
                          </div>
                        </div>
                        {file && item.file_path ? (
                          <a href={file} target="_blank" rel="noreferrer" className="btn-line h-11 shrink-0 px-5 text-[15px]">
                            <Download className="size-4" aria-hidden />
                            تحميل الملف
                          </a>
                        ) : (
                          <span className="shrink-0 text-[14px] text-stone-500">الملف قيد الإعداد</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
