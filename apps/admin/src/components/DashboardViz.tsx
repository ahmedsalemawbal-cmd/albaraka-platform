import { formatCompact, formatInteger, formatMonthKey } from '@albaraka/shared';
import { cn } from '@albaraka/ui';
import { ChartColumn, Table2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';

/*
 * مخططات لوحة المؤشرات (HTML خفيف بدل مكتبة رسم):
 * - أعمدة رفيعة (≤ 14px) بطرف دائري 4px وقاعدة مستقيمة، وفجوة 2px بين العمودين.
 * - شبكة أفقية رفيعة صامتة، وقيم المحور بأرقام كاملة تحت 10,000.
 * - تلميح عند المرور أو التركيز بلوحة المفاتيح، وعرض جدولي بديل لكل مخطط.
 * الألوان مُتحقق منها بأداة فحص عمى الألوان: #1b7a48 و #e8932f (البرتقالي تحت 3:1 لذا الوسيلة والجدول إلزاميان).
 */

export const SERIES_GREEN = '#1b7a48';
export const SERIES_ORANGE = '#e8932f';

export interface BarSeries {
  key: string;
  label: string;
  color: string;
  format?: (v: number) => string;
}

export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[13px] font-bold text-stone-700" aria-label="مفتاح المخطط">
      {items.map((s) => (
        <li key={s.label} className="inline-flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 rounded-[3px]" style={{ background: s.color }} />
          {s.label}
        </li>
      ))}
    </ul>
  );
}

