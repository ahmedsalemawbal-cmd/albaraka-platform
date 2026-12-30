import {
  formatDate,
  INITIATIVE_CATEGORY,
  INITIATIVE_STATUS,
  labelOf,
  NEWS_CATEGORY,
  type PublicInitiative,
  type PublicNews,
} from '@albaraka/shared';
import { cn } from '@albaraka/ui';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Img } from './Media';

export function Tag({ children, tone = 'plain' }: { children: ReactNode; tone?: 'plain' | 'live' | 'done' | 'soon' }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[13px] font-semibold',
        tone === 'plain' && 'bg-stone-100 text-stone-700',
        tone === 'live' && 'bg-brand-50 text-brand-700',
        tone === 'done' && 'bg-stone-100 text-stone-600',
        tone === 'soon' && 'bg-accent-50 text-accent-800',
      )}
    >
      {tone === 'live' ? <span className="size-1.5 rounded-full bg-brand-500" aria-hidden /> : null}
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

/** مبادرة في قائمة: صورة صغيرة وعنوان ونبذة، والرابط يغطي الصف كاملًا */
export function InitiativeRow({ item }: { item: PublicInitiative }) {
  return (
    <article className="group relative flex gap-5 py-6">
      <Img path={item.cover_path} alt="" ratio="aspect-square" className="w-24 shrink-0 rounded-2xl sm:w-28" />
      <div className="min-w-0">
        <InitiativeTags item={item} />
        <h3 className="mt-2 text-[20px] font-bold">
          <Link to={`/initiatives/${item.slug}`} className="after:absolute after:inset-0 group-hover:text-brand-700">
            {item.title}
          </Link>
        </h3>
        {item.summary ? <p className="mt-1 line-clamp-2 text-[15px] leading-7 text-stone-600">{item.summary}</p> : null}
      </div>
    </article>
  );
}

export function NewsMeta({ item }: { item: Pick<PublicNews, 'category' | 'published_at'> }) {
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-stone-500">
      <span className="font-semibold text-accent-700">{labelOf(NEWS_CATEGORY, item.category)}</span>
      <time dateTime={item.published_at}>{formatDate(item.published_at)}</time>
    </p>
  );
}

export function NewsCard({ item, size = 'md' }: { item: PublicNews; size?: 'lg' | 'md' | 'sm' }) {
  if (size === 'sm') {
    return (
      <article className="group relative flex gap-4">
        <Img path={item.cover_path} alt="" ratio="aspect-[4/3]" className="w-32 shrink-0 rounded-2xl sm:w-40" />
        <div className="min-w-0">
          <NewsMeta item={item} />
          <h3 className="mt-1.5 text-[18px] font-bold leading-8">
            <Link to={`/news/${item.slug}`} className="after:absolute after:inset-0 group-hover:text-brand-700">
              {item.title}
            </Link>
          </h3>
        </div>
      </article>
    );
  }
  return (
    <article className="group relative">
      <Img path={item.cover_path} alt="" ratio={size === 'lg' ? 'aspect-[16/10]' : 'aspect-[3/2]'} className="rounded-3xl" />
      <div className="mt-5">
        <NewsMeta item={item} />
        <h3 className={cn('mt-2 font-bold', size === 'lg' ? 'text-[26px] leading-[1.5]' : 'text-[20px] leading-8')}>
          <Link to={`/news/${item.slug}`} className="after:absolute after:inset-0 group-hover:text-brand-700">
            {item.title}
          </Link>
        </h3>
        {item.excerpt ? <p className={cn('mt-2 text-stone-600', size === 'lg' ? 'text-[17px] leading-8' : 'line-clamp-3 text-[15px] leading-7')}>{item.excerpt}</p> : null}
      </div>
    </article>
  );
}

export function SectionHead({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="section-title">{title}</h2>
        {description ? <p className="measure mt-2 text-[17px] text-stone-600">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
