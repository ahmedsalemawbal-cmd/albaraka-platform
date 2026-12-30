import { ROLES } from '@albaraka/shared';
import { cn, Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger } from '@albaraka/ui';
import { useQuery } from '@tanstack/react-query';
import { Bell, ChevronsUpDown, ExternalLink, FlaskConical, LogOut, Menu as MenuIcon, Plus, Search, UserRound, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useAuth } from '@/auth/AuthContext';
import { env } from '@/env';
import { openInNewTab } from '@/lib/hooks';
import { data } from '@/lib/data';
import { GlobalSearch } from './GlobalSearch';
import { NAV, type InboxKey } from './nav';

export function useDashboardSummary() {
  return useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: () => data().rpc<Record<string, unknown>>('dashboard_summary'),
    staleTime: 60_000,
  });
}

/** الحرف الأول من الاسم (بلا ألقاب) في دائرة برتقالية كما في التصميم */
function Initial({ name }: { name: string | null | undefined }) {
  const letter = (name ?? '').replace(/^(د\.|م\.|أ\.)\s*/, '').trim().charAt(0) || '؟';
  return (
    <span aria-hidden className="flex size-[42px] shrink-0 items-center justify-center rounded-full bg-accent-500 text-[16px] font-black text-[#1a1206]">
      {letter}
    </span>
  );
}

