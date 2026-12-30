import { ChevronLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { env } from '@/env';

export interface Crumb {
  label: string;
  to?: string;
}

/** رأس الصفحات الداخلية: شريط أخضر بالنقشة، مسار التنقل والعنوان ونبذة قصيرة */
export function PageHeader({ title, description, crumbs = [], children }: { title: string; description?: ReactNode; crumbs?: Crumb[]; children?: ReactNode }) {
  return (
    <header className="pat-light relative overflow-hidden bg-night text-white">
      <img
        src={`${env.base}brand/logo-mark-white.png`}
        alt=""
        aria-hidden
        className="pointer-events-none absolute -top-16 -end-10 h-[340px] w-auto opacity-[0.06] select-none"
      />
      <div className="container-site relative py-12 sm:py-16">
        <nav aria-label="مسار التنقل" className="text-[14px] text-[#9fc2ad]">
          <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
            <li>
              <Link to="/" className="transition-colors hover:text-white">
                الرئيسية
              </Link>
            </li>
            {crumbs.map((c, i) => {
              const last = i === crumbs.length - 1;
              return (
                <li key={c.label} className="flex items-center gap-1.5">
                  <ChevronLeft aria-hidden className="size-4 opacity-60" />
                  {c.to && !last ? (
                    <Link to={c.to} className="transition-colors hover:text-white">
                      {c.label}
                    </Link>
                  ) : (
                    <span aria-current={last ? 'page' : undefined} className={last ? 'font-semibold text-accent-300' : undefined}>
                      {c.label}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
        <h1 className="mt-4 text-[32px] leading-[1.35] font-black text-white sm:text-[44px]">{title}</h1>
        {description ? <p className="measure mt-3 text-[17px] leading-[1.95] text-[#cfe1d6] sm:text-[18px]">{description}</p> : null}
        {children}
      </div>
    </header>
  );
}
