import { toOptions } from '@albaraka/shared';
import { Button, Input, Select } from '@albaraka/ui';
import { Search, X } from 'lucide-react';
import { RelationSelect } from '@/components/RelationSelect';
import type { FilterDef } from './types';

export type FilterValues = Record<string, string>;

export function FilterBar({
  search,
  onSearch,
  searchPlaceholder,
  filters,
  values,
  onChange,
}: {
  search: string;
  onSearch: (value: string) => void;
  searchPlaceholder?: string;
  filters: FilterDef[];
  values: FilterValues;
  onChange: (key: string, value: string) => void;
}) {
  const active = Object.values(values).some(Boolean);
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-sand-100 p-4">
      <div className="relative min-w-56 flex-1">
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-stone-400" aria-hidden />
        <Input
          type="search"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder={searchPlaceholder ?? 'بحث...'}
          className="ps-9"
          aria-label="بحث"
        />
      </div>
      {filters.map((f) => {
        if (f.type === 'select' || f.type === 'boolean') {
          const options = f.type === 'boolean' ? { true: { label: 'نعم' }, false: { label: 'لا' } } : f.options ?? {};
          return (
            <div key={f.key} className="w-full sm:w-44">
              <Select value={values[f.key] ?? ''} onChange={(e) => onChange(f.key, e.target.value)} aria-label={f.label}>
                <option value="">{f.label}: الكل</option>
                {toOptions(options).map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </div>
          );
        }
        if (f.type === 'relation' && f.relation) {
          return (
            <div key={f.key} className="w-full sm:w-56">
              <RelationSelect spec={f.relation} value={values[f.key] || null} onChange={(v) => onChange(f.key, v ?? '')} placeholder={f.label} />
            </div>
          );
        }
        if (f.type === 'date-range') {
          return (
            <div key={f.key} className="flex w-full items-center gap-1.5 sm:w-auto">
              <Input
                type="date"
                aria-label={`${f.label} من`}
                value={values[`${f.key}__from`] ?? ''}
                onChange={(e) => onChange(`${f.key}__from`, e.target.value)}
                className="sm:w-40"
              />
              <span className="text-xs text-stone-400">إلى</span>
              <Input
                type="date"
                aria-label={`${f.label} إلى`}
                value={values[`${f.key}__to`] ?? ''}
                onChange={(e) => onChange(`${f.key}__to`, e.target.value)}
                className="sm:w-40"
              />
            </div>
          );
        }
        return null;
      })}
      {active ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => Object.keys(values).forEach((k) => values[k] && onChange(k, ''))}
        >
          <X className="size-4" /> مسح الفلاتر
        </Button>
      ) : null}
    </div>
  );
}
