import type { SortSpec } from '@albaraka/shared';
import { cn, Skeleton, Table, TBody, Td, Th, THead, Tr } from '@albaraka/ui';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import type { ReactNode } from 'react';
import { renderValue } from '@/resources/cells';
import type { ColumnDef, Row } from '@/resources/types';

export interface DataTableProps {
  columns: ColumnDef[];
  rows: Row[];
  loading?: boolean;
  sort?: SortSpec | null;
  onSort?: (sort: SortSpec) => void;
  onRowClick?: (row: Row) => void;
  actions?: (row: Row) => ReactNode;
  empty?: ReactNode;
  rowKey?: (row: Row) => string;
  compact?: boolean;
}

export function DataTable({ columns, rows, loading, sort, onSort, onRowClick, actions, empty, rowKey, compact }: DataTableProps) {
  const keyOf = rowKey ?? ((row: Row) => String(row.id ?? JSON.stringify(row)));

  if (loading) {
    return (
      <div className="space-y-2 p-4" aria-busy>
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    );
  }
  if (!rows.length) return <>{empty}</>;

  const [primary, ...rest] = columns;

  return (
    <>
      {/* الجوال: بطاقات */}
      <ul className="divide-y divide-sand-100 md:hidden">
        {rows.map((row) => (
          <li key={keyOf(row)}>
            <div
              role={onRowClick ? 'button' : undefined}
              tabIndex={onRowClick ? 0 : undefined}
              onClick={() => onRowClick?.(row)}
              onKeyDown={(e) => {
                if (onRowClick && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  onRowClick(row);
                }
              }}
              className={cn('flex items-start gap-3 px-4 py-3', onRowClick && 'cursor-pointer active:bg-sand-50')}
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                {primary ? <div className="font-semibold text-stone-900">{renderValue(primary, row)}</div> : null}
                <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                  {rest
                    .filter((c) => !c.secondary)
                    .slice(0, 4)
                    .map((c) => (
                      <div key={c.key} className="min-w-0">
                        <dt className="text-stone-400">{c.label}</dt>
                        <dd className="truncate text-stone-700">{renderValue(c, row)}</dd>
                      </div>
                    ))}
                </dl>
              </div>
              {actions ? (
                <div onClick={(e) => e.stopPropagation()} className="shrink-0">
                  {actions(row)}
                </div>
              ) : null}
            </div>
          </li>
        ))}
      </ul>

      {/* الشاشات الأكبر: جدول */}
      <div className="hidden md:block">
        <Table>
          <THead>
            <Tr>
              {columns.map((c) => {
                const active = sort?.column === c.key;
                const sortable = c.sortable !== false && onSort;
                return (
                  <Th key={c.key} className={cn(c.secondary && 'hidden xl:table-cell', c.className)}>
                    {sortable ? (
                      <button
                        type="button"
                        onClick={() => onSort({ column: c.key, ascending: active ? !sort?.ascending : true })}
                        className="inline-flex items-center gap-1 hover:text-stone-800"
                        aria-sort={active ? (sort?.ascending ? 'ascending' : 'descending') : undefined}
                      >
                        {c.label}
                        {active ? (
                          sort?.ascending ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />
                        ) : (
                          <ArrowUpDown className="size-3 opacity-30" />
                        )}
                      </button>
                    ) : (
                      c.label
                    )}
                  </Th>
                );
              })}
              {actions ? <Th className="w-12"><span className="sr-only">إجراءات</span></Th> : null}
            </Tr>
          </THead>
          <TBody>
            {rows.map((row) => (
              <Tr
                key={keyOf(row)}
                onClick={() => onRowClick?.(row)}
                className={cn(onRowClick && 'cursor-pointer hover:bg-brand-50/40')}
              >
                {columns.map((c, i) => (
                  <Td
                    key={c.key}
                    className={cn(compact && 'py-2', i === 0 && 'font-medium text-stone-900', c.secondary && 'hidden xl:table-cell', c.className)}
                  >
                    {renderValue(c, row)}
                  </Td>
                ))}
                {actions ? (
                  <Td className={cn('text-end', compact && 'py-2')} onClick={(e) => e.stopPropagation()}>
                    {actions(row)}
                  </Td>
                ) : null}
              </Tr>
            ))}
          </TBody>
        </Table>
      </div>
    </>
  );
}
