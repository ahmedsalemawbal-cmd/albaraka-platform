import { cn } from '@albaraka/ui';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'brand',
  to,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon: LucideIcon;
  tone?: 'brand' | 'accent' | 'sky' | 'stone';
  to?: string;
}) {
  const tones = {
    brand: 'bg-brand-50 text-brand-700',
    accent: 'bg-accent-50 text-accent-700',
    sky: 'bg-sky-50 text-sky-700',
    stone: 'bg-stone-100 text-stone-700',
  };
  const body = (
    <div
      className={cn(
        'flex h-full flex-col items-start gap-3 rounded-2xl border border-sand-200 bg-white p-4 shadow-soft transition-shadow sm:flex-row sm:gap-4 sm:p-5',
        to && 'hover:shadow-lift',
      )}
    >
      <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-xl sm:size-11', tones[tone])}>
        <Icon className="size-4 sm:size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-stone-500 sm:text-sm">{label}</p>
        <p className="mt-1 text-xl font-bold tabular-nums text-stone-900 sm:text-2xl">{value}</p>
        {hint ? <p className="mt-1 text-[11px] leading-5 text-stone-500 sm:text-xs">{hint}</p> : null}
      </div>
    </div>
  );
  return to ? (
    <Link to={to} className="block h-full rounded-2xl">
      {body}
    </Link>
  ) : (
    body
  );
}
