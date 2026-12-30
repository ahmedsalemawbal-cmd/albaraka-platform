import {
  formatDate,
  formatDateShort,
  formatDateTime,
  formatInteger,
  formatMoney,
  formatNumber,
  labelOf,
} from '@albaraka/shared';
import { Check, Minus } from 'lucide-react';
import type { ReactNode } from 'react';
import { StatusBadge } from '@/components/StatusBadge';
import type { ColumnDef, DetailItem, Row } from './types';

export function renderValue(item: Pick<ColumnDef, 'type' | 'options' | 'render'> & { key: string }, row: Row): ReactNode {
  if (item.render) return item.render(row);
  const value = row[item.key];
  if (value == null || value === '' || (Array.isArray(value) && value.length === 0)) {
    return <span className="text-stone-400">—</span>;
  }
  switch (item.type) {
    case 'badge':
      return item.options ? <StatusBadge map={item.options} value={value} /> : String(value);
    case 'date':
      return <span className="whitespace-nowrap">{formatDate(value as string)}</span>;
    case 'datetime':
      return <span className="whitespace-nowrap">{formatDateTime(value as string)}</span>;
    case 'money':
      return <span className="whitespace-nowrap font-medium tabular-nums">{formatMoney(value as number)}</span>;
    case 'number':
      return <span className="tabular-nums">{formatNumber(value as number)}</span>;
    case 'integer':
      return <span className="tabular-nums">{formatInteger(value as number)}</span>;
    case 'boolean':
      return value ? (
        <Check className="size-4 text-brand-600" aria-label="نعم" />
      ) : (
        <Minus className="size-4 text-stone-300" aria-label="لا" />
      );
    case 'tags':
      return (
        <span className="flex flex-wrap gap-1">
          {(value as string[]).map((t) => (
            <span key={t} className="rounded-md bg-sand-100 px-1.5 py-0.5 text-xs text-stone-700">
              {item.options ? labelOf(item.options, t) : t}
            </span>
          ))}
        </span>
      );
    case 'phone':
      return (
        <a href={`tel:${String(value)}`} className="ltr-nums tabular-nums hover:text-brand-700" onClick={(e) => e.stopPropagation()}>
          {String(value)}
        </a>
      );
    case 'mono':
      return <span className="ltr-nums font-mono text-xs text-stone-600">{String(value)}</span>;
    default:
      return item.options ? labelOf(item.options, String(value)) : String(value);
  }
}

/** قيمة نصية/رقمية مناسبة للتصدير */
export function exportValue(col: ColumnDef, row: Row): unknown {
  if (col.exportValue) return col.exportValue(row);
  const value = row[col.key];
  if (value == null) return '';
  switch (col.type) {
    case 'badge':
      return col.options ? labelOf(col.options, String(value)) : value;
    case 'date':
      return formatDateShort(value as string);
    case 'datetime':
      return formatDateTime(value as string);
    case 'boolean':
      return value ? 'نعم' : 'لا';
    case 'tags':
      return (value as string[]).map((t) => (col.options ? labelOf(col.options, t) : t)).join('، ');
    case 'money':
    case 'number':
    case 'integer':
      return Number(value);
    default:
      return col.options ? labelOf(col.options, String(value)) : value;
  }
}

export function exportType(col: ColumnDef): 'text' | 'number' | 'money' | 'date' {
  if (col.type === 'money') return 'money';
  if (col.type === 'number' || col.type === 'integer') return 'number';
  return 'text';
}

export function detailFromColumn(col: ColumnDef): DetailItem {
  return { key: col.key, label: col.label, ...(col.type ? { type: col.type } : {}), ...(col.options ? { options: col.options } : {}), ...(col.render ? { render: col.render } : {}) };
}
