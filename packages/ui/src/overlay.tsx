import * as DialogPrimitive from '@radix-ui/react-dialog';
import * as MenuPrimitive from '@radix-ui/react-dropdown-menu';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from './button';
import { cn } from './cn';

// -----------------------------------------------------------------------------
// نافذة حوار
// -----------------------------------------------------------------------------
export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const dialogSizes = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };

export function Dialog({ open, onOpenChange, title, description, children, footer, size = 'md' }: DialogProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#062a18]/45 backdrop-blur-[2px] data-[state=open]:animate-fade-in" />
        <DialogPrimitive.Content
          dir="rtl"
          className={cn(
            'fixed start-1/2 top-1/2 z-50 flex max-h-[90vh] w-[calc(100vw-2rem)] translate-x-1/2 -translate-y-1/2 flex-col rounded-2xl bg-white shadow-lift data-[state=open]:animate-scale-in',
            dialogSizes[size],
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-sand-100 px-6 py-4">
            <div>
              <DialogPrimitive.Title className="text-lg font-extrabold text-stone-900">{title}</DialogPrimitive.Title>
              {description ? (
                <DialogPrimitive.Description className="mt-1 text-sm text-stone-500">{description}</DialogPrimitive.Description>
              ) : (
                <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close asChild>
              <Button variant="ghost" size="icon-sm" aria-label="إغلاق">
                <X className="size-4" />
              </Button>
            </DialogPrimitive.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
          {footer ? <div className="flex flex-wrap justify-end gap-2 border-t border-sand-100 px-6 py-4">{footer}</div> : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

// -----------------------------------------------------------------------------
// لوحة جانبية للنماذج
// -----------------------------------------------------------------------------
export function Drawer({ open, onOpenChange, title, description, children, footer, size = 'lg' }: DialogProps) {
  const widths = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-2xl', xl: 'max-w-4xl' };
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#062a18]/45 backdrop-blur-[2px] data-[state=open]:animate-fade-in" />
        <DialogPrimitive.Content
          dir="rtl"
          className={cn(
            'fixed inset-y-0 end-0 z-50 flex w-full flex-col bg-white shadow-lift data-[state=open]:animate-slide-in-end',
            widths[size],
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-sand-100 px-6 py-4">
            <div>
              <DialogPrimitive.Title className="text-lg font-extrabold text-stone-900">{title}</DialogPrimitive.Title>
              {description ? (
                <DialogPrimitive.Description className="mt-1 text-sm text-stone-500">{description}</DialogPrimitive.Description>
              ) : (
                <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close asChild>
              <Button variant="ghost" size="icon-sm" aria-label="إغلاق">
                <X className="size-4" />
              </Button>
            </DialogPrimitive.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
          {footer ? <div className="flex flex-wrap justify-end gap-2 border-t border-sand-100 bg-sand-50/60 px-6 py-4">{footer}</div> : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  confirmLabel?: string;
  tone?: 'danger' | 'primary';
  loading?: boolean;
  onConfirm: () => void;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'تأكيد',
  tone = 'danger',
  loading,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            إلغاء
          </Button>
          <Button variant={tone} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    />
  );
}

// -----------------------------------------------------------------------------
// القائمة المنسدلة
// -----------------------------------------------------------------------------
export function Menu(props: MenuPrimitive.DropdownMenuProps) {
  return <MenuPrimitive.Root dir="rtl" modal={false} {...props} />;
}
export const MenuTrigger = MenuPrimitive.Trigger;

export function MenuContent({ children, align = 'end' }: { children: ReactNode; align?: 'start' | 'end' | 'center' }) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Content
        align={align}
        sideOffset={6}
        className="z-50 min-w-48 rounded-xl border border-sand-200 bg-white p-1.5 shadow-lift data-[state=open]:animate-scale-in"
      >
        {children}
      </MenuPrimitive.Content>
    </MenuPrimitive.Portal>
  );
}

export function MenuItem({
  children,
  onSelect,
  tone = 'default',
  disabled,
}: {
  children: ReactNode;
  onSelect?: () => void;
  tone?: 'default' | 'danger';
  disabled?: boolean;
}) {
  return (
    <MenuPrimitive.Item
      disabled={disabled}
      onSelect={onSelect}
      className={cn(
        'flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-3 py-2 text-sm outline-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
        tone === 'danger' ? 'text-red-600 data-[highlighted]:bg-red-50' : 'text-stone-700 data-[highlighted]:bg-sand-100',
      )}
    >
      {children}
    </MenuPrimitive.Item>
  );
}

export function MenuSeparator() {
  return <MenuPrimitive.Separator className="my-1 h-px bg-sand-200" />;
}

export function MenuLabel({ children }: { children: ReactNode }) {
  return <MenuPrimitive.Label className="px-3 py-1.5 text-xs font-medium text-stone-500">{children}</MenuPrimitive.Label>;
}

// -----------------------------------------------------------------------------
// التبويبات
// -----------------------------------------------------------------------------
export interface TabItem {
  value: string;
  label: ReactNode;
  count?: number;
  content: ReactNode;
}

export function Tabs({ items, defaultValue, className }: { items: TabItem[]; defaultValue?: string; className?: string }) {
  return (
    <TabsPrimitive.Root dir="rtl" defaultValue={defaultValue ?? items[0]?.value} className={className}>
      <TabsPrimitive.List className="flex gap-1 overflow-x-auto border-b border-sand-200" aria-label="الأقسام">
        {items.map((item) => (
          <TabsPrimitive.Trigger
            key={item.value}
            value={item.value}
            className="relative -mb-px flex shrink-0 items-center gap-2 border-b-[3px] border-transparent px-4 py-2.5 text-sm font-bold text-stone-500 transition-colors hover:text-stone-800 data-[state=active]:border-accent-500 data-[state=active]:text-brand-700"
          >
            {item.label}
            {item.count != null ? (
              <span className="rounded-full bg-sand-100 px-1.5 text-xs text-stone-600">{item.count}</span>
            ) : null}
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>
      {items.map((item) => (
        <TabsPrimitive.Content key={item.value} value={item.value} className="pt-5 focus-visible:outline-none">
          {item.content}
        </TabsPrimitive.Content>
      ))}
    </TabsPrimitive.Root>
  );
}
