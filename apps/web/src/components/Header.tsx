import { cn } from '@albaraka/ui';
import * as Dialog from '@radix-ui/react-dialog';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { ChevronDown, Menu as MenuIcon, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { env } from '@/env';
import { useSite } from '@/lib/queries';
import { buildNav, isActivePath, isGroup, type NavGroup } from './nav';

function Brand({ onDark = false }: { onDark?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-3" aria-label="جمعية البركة لحفظ النعمة، الصفحة الرئيسية">
      <img src={`${env.base}brand/${onDark ? 'logo-mark-white' : 'logo-mark'}.png`} alt="" className="h-11 w-auto" width={36} height={48} />
      <span className="leading-tight">
        <span className={cn('block font-display text-[19px] font-bold', onDark ? 'text-white' : 'text-brand-900')}>جمعية البركة لحفظ النعمة</span>
        <span className={cn('block text-[13px]', onDark ? 'text-white/70' : 'text-stone-500')}>محافظة بيش، منطقة جازان</span>
      </span>
    </Link>
  );
}

function GroupMenu({ group, active }: { group: NavGroup; active: boolean }) {
  return (
    <Dropdown.Root dir="rtl" modal={false}>
      <Dropdown.Trigger
        className={cn(
          'group inline-flex h-10 items-center gap-1 rounded-lg px-3 text-[15px] font-semibold outline-none transition-colors hover:text-brand-700 data-[state=open]:text-brand-700',
          active ? 'text-brand-700' : 'text-stone-700',
        )}
      >
        {group.label}
        <ChevronDown className="size-4 transition-transform group-data-[state=open]:rotate-180" aria-hidden />
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content
          align="start"
          sideOffset={8}
          className="z-50 min-w-56 rounded-2xl border border-stone-200 bg-white p-2 shadow-lift data-[state=open]:animate-scale-in"
        >
          {group.items.map((item) => (
            <Dropdown.Item key={item.to} asChild>
              <Link
                to={item.to}
                className="flex rounded-xl px-3 py-2.5 text-[15px] text-stone-700 outline-none data-[highlighted]:bg-brand-50 data-[highlighted]:text-brand-800"
              >
                {item.label}
              </Link>
            </Dropdown.Item>
          ))}
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}

export function Header() {
  const { data: site } = useSite();
  const nav = buildNav(site);
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  return (
    <header
      className={cn(
        'sticky top-0 z-40 bg-white/95 backdrop-blur transition-[border-color,box-shadow]',
        scrolled ? 'border-b border-stone-200 shadow-[0_1px_0_rgb(0_0_0/0.02)]' : 'border-b border-transparent',
      )}
    >
      <div className="container-site flex h-[76px] items-center justify-between gap-4">
        <Brand />

        <nav aria-label="القائمة الرئيسية" className="hidden items-center gap-0.5 xl:flex">
          {nav.map((entry) =>
            isGroup(entry) ? (
              <GroupMenu key={entry.label} group={entry} active={entry.items.some((i) => isActivePath(pathname, i.to))} />
            ) : (
              <NavLink
                key={entry.to}
                to={entry.to}
                end={entry.to === '/'}
                className={({ isActive }) =>
                  cn('inline-flex h-10 items-center rounded-lg px-3 text-[15px] font-semibold transition-colors hover:text-brand-700', isActive ? 'text-brand-700' : 'text-stone-700')
                }
              >
                {entry.label}
              </NavLink>
            ),
          )}
        </nav>

        <div className="flex items-center gap-2">
          <Link to="/volunteer" className="btn-palm hidden h-11 px-5 text-[15px] sm:inline-flex">
            تطوّع معنا
          </Link>
          <Dialog.Root open={open} onOpenChange={setOpen}>
            <Dialog.Trigger className="inline-flex size-11 items-center justify-center rounded-xl text-brand-900 hover:bg-brand-50 xl:hidden" aria-label="فتح القائمة">
              <MenuIcon className="size-6" aria-hidden />
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/40 data-[state=open]:animate-fade-in" />
              <Dialog.Content
                dir="rtl"
                className="fixed inset-y-0 start-0 z-50 flex w-[min(88vw,380px)] flex-col bg-white shadow-lift outline-none data-[state=open]:animate-slide-in-start"
              >
                <div className="flex h-[76px] items-center justify-between border-b border-stone-100 px-5">
                  <Dialog.Title className="font-display text-lg font-bold text-brand-900">القائمة</Dialog.Title>
                  <Dialog.Description className="sr-only">روابط صفحات موقع الجمعية</Dialog.Description>
                  <Dialog.Close className="inline-flex size-10 items-center justify-center rounded-xl hover:bg-stone-100" aria-label="إغلاق القائمة">
                    <X className="size-5" aria-hidden />
                  </Dialog.Close>
                </div>
                <nav aria-label="القائمة الرئيسية" className="flex-1 overflow-y-auto px-3 py-4">
                  {nav.map((entry) =>
                    isGroup(entry) ? (
                      <div key={entry.label} className="mt-4 first:mt-0">
                        <p className="px-3 pb-1 text-[13px] font-semibold text-stone-500">{entry.label}</p>
                        {entry.items.map((item) => (
                          <MobileLink key={item.to} to={item.to} label={item.label} active={isActivePath(pathname, item.to)} />
                        ))}
                      </div>
                    ) : (
                      <MobileLink key={entry.to} to={entry.to} label={entry.label} active={isActivePath(pathname, entry.to)} />
                    ),
                  )}
                </nav>
                <div className="border-t border-stone-100 p-4">
                  <Link to="/volunteer" className="btn-palm w-full">
                    تطوّع معنا
                  </Link>
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </div>
    </header>
  );
}

function MobileLink({ to, label, active }: { to: string; label: string; active: boolean }) {
  return (
    <Link
      to={to}
      aria-current={active ? 'page' : undefined}
      className={cn('flex rounded-xl px-3 py-3 text-[16px] font-semibold', active ? 'bg-brand-50 text-brand-800' : 'text-stone-800 hover:bg-stone-50')}
    >
      {label}
    </Link>
  );
}

export { Brand };
