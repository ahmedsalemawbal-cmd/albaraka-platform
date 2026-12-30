import {
  formatDate,
  formatInteger,
  INITIATIVE_CATEGORY,
  INITIATIVE_STATUS,
  labelOf,
  NEWS_CATEGORY,
  type PublicInitiative,
  type PublicNews,
} from '@albaraka/shared';
import { cn } from '@albaraka/ui';
import { ArrowLeft, CalendarDays } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Img } from './Media';

export function Tag({ children, tone = 'plain' }: { children: ReactNode; tone?: 'plain' | 'live' | 'done' | 'soon' }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] leading-5 font-extrabold',
        tone === 'plain' && 'bg-mint text-brand-800',
        tone === 'live' && 'bg-white text-brand-700 ring-1 ring-line',
        tone === 'done' && 'bg-[#eef1ef] text-soft',
        tone === 'soon' && 'bg-peach text-copper',
      )}
    >
      {tone === 'live' ? <span className="size-[7px] rounded-full bg-brand-600" aria-hidden /> : null}
      {children}
    </span>
  );
}

export function statusTone(status: string): 'live' | 'done' | 'soon' | 'plain' {
  if (status === 'active') return 'live';
  if (status === 'completed') return 'done';
  if (status === 'planned') return 'soon';
  return 'plain';
}

export function InitiativeTags({ item }: { item: Pick<PublicInitiative, 'status' | 'category'> }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Tag tone={statusTone(item.status)}>{labelOf(INITIATIVE_STATUS, item.status)}</Tag>
      <Tag>{labelOf(INITIATIVE_CATEGORY, item.category)}</Tag>
    </div>
  );
}

/** شريط تقدم نحو المستهدف (وجبات محفوظة من سجلات الاستلام) */
export function TargetProgress({ done, target, unit = 'وجبة' }: { done: number; target: number; unit?: string }) {
  const pct = target > 0 ? Math.min(100, Math.round((done / target) * 100)) : 0;
  return (
    <div>
      <div className="flex justify-between gap-3 text-[13.5px] font-bold text-body">
        <span>
          <span className="tabular-nums">{formatInteger(done)}</span> {unit}
        </span>
        <span>
          المستهدف <span className="tabular-nums">{formatInteger(target)}</span>
        </span>
      </div>
      <div
        className="mt-2 h-2 overflow-hidden rounded-full bg-[#edf3ef]"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`نسبة الإنجاز من المستهدف: ${pct}٪`}
      >
        <div className="h-full rounded-full bg-brand-700" style={{ width: `${Math.max(pct, done > 0 ? 2 : 0)}%` }} />
      </div>
    </div>
  );
}

/** بطاقة مبادرة: صورة مع حالتها، التصنيف، العنوان، النبذة، والتقدم نحو المستهدف */
export function InitiativeCard({ item, headingLevel = 3 }: { item: PublicInitiative; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <article className="lift group relative flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-white">
      <div className="zoom relative">
        <Img path={item.cover_path} alt="" ratio="aspect-[16/10]" />
        <span className="absolute top-4 start-4">
          <Tag tone={statusTone(item.status)}>{labelOf(INITIATIVE_STATUS, item.status)}</Tag>
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2.5 p-6">
        <span className="text-[13.5px] font-extrabold text-accent-600">{labelOf(INITIATIVE_CATEGORY, item.category)}</span>
        <Heading className="text-[21px] leading-[1.5] font-extrabold text-ink">
          <Link to={`/initiatives/${item.slug}`} className="after:absolute after:inset-0 after:z-[1] group-hover:text-brand-700">
            {item.title}
          </Link>
        </Heading>
        {item.summary ? <p className="line-clamp-3 text-[15px] leading-[1.85] text-soft">{item.summary}</p> : null}
        <div className="mt-auto space-y-3 pt-2.5">
          {item.target_meals ? <TargetProgress done={item.meals_saved ?? 0} target={item.target_meals} /> : null}
          <span aria-hidden className="inline-flex items-center gap-1.5 text-[15px] font-extrabold text-brand-700 transition-colors group-hover:text-accent-600">
            تفاصيل المبادرة
            <ArrowLeft className="size-[18px] transition-transform group-hover:-translate-x-1" />
          </span>
        </div>
      </div>
    </article>
  );
}

