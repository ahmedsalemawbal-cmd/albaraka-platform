import { MessageCircle } from 'lucide-react';
import { Suspense } from 'react';
import { Outlet, ScrollRestoration, useLocation } from 'react-router';
import { env } from '@/env';
import { SURPLUS_MESSAGE, whatsappLink } from '@/lib/contact';
import { useSite } from '@/lib/queries';
import { Footer } from './Footer';
import { Header } from './Header';
import { Shimmer } from './States';

function RouteFallback() {
  return (
    <div className="container-site space-y-6 py-16" role="status" aria-label="جاري تحميل الصفحة">
      <Shimmer className="h-10 w-1/3" />
      <Shimmer className="h-5 w-2/3" />
      <Shimmer className="h-64" />
    </div>
  );
}

/** زر عائم لبلاغ الفائض عبر واتساب (يظهر فقط إذا ضبطت الجمعية رقم واتساب) */
function SurplusFab() {
  const { data: site } = useSite();
  const { pathname } = useLocation();
  const href = whatsappLink(site?.settings['site.contact'], SURPLUS_MESSAGE);
  if (!href || pathname === '/' || pathname === '/contact') return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="fixed bottom-5 end-5 z-30 inline-flex h-[52px] items-center gap-2 rounded-full bg-accent-500 px-5 text-[15px] font-extrabold text-[#1a1206] shadow-[0_14px_30px_rgb(11_61_35/0.25)] transition-colors hover:bg-accent-400 print:hidden"
    >
      <MessageCircle className="size-5" aria-hidden />
      بلّغ عن فائض
    </a>
  );
}

export function Layout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-xl bg-night px-4 py-2 font-bold text-white focus:not-sr-only focus:fixed focus:start-4 focus:top-4"
      >
        تخطَّ إلى المحتوى
      </a>
      {env.mode === 'demo' ? (
        <div className="bg-accent-500 px-4 py-2 text-center text-[13px] font-bold text-[#1a1206]">
          نسخة عرض تجريبية: المحتوى والأرقام للتوضيح فقط، والنماذج لا تُرسل لأي جهة.
        </div>
      ) : null}
      <Header />
      <main id="main" className="flex-1" tabIndex={-1}>
        <Suspense fallback={<RouteFallback />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <SurplusFab />
      <ScrollRestoration />
    </div>
  );
}
