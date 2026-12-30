import { ROLES } from '@albaraka/shared';
import { Avatar, Button, cn, Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger } from '@albaraka/ui';
import { useQuery } from '@tanstack/react-query';
import { Bell, ExternalLink, FlaskConical, LogOut, Menu as MenuIcon, Search, UserRound, X } from 'lucide-react';
import { useEffect, useState } from 'react';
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
    queryFn: () => data().rpc<Record<string, Record<string, number> | null>>('dashboard_summary'),
    staleTime: 60_000,
  });
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { can } = useAuth();
  const summary = useDashboardSummary();
  const inbox = (summary.data?.inbox ?? {}) as Partial<Record<InboxKey, number>>;

  return (
    <nav className="flex h-full flex-col" aria-label="القائمة الرئيسية">
      <Link to="/" onClick={onNavigate} className="flex items-center gap-3 px-5 pt-5 pb-4">
        <img src={`${env.base}brand/logo-mark-white.png`} alt="" className="h-11 w-auto" />
        <span className="leading-tight">
          <span className="block text-sm font-bold text-white">جمعية البركة</span>
          <span className="block text-xs text-brand-200">لحفظ النعمة · النظام الداخلي</span>
        </span>
      </Link>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 pb-6">
        {NAV.map((group) => {
          const items = group.items.filter((i) => i.staff || (i.module && can(i.module, 'read')));
          if (!items.length) return null;
          return (
            <div key={group.label}>
              <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wide text-brand-300">{group.label}</p>
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const count = item.badge ? inbox[item.badge] ?? 0 : 0;
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.to === '/'}
                        onClick={onNavigate}
                        className={({ isActive }) =>
                          cn(
                            'flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors',
                            isActive ? 'bg-white font-semibold text-brand-800 shadow-sm' : 'text-brand-50/90 hover:bg-white/10 hover:text-white',
                          )
                        }
                      >
                        <item.icon className="size-[18px] shrink-0" aria-hidden />
                        <span className="flex-1 truncate">{item.label}</span>
                        {count > 0 ? (
                          <span className="rounded-full bg-accent-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">{count}</span>
                        ) : null}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
      <p className="border-t border-white/10 px-5 py-3 text-[11px] text-brand-200/80">تطوير: مؤسسة الموجات المتقدمة</p>
    </nav>
  );
}

export function AppShell() {
  const { access, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const location = useLocation();
  const summary = useDashboardSummary();
  const inbox = (summary.data?.inbox ?? {}) as Record<string, number>;
  const inboxTotal = Object.values(inbox).reduce((a, b) => a + (b ?? 0), 0);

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
  const roleLabel = access?.roles.map((r) => ROLES[r]?.label).join('، ');

  return (
    <div className="min-h-screen bg-sand-50">
      {data().mode === 'demo' ? (
        <div className="no-print flex items-center justify-center gap-2 bg-accent-500 px-4 py-1.5 text-center text-xs font-medium text-white">
          <FlaskConical className="size-3.5" aria-hidden />
          وضع العرض التجريبي: البيانات وهمية والتعديلات لا تُحفظ بعد تحديث الصفحة
        </div>
      ) : null}

      {/* الشريط الجانبي للشاشات الكبيرة */}
      <aside className="no-print fixed inset-y-0 start-0 z-30 hidden w-68 bg-gradient-to-b from-brand-800 to-brand-900 lg:block" style={{ top: data().mode === 'demo' ? 28 : 0 }}>
        <Sidebar />
      </aside>

      {/* القائمة في الجوال */}
      {mobileOpen ? (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <button type="button" className="absolute inset-0 bg-stone-950/50" aria-label="إغلاق القائمة" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 start-0 w-72 animate-slide-in-end bg-gradient-to-b from-brand-800 to-brand-900 shadow-lift">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute end-3 top-4 rounded-lg p-1.5 text-white/80 hover:bg-white/10"
              aria-label="إغلاق القائمة"
            >
              <X className="size-5" />
            </button>
            <Sidebar onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      ) : null}

      <div className="lg:ps-68">
        <header className="no-print sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-sand-200 bg-sand-50/85 px-4 backdrop-blur sm:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="فتح القائمة">
            <MenuIcon className="size-5" />
          </Button>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex h-10 max-w-md flex-1 items-center gap-2 rounded-xl border border-sand-300 bg-white px-3 text-sm text-stone-400 shadow-xs hover:border-stone-400"
          >
            <Search className="size-4" aria-hidden />
            <span className="flex-1 text-start">بحث شامل...</span>
            <kbd className="hidden rounded-md border border-sand-200 bg-sand-50 px-1.5 text-[11px] text-stone-500 sm:inline">Ctrl K</kbd>
          </button>
          <div className="ms-auto flex items-center gap-1">
            <Menu>
              <MenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={`الوارد الجديد: ${inboxTotal}`} className="relative">
                  <Bell className="size-5" />
                  {inboxTotal > 0 ? (
                    <span className="absolute end-1.5 top-1.5 flex size-4 items-center justify-center rounded-full bg-accent-500 text-[10px] font-bold text-white">
                      {inboxTotal > 9 ? '9+' : inboxTotal}
                    </span>
                  ) : null}
                </Button>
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
            <Menu>
              <MenuTrigger asChild>
                <button type="button" className="flex items-center gap-2.5 rounded-xl p-1.5 hover:bg-sand-100" aria-label="قائمة الحساب">
                  <Avatar name={profile?.full_name} />
                  <span className="hidden text-start leading-tight md:block">
                    <span className="block text-sm font-semibold text-stone-800">{profile?.full_name}</span>
                    <span className="block max-w-44 truncate text-xs text-stone-500">{roleLabel}</span>
                  </span>
                </button>
              </MenuTrigger>
              <MenuContent>
                <MenuLabel>{profile?.email}</MenuLabel>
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
          </div>
        </header>

        <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>

      <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  );
}
