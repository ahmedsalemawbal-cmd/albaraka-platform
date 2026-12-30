import { cn } from '@albaraka/ui';
import * as Dialog from '@radix-ui/react-dialog';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { ChevronDown, Mail, MapPin, Menu as MenuIcon, MessageCircle, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { env } from '@/env';
import { SURPLUS_MESSAGE, whatsappLink } from '@/lib/contact';
import { useSite } from '@/lib/queries';
import { buildNav, isActivePath, isGroup, type NavGroup } from './nav';

export function Brand() {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-3" aria-label="جمعية البركة لحفظ النعمة، الصفحة الرئيسية">
      <img src={`${env.base}brand/logo-mark.png`} alt="" className="h-12 w-auto sm:h-14" width={42} height={56} />
      <span className="flex flex-col leading-[1.35]">
        <span className="text-[17px] font-extrabold text-night sm:text-[19px]">جمعية البركة لحفظ النعمة</span>
        <span className="text-[12.5px] font-medium text-muted sm:text-[13px]">محافظة بيش، منطقة جازان</span>
      </span>
    </Link>
  );
}

const navItemClass = (active: boolean) =>
  cn(
    'inline-flex h-11 items-center border-b-[3px] text-[15.5px] font-bold transition-colors',
    active ? 'border-accent-500 text-brand-700' : 'border-transparent text-ink hover:text-brand-700',
  );

