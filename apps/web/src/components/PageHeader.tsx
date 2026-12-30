import type { ReactNode } from 'react';
import { Link } from 'react-router';

export interface Crumb {
  label: string;
  to?: string;
}

/** رأس الصفحات الداخلية: مسار التنقل والعنوان ونبذة قصيرة */
export function PageHeader({ title, description, crumbs = [], children }: { title: string; description?: ReactNode; crumbs?: Crumb[]; children?: ReactNode }) {
  return (
    <header className="border-b border-brand-100 bg-leaf">
      <div className="container-site py-10 sm:py-14">
        <nav aria-label="مسار التنقل" className="text-[14px] text-stone-600">
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <li>
              <Link to="/" className="hover:text-brand-700">
                الرئيسية
              </Link>
            </li>
            {crumbs.map((c, i) => {
              const last = i === crumbs.length - 1;
              return (
                <li key={c.label} className="flex items-center gap-2">
                  <span aria-hidden className="text-stone-400">/</span>
                  {c.to && !last ? (
                    <Link to={c.to} className="hover:text-brand-700">
                      {c.label}
                    </Link>
                  ) : (
                    <span aria-current={last ? 'page' : undefined} className={last ? 'text-stone-800' : undefined}>
                      {c.label}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
        <h1 className="mt-4 text-[34px] font-bold sm:text-[46px]">{title}</h1>
        {description ? <p className="measure mt-3 text-[18px] leading-9 text-stone-600">{description}</p> : null}
        {children}
      </div>
    </header>
  );
}
