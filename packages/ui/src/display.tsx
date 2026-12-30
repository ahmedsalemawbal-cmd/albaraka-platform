import { AlertTriangle, Inbox, Loader2 } from 'lucide-react';
import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from './cn';

export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'accent';

const tones: Record<BadgeTone, string> = {
  neutral: 'bg-stone-100 text-stone-700 ring-stone-200',
  info: 'bg-[#eaf0f7] text-[#2f5a85] ring-[#d3e0ee]',
  success: 'bg-[#e7f4ec] text-brand-700 ring-[#cfe6d8]',
  warning: 'bg-[#fdf1e2] text-[#b5620f] ring-[#f6dcb8]',
  danger: 'bg-red-50 text-red-700 ring-red-200',
  accent: 'bg-accent-50 text-accent-800 ring-accent-200',
};

const dots: Record<BadgeTone, string> = {
  neutral: 'bg-stone-400',
  info: 'bg-sky-500',
  success: 'bg-brand-500',
  warning: 'bg-amber-500',
  danger: 'bg-red-500',
  accent: 'bg-accent-500',
};

export function Badge({
  tone = 'neutral',
  dot = false,
  className,
  children,
}: {
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        tones[tone],
        className,
      )}
    >
      {dot ? <span className={cn('size-1.5 rounded-full', dots[tone])} aria-hidden /> : null}
      {children}
    </span>
  );
}

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-[22px] border border-sand-200 bg-white shadow-soft', className)} {...props} />;
}

export function CardHeader({
  title,
  description,
  actions,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-3 border-b border-sand-100 px-6 py-[18px]', className)}>
      <div className="min-w-0">
        <h3 className="text-[17px] font-extrabold text-stone-900">{title}</h3>
        {description ? <p className="mt-0.5 text-[13.5px] text-stone-500">{description}</p> : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function CardBody({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-6', className)} {...props} />;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-lg bg-stone-200', className)} aria-hidden />;
}

export function Spinner({ className, label = 'جاري التحميل' }: { className?: string; label?: string }) {
  return (
    <span role="status" className={cn('inline-flex items-center gap-2 text-sm text-stone-500', className)}>
      <Loader2 className="size-5 animate-spin text-brand-600" aria-hidden />
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 px-6 py-14 text-center', className)}>
      <div className="flex size-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
        {icon ?? <Inbox className="size-7" aria-hidden />}
      </div>
      <div>
        <p className="font-extrabold text-stone-900">{title}</p>
        {description ? <p className="mt-1 max-w-md text-sm text-stone-500">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 px-6 py-12 text-center">
      <div className="flex size-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
        <AlertTriangle className="size-6" aria-hidden />
      </div>
      <p className="max-w-md text-sm text-stone-600">{message}</p>
      {onRetry ? (
        <button type="button" onClick={onRetry} className="text-sm font-medium text-brand-700 hover:underline">
          إعادة المحاولة
        </button>
      ) : null}
    </div>
  );
}

export function Avatar({ name, className }: { name: string | null | undefined; className?: string }) {
  const initials = (name ?? '?')
    .replace(/^(د\.|م\.|أ\.)\s*/, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join(' ');
  return (
    <span
      className={cn(
        'inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-800',
        className,
      )}
      aria-hidden
    >
      {initials}
    </span>
  );
}

export function KeyValue({ label, children, className }: { label: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn('min-w-0', className)}>
      <dt className="text-xs font-medium text-stone-500">{label}</dt>
      <dd className="mt-1 break-words text-sm text-stone-900">{children}</dd>
    </div>
  );
}

export function ProgressBar({ value, tone = 'success', className }: { value: number; tone?: BadgeTone; className?: string }) {
  const pct = Math.max(0, Math.min(100, value));
  const bar: Record<BadgeTone, string> = {
    neutral: 'bg-stone-400',
    info: 'bg-sky-500',
    success: 'bg-brand-600',
    warning: 'bg-amber-500',
    danger: 'bg-red-500',
    accent: 'bg-accent-500',
  };
  return (
    <div
      className={cn('h-2 w-full overflow-hidden rounded-full bg-stone-100', className)}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className={cn('h-full rounded-full transition-all', bar[tone])} style={{ width: `${pct}%` }} />
    </div>
  );
}