/** بطاقة مخطط: عنوان ووصف ومفتاح، وزر للتبديل بين المخطط والجدول */
export function ChartCard({
  title,
  description,
  legend,
  table,
  children,
  className,
}: {
  title: string;
  description?: string;
  legend?: ReactNode;
  table?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const [view, setView] = useState<'chart' | 'table'>('chart');
  return (
    <section className={cn('min-w-0 rounded-[22px] border border-line bg-white px-5 py-[22px] sm:px-6', className)}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2.5">
        <div className="min-w-0">
          <h2 className="text-[18px] font-extrabold text-stone-900">{title}</h2>
          {description ? <p className="mt-0.5 text-[13.5px] text-stone-500">{description}</p> : null}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {legend}
          {table ? (
            <button
              type="button"
              onClick={() => setView((v) => (v === 'chart' ? 'table' : 'chart'))}
              aria-pressed={view === 'table'}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-[12.5px] font-bold text-stone-600 transition-colors hover:border-brand-600 hover:text-brand-700"
            >
              {view === 'chart' ? <Table2 className="size-3.5" aria-hidden /> : <ChartColumn className="size-3.5" aria-hidden />}
              {view === 'chart' ? 'عرض كجدول' : 'عرض كمخطط'}
            </button>
          ) : null}
        </div>
      </div>
      <div className="mt-5">{view === 'chart' || !table ? children : table}</div>
    </section>
  );
}

function niceScale(max: number): { top: number; step: number } {
  if (!(max > 0)) return { top: 4, step: 1 };
  const rough = max / 4;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const n = rough / pow;
  const step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * pow;
  return { top: Math.ceil(max / step) * step, step };
}

type MonthRow = { month: string } & Record<string, unknown>;

/** أعمدة شهرية مجمّعة (سلسلتان) مع تلميح لكل شهر */
export function GroupedBars({ data, series, height = 220 }: { data: MonthRow[]; series: BarSeries[]; height?: number }) {
  const [active, setActive] = useState<number | null>(null);
  const n = data.length;
  const value = (row: MonthRow, key: string) => Number(row[key] ?? 0) || 0;
  const { top, step } = niceScale(Math.max(0, ...data.flatMap((row) => series.map((s) => value(row, s.key)))));
  const ticks: number[] = [];
  for (let t = 0; t <= top + step / 1000; t += step) ticks.push(t);
  const tick = (v: number) => (top >= 10_000 ? formatCompact(v) : formatInteger(v));
  const fmt = (s: BarSeries, v: number) => (s.format ? s.format(v) : formatInteger(v));

  return (
    <div className="flex gap-2.5" onMouseLeave={() => setActive(null)}>
      <div className="relative w-11 shrink-0 text-[11.5px] text-stone-500 tabular-nums" style={{ height }} aria-hidden>
        {ticks.map((t) => (
          <span key={t} className="absolute end-0 translate-y-1/2 leading-none" style={{ bottom: `${(t / top) * 100}%` }}>
            {tick(t)}
          </span>
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <div className="relative" style={{ height }}>
          {ticks.map((t) => (
            <span
              key={t}
              aria-hidden
              className={cn('absolute inset-x-0 h-px', t === 0 ? 'bg-stone-300' : 'bg-stone-100')}
              style={{ bottom: `${(t / top) * 100}%` }}
            />
          ))}
          <div className="absolute inset-0 flex">
            {data.map((row, i) => {
              const label = formatMonthKey(row.month, true);
              const summary = `${label}: ${series.map((s) => `${s.label} ${fmt(s, value(row, s.key))}`).join('، ')}`;
              return (
                <div
                  key={row.month}
                  tabIndex={0}
                  role="img"
                  aria-label={summary}
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  className={cn(
                    'relative flex h-full min-w-0 flex-1 basis-0 items-end justify-center gap-[2px] rounded-md px-1 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand-600',
                    active === i && 'bg-stone-50',
                  )}
                >
                  {series.map((s) => {
                    const v = value(row, s.key);
                    return (
                      <span
                        key={s.key}
                        className="block w-full max-w-[14px] rounded-t-[4px]"
                        style={{ background: s.color, height: v > 0 ? `max(2px, ${(v / top) * 100}%)` : 0 }}
                      />
                    );
                  })}
                  {active === i ? (
                    <div
                      role="presentation"
                      className={cn(
                        'pointer-events-none absolute -top-2 z-10 w-max min-w-36 -translate-y-full rounded-xl border border-line bg-white px-3 py-2.5 text-start shadow-lift',
                        i < 2 ? 'start-0' : i > n - 3 ? 'end-0' : 'start-1/2 translate-x-1/2',
                      )}
                    >
                      <p className="text-[12.5px] font-bold text-stone-500">{label}</p>
                      {series.map((s) => (
                        <p key={s.key} className="mt-1 flex items-center gap-2 text-[13px]">
                          <span aria-hidden className="h-0.5 w-3 rounded-full" style={{ background: s.color }} />
                          <b className="text-[15px] font-extrabold text-stone-900 tabular-nums">{fmt(s, value(row, s.key))}</b>
                          <span className="text-stone-500">{s.label}</span>
                        </p>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
        <div className="mt-2 flex" aria-hidden>
          {data.map((row, i) => (
            <span
              key={row.month}
              className={cn(
                'min-w-0 flex-1 basis-0 text-center text-[11.5px] font-semibold whitespace-nowrap text-stone-500',
                (n - 1 - i) % 3 !== 0 && 'max-sm:invisible',
                i === n - 1 && 'text-stone-800',
              )}
            >
              {formatMonthKey(row.month)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/** العرض الجدولي البديل لأي مخطط شهري */
export function MonthTable({ data, series, caption }: { data: MonthRow[]; series: BarSeries[]; caption: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] border-collapse text-[13.5px]">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="text-[12.5px] text-stone-500">
            <th scope="col" className="px-3 py-2 text-start font-bold">
              الشهر
            </th>
            {series.map((s) => (
              <th key={s.key} scope="col" className="px-3 py-2 text-end font-bold">
                {s.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...data].reverse().map((row) => (
            <tr key={row.month} className="border-t border-stone-100">
              <th scope="row" className="px-3 py-2 text-start font-semibold text-stone-800">
                {formatMonthKey(row.month, true)}
              </th>
              {series.map((s) => {
                const v = Number(row[s.key] ?? 0) || 0;
                return (
                  <td key={s.key} className="px-3 py-2 text-end text-stone-700 tabular-nums">
                    {s.format ? s.format(v) : formatInteger(v)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/*
 * مصادر الفائض: مجموعات ثابتة لكل نوع جهة (اللون يتبع المجموعة لا ترتيبها).
 * الألوان الأربعة مُتحقق منها معًا، والرمادي للبقية فقط.
 */
export const SOURCE_GROUPS: { key: string; label: string; types: string[]; color: string }[] = [
  { key: 'restaurants', label: 'مطاعم وفنادق', types: ['restaurant', 'hotel'], color: '#1b7a48' },
  { key: 'events', label: 'مناسبات وتموين', types: ['event_hall', 'caterer'], color: '#e8932f' },
  { key: 'markets', label: 'مخابز وأسواق', types: ['bakery', 'supermarket', 'farm'], color: '#4f8fd6' },
  { key: 'households', label: 'أسر متبرعة', types: ['household'], color: '#a85816' },
  { key: 'other', label: 'جهات أخرى', types: [], color: '#8a968f' },
];

export function groupSources(items: { type: string; meals: number }[]) {
  const totals = new Map<string, number>();
  for (const item of items) {
    const group = SOURCE_GROUPS.find((g) => g.types.includes(item.type)) ?? SOURCE_GROUPS[SOURCE_GROUPS.length - 1]!;
    totals.set(group.key, (totals.get(group.key) ?? 0) + (Number(item.meals) || 0));
  }
  const total = [...totals.values()].reduce((a, b) => a + b, 0);
  // شريط الأجزاء بترتيب المجموعات الثابت، والقائمة من الأكبر للأصغر
  const parts = SOURCE_GROUPS.map((g) => ({ ...g, meals: totals.get(g.key) ?? 0 })).filter((g) => g.meals > 0);
  return { total, parts, ranked: [...parts].sort((a, b) => b.meals - a.meals) };
}

/** توزيع المصادر: شريط أجزاء رفيع بلا نصوص، والقائمة بجانبه تحمل الأسماء والأرقام */
export function SourceSplit({ items }: { items: { type: string; meals: number }[] }) {
  const { total, parts, ranked } = groupSources(items);
  if (total <= 0) {
    return <p className="py-10 text-center text-[14px] text-stone-500">لا توجد عمليات استلام هذا الشهر بعد.</p>;
  }
  const share = (v: number) => Math.round((v / total) * 100);
  return (
    <div>
      <p className="flex items-baseline gap-1.5">
        <span className="text-[34px] leading-none font-black text-night">{formatInteger(total)}</span>
        <span className="text-[14px] font-semibold text-stone-500">وجبة مستلمة هذا الشهر</span>
      </p>
      <div
        className="mt-4 flex h-2 gap-[2px] overflow-hidden rounded-full"
        role="img"
        aria-label={`توزيع المصادر: ${ranked.map((p) => `${p.label} ${share(p.meals)}٪`).join('، ')}`}
      >
        {parts.map((p) => (
          <span key={p.key} className="h-full first:rounded-s-full last:rounded-e-full" style={{ width: `${(p.meals / total) * 100}%`, background: p.color }} />
        ))}
      </div>
      <ul className="mt-5 flex flex-col gap-2.5">
        {ranked.map((p) => (
          <li key={p.key} className="flex items-center gap-2.5 text-[14px]">
            <span aria-hidden className="size-2.5 shrink-0 rounded-[3px]" style={{ background: p.color }} />
            <span className="flex-1 font-semibold text-stone-700">{p.label}</span>
            <span className="text-stone-500 tabular-nums">{formatInteger(p.meals)} وجبة</span>
            <span className="w-11 text-end font-extrabold text-stone-900 tabular-nums">{share(p.meals)}٪</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