export function NewsMeta({ item }: { item: Pick<PublicNews, 'category' | 'published_at'> }) {
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-muted">
      <span className="font-extrabold text-accent-600">{labelOf(NEWS_CATEGORY, item.category)}</span>
      <time dateTime={item.published_at}>{formatDate(item.published_at)}</time>
    </p>
  );
}

function DateBadge({ value }: { value: string }) {
  return (
    <span className="absolute bottom-3.5 start-3.5 inline-flex items-center gap-1.5 rounded-[10px] bg-night px-3 py-1.5 text-[13px] font-bold text-white">
      <CalendarDays className="size-[15px]" aria-hidden />
      <time dateTime={value}>{formatDate(value)}</time>
    </span>
  );
}

export function NewsCard({ item, size = 'md', headingLevel = 3 }: { item: PublicNews; size?: 'md' | 'sm'; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  if (size === 'sm') {
    return (
      <article className="group relative flex gap-4">
        <Img path={item.cover_path} alt="" ratio="aspect-[4/3]" className="w-32 shrink-0 rounded-2xl sm:w-36" />
        <div className="min-w-0">
          <NewsMeta item={item} />
          <Heading className="mt-1.5 text-[17px] leading-[1.6] font-extrabold text-ink">
            <Link to={`/news/${item.slug}`} className="after:absolute after:inset-0 group-hover:text-brand-700">
              {item.title}
            </Link>
          </Heading>
        </div>
      </article>
    );
  }
  return (
    <article className="lift group relative flex h-full flex-col overflow-hidden rounded-3xl border border-[#e6eee9] bg-white">
      <div className="zoom relative">
        <Img path={item.cover_path} alt="" ratio="aspect-[16/10]" />
        <DateBadge value={item.published_at} />
      </div>
      <div className="px-6 pt-5 pb-6">
        <span className="text-[13.5px] font-extrabold text-accent-600">{labelOf(NEWS_CATEGORY, item.category)}</span>
        <Heading className="mt-2 text-[20px] leading-[1.55] font-extrabold text-ink">
          <Link to={`/news/${item.slug}`} className="after:absolute after:inset-0 group-hover:text-brand-700">
            {item.title}
          </Link>
        </Heading>
        {item.excerpt ? <p className="mt-2.5 line-clamp-3 text-[15px] leading-[1.85] text-soft">{item.excerpt}</p> : null}
      </div>
    </article>
  );
}

/** رأس قسم: شارة صغيرة، عنوان، ونبذة اختيارية، وزر على الطرف */
export function SectionHead({
  eyebrow,
  eyebrowTone = 'peach',
  title,
  description,
  action,
  center = false,
  id,
}: {
  eyebrow?: string;
  eyebrowTone?: 'peach' | 'white';
  title: string;
  description?: string;
  action?: ReactNode;
  center?: boolean;
  id?: string;
}) {
  const pill = eyebrow ? <span className={cn('pill', eyebrowTone === 'white' && 'border border-[#d7e7dc] bg-white text-brand-700')}>{eyebrow}</span> : null;
  if (center) {
    return (
      <div className="mx-auto max-w-[680px] text-center">
        {pill}
        <h2 id={id} className={cn('section-title', eyebrow && 'mt-4')}>
          {title}
        </h2>
        {description ? <p className="mt-3.5 text-[17px] leading-[1.9] text-body">{description}</p> : null}
        {action ? <div className="mt-6">{action}</div> : null}
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-end justify-between gap-5">
      <div className="max-w-[640px]">
        {pill}
        <h2 id={id} className={cn('section-title', eyebrow && 'mt-4')}>
          {title}
        </h2>
        {description ? <p className="mt-3 text-[17px] leading-[1.9] text-body">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