/** قائمة الحساب: تُفتح من بطاقة المستخدم في الشريط الجانبي أو من الصورة في الجوال */
function AccountMenu({ children, align = 'start' }: { children: ReactNode; align?: 'start' | 'end' }) {
  const { access, signOut } = useAuth();
  return (
    <Menu>
      <MenuTrigger asChild>{children}</MenuTrigger>
      <MenuContent align={align}>
        <MenuLabel>{access?.profile?.email}</MenuLabel>
        <MenuItem>
          <Link to="/profile" className="flex w-full items-center gap-2.5">
            <UserRound className="size-4" /> ملفي الشخصي
          </Link>
        </MenuItem>
        <MenuItem onSelect={() => openInNewTab(env.siteUrl)}>
          <ExternalLink className="size-4" /> فتح الموقع العام
        </MenuItem>
        <MenuSeparator />
        <MenuItem tone="danger" onSelect={() => void signOut()}>
          <LogOut className="size-4" /> تسجيل الخروج
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { can, access } = useAuth();
  const summary = useDashboardSummary();
  const inbox = (summary.data?.inbox ?? {}) as Partial<Record<InboxKey, number>>;
  const profile = access?.profile;
  const roleLabel = access?.roles.map((r) => ROLES[r]?.label).join('، ');

  return (
    <nav className="pat-light flex h-full flex-col bg-night text-[#cfe1d6]" aria-label="القائمة الرئيسية">
      <Link to="/" onClick={onNavigate} className="mx-3.5 mt-[22px] flex items-center gap-3 border-b border-white/10 px-2 pt-1 pb-3.5">
        <img src={`${env.base}brand/logo-mark-white.png`} alt="" className="h-[46px] w-auto" width={35} height={46} />
        <span className="flex flex-col leading-[1.35]">
          <span className="text-[17px] font-extrabold text-white">جمعية البركة</span>
          <span className="text-[12.5px] text-[#9fc2ad]">النظام الإداري</span>
        </span>
      </Link>

      <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-3.5 py-[18px] [scrollbar-color:rgb(255_255_255/0.18)_transparent] [scrollbar-width:thin]">
        {NAV.map((group) => {
          const items = group.items.filter((i) => i.staff || (i.module && can(i.module, 'read')));
          if (!items.length) return null;
          return (
            <div key={group.label} className="flex flex-col gap-0.5">
              <p className="px-3 pb-1.5 text-[12px] font-bold text-[#8fb5a0]">{group.label}</p>
              {items.map((item) => {
                const count = item.badge ? (inbox[item.badge] ?? 0) : 0;
                return (
                  <NavLink key={item.to} to={item.to} end={item.to === '/'} onClick={onNavigate} className="side-link">
                    <item.icon className="size-[19px] shrink-0" aria-hidden />
                    <span className="flex-1 truncate">{item.label}</span>
                    {count > 0 ? (
                      <span className="rounded-full bg-accent-500 px-2 py-px text-[12px] leading-5 font-extrabold text-[#1a1206]">
                        <span className="sr-only">جديد: </span>
                        {count}
                      </span>
                    ) : null}
                  </NavLink>
                );
              })}
            </div>
          );
        })}
      </div>

      <div className="px-3.5 pb-4">
        <AccountMenu>
          <button
            type="button"
            className="flex w-full items-center gap-3 rounded-2xl bg-white/[0.07] p-3 text-start transition-colors hover:bg-white/[0.11]"
            aria-label="قائمة الحساب"
          >
            <Initial name={profile?.full_name} />
            <span className="min-w-0 flex-1 leading-[1.4]">
              <span className="block truncate text-[14.5px] font-extrabold text-white">{profile?.full_name}</span>
              <span className="block truncate text-[12.5px] text-[#9fc2ad]">{roleLabel}</span>
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-[#9fc2ad]" aria-hidden />
          </button>
        </AccountMenu>
        <p className="mt-3 px-1 text-[11px] text-[#8fb5a0]/80">تطوير مؤسسة الموجات المتقدمة</p>
      </div>
    </nav>
  );
}

export function AppShell() {
  const { access, can } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const location = useLocation();
  const summary = useDashboardSummary();
  const inbox = (summary.data?.inbox ?? {}) as Record<string, number>;
  const inboxTotal = Object.values(inbox).reduce((a, b) => a + (b ?? 0), 0);
  const demo = data().mode === 'demo';

  useEffect(() => setMobileOpen(false), [location.pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const profile = access?.profile;

  return (
    <div className="min-h-screen bg-canvas">
      {demo ? (
        <div className="no-print flex min-h-7 items-center justify-center gap-2 bg-accent-500 px-4 py-1 text-center text-xs font-bold text-[#1a1206] lg:h-7 lg:py-0">
          <FlaskConical className="size-3.5" aria-hidden />
          وضع العرض التجريبي: البيانات وهمية والتعديلات لا تُحفظ بعد تحديث الصفحة
        </div>
      ) : null}

      {/* الشريط الجانبي للشاشات الكبيرة */}
      <aside className={cn('no-print fixed start-0 bottom-0 z-30 hidden w-[272px] lg:block', demo ? 'top-7' : 'top-0')}>
        <Sidebar />
      </aside>

      {/* القائمة في الجوال */}
      {mobileOpen ? (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <button type="button" className="absolute inset-0 bg-deep/55" aria-label="إغلاق القائمة" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 start-0 w-[288px] animate-slide-in-end shadow-lift">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute end-3 top-5 z-10 rounded-lg p-1.5 text-white/80 hover:bg-white/10"
              aria-label="إغلاق القائمة"
            >
              <X className="size-5" />
            </button>
            <Sidebar onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      ) : null}

      <div className="lg:ps-[272px]">
        <header className="no-print sticky top-0 z-20 border-b border-line/70 bg-canvas/90 backdrop-blur">
          <div className="mx-auto flex h-[74px] max-w-[1400px] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              className="flex size-[50px] shrink-0 items-center justify-center rounded-[14px] border border-line bg-white text-stone-900 lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="فتح القائمة"
            >
              <MenuIcon className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-[50px] max-w-[520px] min-w-0 flex-1 items-center gap-2.5 rounded-[14px] border border-line bg-white px-4 text-[15px] text-stone-400 transition-colors hover:border-stone-300"
            >
              <Search className="size-[19px] shrink-0" aria-hidden />
              <span className="flex-1 truncate text-start">ابحث في المستفيدين والشركاء والمتطوعين...</span>
              <kbd dir="ltr" className="hidden rounded-lg bg-stone-100 px-2 py-0.5 font-sans text-[12px] font-bold text-stone-500 sm:inline">
                Ctrl K
              </kbd>
            </button>
            <div className="ms-auto flex items-center gap-2.5">
              <Menu>
                <MenuTrigger asChild>
                  <button
                    type="button"
                    aria-label={`الوارد الجديد من الموقع: ${inboxTotal}`}
                    className="relative flex size-[50px] items-center justify-center rounded-[14px] border border-line bg-white text-stone-900 transition-colors hover:border-stone-300"
                  >
                    <Bell className="size-[21px]" />
                    {inboxTotal > 0 ? (
                      <span className="absolute end-[9px] top-2 flex size-[18px] items-center justify-center rounded-full bg-accent-500 text-[11px] font-black text-[#1a1206]">
                        {inboxTotal > 9 ? '9+' : inboxTotal}
                      </span>
                    ) : null}
                  </button>
                </MenuTrigger>
                <MenuContent>
                  <MenuLabel>الوارد الجديد من الموقع</MenuLabel>
                  {'volunteer_applications' in inbox ? (
                    <MenuItem>
                      <Link to="/volunteers?tab=pending" className="flex w-full justify-between gap-6">
                        طلبات التطوع <b>{inbox.volunteer_applications}</b>
                      </Link>
                    </MenuItem>
                  ) : null}
                  {'partnership_requests' in inbox ? (
                    <MenuItem>
                      <Link to="/partnership-requests" className="flex w-full justify-between gap-6">
                        طلبات الشراكة <b>{inbox.partnership_requests}</b>
                      </Link>
                    </MenuItem>
                  ) : null}
                  {'contact_messages' in inbox ? (
                    <MenuItem>
                      <Link to="/messages" className="flex w-full justify-between gap-6">
                        رسائل التواصل <b>{inbox.contact_messages}</b>
                      </Link>
                    </MenuItem>
                  ) : null}
                  {Object.keys(inbox).length === 0 ? <MenuLabel>لا يوجد</MenuLabel> : null}
                </MenuContent>
              </Menu>
              {can('food', 'create') ? (
                <Link
                  to="/food-receipts?new=1"
                  className="hidden h-[50px] items-center gap-2 rounded-[14px] bg-brand-700 px-5 text-[15px] font-extrabold text-white transition-colors hover:bg-night sm:inline-flex"
                >
                  <Plus className="size-[18px]" strokeWidth={2.4} aria-hidden />
                  عملية استلام
                </Link>
              ) : null}
              <AccountMenu align="end">
                <button type="button" className="rounded-full lg:hidden" aria-label="قائمة الحساب">
                  <Initial name={profile?.full_name} />
                </button>
              </AccountMenu>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1400px] px-4 pt-6 pb-10 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>

      <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  );
}
