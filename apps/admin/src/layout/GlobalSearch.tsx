import { ENTITY_LABELS } from '@albaraka/shared';
import { Dialog } from '@albaraka/ui';
import { useQuery } from '@tanstack/react-query';
import { CornerDownLeft, Loader2, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { data } from '@/lib/data';
import { useDebounced } from '@/lib/hooks';
import { RESOURCE_BY_TABLE } from '@/resources/registry';

interface Hit {
  type: string;
  id: string;
  title: string | null;
  subtitle: string | null;
}

/** بحث شامل في كل الوحدات (Ctrl + K) — يُرجع فقط ما يملك المستخدم صلاحية رؤيته */
export function GlobalSearch({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [term, setTerm] = useState('');
  const debounced = useDebounced(term.trim(), 250);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) setTerm('');
  }, [open]);

  const results = useQuery({
    queryKey: ['global-search', debounced],
    enabled: open && debounced.length >= 2,
    queryFn: () => data().rpc<Hit[]>('global_search', { p_query: debounced, p_limit: 5 }),
  });

  const go = (hit: Hit) => {
    const resource = RESOURCE_BY_TABLE.get(hit.type);
    if (resource) void navigate(`/${resource.key}/${hit.id}`);
    onOpenChange(false);
  };

  const grouped = new Map<string, Hit[]>();
  for (const h of results.data ?? []) grouped.set(h.type, [...(grouped.get(h.type) ?? []), h]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="بحث شامل" size="lg">
      <div className="relative">
        <Search className="pointer-events-none absolute start-3.5 top-1/2 size-5 -translate-y-1/2 text-stone-400" aria-hidden />
        <input
          autoFocus
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="ابحث عن مستفيد، متطوع، شريك، سند، خطاب، اجتماع..."
          className="h-12 w-full rounded-xl border border-stone-300 bg-white ps-11 pe-4 text-base focus:border-brand-600 focus:outline-none focus:ring-3 focus:ring-brand-600/15"
          aria-label="نص البحث"
        />
        {results.isFetching ? <Loader2 className="absolute end-3.5 top-1/2 size-4 -translate-y-1/2 animate-spin text-stone-400" /> : null}
      </div>
      <div className="mt-4 max-h-[50vh] space-y-4 overflow-y-auto">
        {debounced.length < 2 ? (
          <p className="py-6 text-center text-sm text-stone-500">اكتب حرفين على الأقل</p>
        ) : results.data && results.data.length === 0 ? (
          <p className="py-6 text-center text-sm text-stone-500">لا توجد نتائج لـ «{debounced}»</p>
        ) : (
          [...grouped.entries()].map(([type, hits]) => (
            <section key={type}>
              <h4 className="mb-1.5 px-2 text-xs font-bold text-stone-500">{ENTITY_LABELS[type] ?? type}</h4>
              <ul>
                {hits.map((h) => (
                  <li key={`${type}-${h.id}`}>
                    <button
                      type="button"
                      onClick={() => go(h)}
                      className="group flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-start hover:bg-brand-50"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-stone-800">{h.title}</span>
                        {h.subtitle ? <span className="block truncate text-xs text-stone-500">{h.subtitle}</span> : null}
                      </span>
                      <CornerDownLeft className="size-4 shrink-0 text-stone-300 group-hover:text-brand-600" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </Dialog>
  );
}
