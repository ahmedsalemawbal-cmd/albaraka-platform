import { cn } from '@albaraka/ui';
import { RotateCcw, SearchX } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

export function Shimmer({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-2xl bg-stone-100', className)} aria-hidden />;
}

export function LoadingBlock({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-4" role="status" aria-label="جاري التحميل">
      {Array.from({ length: rows }).map((_, i) => (
        <Shimmer key={i} className="h-24" />
      ))}
    </div>
  );
}

export function ErrorBlock({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div className="rounded-3xl border border-red-200 bg-red-50 p-8 text-red-900" role="alert">
      <p className="font-bold">تعذّر تحميل المحتوى</p>
      <p className="mt-1 text-[15px] text-red-800">{message ?? 'تحقق من الاتصال بالإنترنت ثم أعد المحاولة.'}</p>
      {onRetry ? (
        <button type="button" onClick={onRetry} className="mt-4 inline-flex items-center gap-2 font-bold text-red-900 underline underline-offset-4">
          <RotateCcw className="size-4" aria-hidden />
          إعادة المحاولة
        </button>
      ) : null}
    </div>
  );
}

export function EmptyBlock({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-3xl border border-dashed border-stone-300 px-6 py-14 text-center">
      <p className="font-display text-xl font-bold text-brand-900">{title}</p>
      {children ? <div className="mx-auto mt-2 max-w-md text-[15px] text-stone-600">{children}</div> : null}
    </div>
  );
}

export function NotFoundBlock({ title = 'الصفحة غير موجودة', backTo = '/', backLabel = 'العودة للرئيسية' }: { title?: string; backTo?: string; backLabel?: string }) {
  return (
    <div className="container-site py-24 text-center">
      <SearchX className="mx-auto size-12 text-brand-300" aria-hidden />
      <h1 className="mt-6 text-[34px] font-bold">{title}</h1>
      <p className="mx-auto mt-3 max-w-md text-stone-600">ربما نُقل الرابط أو لم يعد منشورًا. جرّب الصفحة الرئيسية أو تواصل معنا إن احتجت شيئًا محددًا.</p>
      <Link to={backTo} className="btn-palm mt-8">
        {backLabel}
      </Link>
    </div>
  );
}
