import { cn } from '@albaraka/ui';
import * as Popover from '@radix-ui/react-popover';
import { useQuery } from '@tanstack/react-query';
import { Check, ChevronsUpDown, Loader2, Search, X } from 'lucide-react';
import { useState } from 'react';
import { data } from '@/lib/data';
import { useDebounced } from '@/lib/hooks';
import type { RelationSpec, Row } from '@/resources/types';

export interface RelationSelectProps {
  spec: RelationSpec;
  value: string | null | undefined;
  onChange: (value: string | null, row?: Row) => void;
  placeholder?: string;
  id?: string;
  invalid?: boolean;
  disabled?: boolean;
  describedBy?: string;
}

/** قائمة اختيار قابلة للبحث من جدول آخر (تتحمل آلاف السجلات) */
export function RelationSelect({ spec, value, onChange, placeholder = 'اختر...', id, invalid, disabled, describedBy }: RelationSelectProps) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState('');
  const debounced = useDebounced(term, 250);
  const valueField = spec.valueField ?? 'id';

  const options = useQuery({
    queryKey: ['relation-options', spec.resource, debounced, spec.filters],
    enabled: open,
    queryFn: () =>
      data().list<Row>({
        resource: spec.resource,
        filters: spec.filters ?? [],
        search: { columns: spec.searchFields ?? [spec.labelField], term: debounced },
        sort: [spec.sort ?? { column: spec.labelField, ascending: true }],
        pageSize: 30,
      }),
  });

  const selected = useQuery({
    queryKey: ['relation-one', spec.resource, value],
    enabled: Boolean(value),
    queryFn: () => data().getOne<Row>(spec.resource, String(value), valueField),
    staleTime: 5 * 60_000,
  });

  const label = value ? (selected.data ? String(selected.data[spec.labelField] ?? '') : '…') : '';

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <div className="relative">
        <Popover.Trigger asChild disabled={disabled}>
          <button
            id={id}
            type="button"
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            aria-haspopup="listbox"
            className={cn(
              'flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-stone-300 bg-white px-3.5 text-start text-sm shadow-xs transition-colors hover:border-stone-400 focus:border-brand-600 focus:outline-none focus:ring-3 focus:ring-brand-600/15 disabled:cursor-not-allowed disabled:bg-stone-50',
              invalid && 'border-red-500',
              value ? 'pe-16' : 'pe-9',
            )}
          >
            <span className={cn('truncate', !value && 'text-stone-400')}>{label || placeholder}</span>
          </button>
        </Popover.Trigger>
        <span className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-stone-400">
          <ChevronsUpDown className="size-4" aria-hidden />
        </span>
        {value && !disabled ? (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="absolute end-8 top-1/2 -translate-y-1/2 rounded-md p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
            aria-label="مسح الاختيار"
          >
            <X className="size-3.5" />
          </button>
        ) : null}
      </div>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          className="z-[60] w-[var(--radix-popover-trigger-width)] min-w-64 rounded-xl border border-sand-200 bg-white p-2 shadow-lift data-[state=open]:animate-scale-in"
          dir="rtl"
        >
          <div className="relative mb-2">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-stone-400" aria-hidden />
            <input
              autoFocus
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="ابحث..."
              className="h-9 w-full rounded-lg border border-stone-200 bg-sand-50 ps-9 pe-3 text-sm focus:border-brand-600 focus:outline-none"
            />
          </div>
          <ul role="listbox" className="max-h-64 overflow-y-auto">
            {options.isLoading ? (
              <li className="flex justify-center py-4">
                <Loader2 className="size-4 animate-spin text-stone-400" />
              </li>
            ) : options.data?.rows.length ? (
              options.data.rows.map((row) => {
                const v = String(row[valueField]);
                const isSelected = v === value;
                return (
                  <li key={v}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        onChange(v, row);
                        setOpen(false);
                        setTerm('');
                      }}
                      className={cn(
                        'flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-start text-sm hover:bg-sand-100',
                        isSelected && 'bg-brand-50 text-brand-800',
                      )}
                    >
                      <span className="min-w-0">
                        <span className="block truncate">{String(row[spec.labelField] ?? '')}</span>
                        {spec.secondaryField && row[spec.secondaryField] ? (
                          <span className="block truncate text-xs text-stone-500">{String(row[spec.secondaryField])}</span>
                        ) : null}
                      </span>
                      {isSelected ? <Check className="size-4 shrink-0" /> : null}
                    </button>
                  </li>
                );
              })
            ) : (
              <li className="px-3 py-4 text-center text-sm text-stone-500">لا توجد نتائج</li>
            )}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