function GroupMenu({ group, active }: { group: NavGroup; active: boolean }) {
  return (
    <Dropdown.Root dir="rtl" modal={false}>
      <Dropdown.Trigger className={cn('group gap-1 outline-none data-[state=open]:text-brand-700', navItemClass(active))}>
        {group.label}
        <ChevronDown className="size-4 transition-transform group-data-[state=open]:rotate-180" aria-hidden />
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content
          align="start"
          sideOffset={12}
          className="z-50 min-w-60 rounded-2xl border border-line bg-white p-2 shadow-[0_22px_44px_rgb(11_61_35/0.14)] data-[state=open]:animate-scale-in"
        >
          {group.items.map((item) => (
            <Dropdown.Item key={item.to} asChild>
              <Link
                to={item.to}
                className="flex rounded-xl px-3.5 py-2.5 text-[15px] font-semibold text-ink outline-none data-[highlighted]:bg-leaf data-[highlighted]:text-brand-700"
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

/** زر بلاغ الفائض: واتساب إن ضبطت الجمعية رقمه، وإلا صفحة التواصل */
export function SurplusLink({ className, children }: { className: string; children: ReactNode }) {
  const { data: site } = useSite();
  const href = whatsappLink(site?.settings['site.contact'], SURPLUS_MESSAGE);
  return href ? (
    <a href={href} target="_blank" rel="noreferrer" className={className}>
      {children}
    </a>
  ) : (
    <Link to="/contact" className={className}>
      {children}
    </Link>
  );
}

function TopBar() {
  const { data: site } = useSite();
  const contact = site?.settings['site.contact'];
  const identity = site?.settings['site.identity'];
  return (
    <div className="bg-deep text-[13.5px] text-[#cfe1d6]">
      <div className="container-site flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-2">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
          {contact?.email ? (
            <a href={`mailto:${contact.email}`} className="inline-flex items-center gap-2 transition-colors hover:text-white">
              <Mail className="size-4 text-accent-400" aria-hidden />
              <span dir="ltr">{contact.email}</span>
            </a>
          ) : null}
          <span className="inline-flex items-center gap-2">
            <MapPin className="size-4 text-accent-400" aria-hidden />
            {contact?.address || 'محافظة بيش، منطقة جازان'}
          </span>
        </div>
        {identity?.license_no ? (
          <span className="hidden text-[#9fc2ad] sm:inline">
            رقم الترخيص <span className="ltr-nums">{identity.license_no}</span>
          </span>
        ) : null}
      </div>
    </div>
  );
}

export function Header() {
  const { data: site } = useSite();
  const nav = buildNav(site);
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  return (
    <>
      <TopBar />
      <header className="sticky top-0 z-40 border-b border-[#e6eee9] bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/90">
        <div className="container-site flex h-[76px] items-center justify-between gap-5 sm:h-[86px]">
          <Brand />

          <nav aria-label="القائمة الرئيسية" className="hidden items-center gap-7 xl:flex">
            {nav.map((entry) =>
              isGroup(entry) ? (
                <GroupMenu key={entry.label} group={entry} active={entry.items.some((i) => isActivePath(pathname, i.to))} />
              ) : (
                <NavLink key={entry.to} to={entry.to} end={entry.to === '/'} className={({ isActive }) => navItemClass(isActive)}>
                  {entry.label}
                </NavLink>
              ),
            )}
          </nav>

          <div className="flex items-center gap-2.5">
            <SurplusLink className="hidden h-12 items-center gap-2 rounded-xl bg-accent-500 px-5 text-[15px] font-extrabold text-[#1a1206] transition-colors hover:bg-accent-400 sm:inline-flex">
              <MessageCircle className="size-[18px]" aria-hidden />
              بلّغ عن فائض
            </SurplusLink>
            <Dialog.Root open={open} onOpenChange={setOpen}>
              <Dialog.Trigger
                className="inline-flex size-12 items-center justify-center rounded-xl border border-[#dfe8e2] text-night transition-colors hover:bg-leaf xl:hidden"
                aria-label="فتح القائمة"
              >
                <MenuIcon className="size-[22px]" aria-hidden />
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-50 bg-night/55 data-[state=open]:animate-fade-in" />
                <Dialog.Content
                  dir="rtl"
                  className="fixed inset-y-0 start-0 z-50 flex w-[min(88vw,380px)] flex-col bg-white outline-none data-[state=open]:animate-slide-in-start"
                >
                  <div className="pat-light flex h-[76px] shrink-0 items-center justify-between bg-night px-5">
                    <Dialog.Title className="text-[18px] font-extrabold text-white">القائمة</Dialog.Title>
                    <Dialog.Description className="sr-only">روابط صفحات موقع الجمعية</Dialog.Description>
                    <Dialog.Close
                      className="inline-flex size-11 items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/20"
                      aria-label="إغلاق القائمة"
                    >
                      <X className="size-5" aria-hidden />
                    </Dialog.Close>
                  </div>
                  <nav aria-label="القائمة الرئيسية" className="flex-1 overflow-y-auto px-3 py-4">
                    {nav.map((entry) =>
                      isGroup(entry) ? (
                        <div key={entry.label} className="mt-4 first:mt-0">
                          <p className="px-3 pb-1 text-[13px] font-bold text-muted">{entry.label}</p>
                          {entry.items.map((item) => (
                            <MobileLink key={item.to} to={item.to} label={item.label} active={isActivePath(pathname, item.to)} />
                          ))}
                        </div>
                      ) : (
                        <MobileLink key={entry.to} to={entry.to} label={entry.label} active={isActivePath(pathname, entry.to)} />
                      ),
                    )}
                  </nav>
                  <div className="grid gap-2 border-t border-line p-4">
                    <SurplusLink className="btn-mango h-12 w-full text-[15.5px]">
                      <MessageCircle className="size-[18px]" aria-hidden />
                      بلّغ عن فائض طعام
                    </SurplusLink>
                    <Link to="/volunteer" className="btn-palm h-12 w-full text-[15.5px]">
                      سجّل متطوعًا
                    </Link>
                  </div>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
          </div>
        </div>
      </header>
    </>
  );
}

function MobileLink({ to, label, active }: { to: string; label: string; active: boolean }) {
  return (
    <Link
      to={to}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex items-center gap-3 rounded-xl px-3 py-3 text-[16px] font-bold',
        active ? 'bg-leaf text-brand-700' : 'text-ink hover:bg-[#f7faf8]',
      )}
    >
      <span aria-hidden className={cn('h-5 w-1 rounded-full', active ? 'bg-accent-500' : 'bg-transparent')} />
      {label}
    </Link>
  );
}
