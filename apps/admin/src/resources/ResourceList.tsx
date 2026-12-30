import type { Filter, SortSpec, Values } from '@albaraka/shared';
import { Button, Card, cn, EmptyState, ErrorState, Menu, MenuContent, MenuItem, MenuTrigger, Pagination, toast } from '@albaraka/ui';
import { useQuery } from '@tanstack/react-query';
import { Download, FileSpreadsheet, FileText, Plus, Printer } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useAuth } from '@/auth/AuthContext';
import { DataTable } from '@/components/DataTable';
import { PageHeader } from '@/components/PageHeader';
import { data } from '@/lib/data';
import { exportCsv, exportExcel, fileStamp } from '@/lib/export';
import { useDebounced, useDocumentTitle } from '@/lib/hooks';
import { RowActionsMenu } from './actions';
import { exportType, exportValue } from './cells';
import { FilterBar, type FilterValues } from './FilterBar';
import { ResourceFormDrawer } from './ResourceFormDrawer';
import type { FilterDef, ResourceConfig, Row } from './types';

const PAGE_SIZE = 25;

export function buildFilters(defs: FilterDef[], values: FilterValues): Filter[] {
  const out: Filter[] = [];
  for (const f of defs) {
    if (f.type === 'date-range') {
      const from = values[`${f.key}__from`];
      const to = values[`${f.key}__to`];
      if (from) out.push({ column: f.key, op: 'gte', value: f.timestamp ? `${from}T00:00:00+03:00` : from });
      if (to) out.push({ column: f.key, op: 'lte', value: f.timestamp ? `${to}T23:59:59+03:00` : to });
      continue;
    }
    const v = values[f.key];
    if (!v) continue;
    out.push({ column: f.key, op: 'eq', value: f.type === 'boolean' ? v === 'true' : v });
  }
  return out;
}

function parseSort(value: string | null, fallback?: SortSpec[]): SortSpec[] {
  if (!value) return fallback ?? [{ column: 'created_at', ascending: false }];
  const [column, dir] = value.split(':');
  return column ? [{ column, ascending: dir !== 'desc' }] : fallback ?? [];
}

export function ResourceList({ config }: { config: ResourceConfig }) {
  useDocumentTitle(config.title);
  const { can, session } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('q') ?? '');
  const debouncedSearch = useDebounced(search, 350);
  const [editRow, setEditRow] = useState<Row | null>(null);
  const [exporting, setExporting] = useState(false);

  const page = Number(params.get('page') ?? 1) || 1;
  const sort = parseSort(params.get('sort'), config.defaultSort);
  const tabKey = params.get('tab') ?? config.tabs?.[0]?.key ?? '';
  const tab = config.tabs?.find((t) => t.key === tabKey);
  const filterValues: FilterValues = useMemo(() => {
    const out: FilterValues = {};
    params.forEach((v, k) => {
      if (k.startsWith('f_')) out[k.slice(2)] = v;
    });
    return out;
  }, [params]);

  const createOpen = params.get('new') === '1';
  const createDefaults = useMemo(() => {
    const d: Values = { ...(config.defaults?.() ?? {}) };
    params.forEach((v, k) => {
      if (k.startsWith('d_')) d[k.slice(2)] = v;
    });
    return d;
  }, [params, config]);

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) {
      if (v == null || v === '') next.delete(k);
      else next.set(k, v);
    }
    setParams(next, { replace: true });
  };

  useEffect(() => {
    if ((params.get('q') ?? '') !== debouncedSearch) update({ q: debouncedSearch || null, page: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  // القيمة $me في فلاتر التبويبات تعني المستخدم الحالي
  const tabFilters = (tab?.filters ?? []).map((f) => (f.value === '$me' ? { ...f, value: session?.userId ?? '' } : f));
  const filters: Filter[] = [...(config.baseFilters ?? []), ...tabFilters, ...buildFilters(config.filters ?? [], filterValues)];
  const listParams = {
    resource: config.view ?? config.table,
    filters,
    ...(debouncedSearch && config.searchColumns?.length ? { search: { columns: config.searchColumns, term: debouncedSearch } } : {}),
    sort,
    page,
    pageSize: PAGE_SIZE,
  };

  const list = useQuery({
    queryKey: ['list', config.key, listParams],
    queryFn: () => data().list<Row>(listParams),
    placeholderData: (prev) => prev,
  });

  const runExport = async (format: 'xlsx' | 'csv') => {
    setExporting(true);
    try {
      const all = await data().list<Row>({ ...listParams, page: 1, pageSize: 0 });
      const cols = config.columns.filter((c) => !c.noExport);
      const columns = cols.map((c) => ({ header: c.label, key: c.key, type: exportType(c), width: c.type === 'text' ? 28 : 18 }));
      const rows = all.rows.map((r) => Object.fromEntries(cols.map((c) => [c.key, exportValue(c, r)])));
      const name = `${config.title}-${fileStamp()}`;
      if (format === 'xlsx') await exportExcel(name, [{ name: config.title, columns, rows, title: `${config.title} · ${fileStamp()}` }]);
      else exportCsv(name, columns, rows);
      toast.success(`تم تصدير ${all.rows.length} سجل`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'تعذر التصدير');
    } finally {
      setExporting(false);
    }
  };

  const canCreate = config.canCreate !== false && (config.openToStaff || can(config.module, 'create'));
  const rows = list.data?.rows ?? [];

  return (
    <div>
      <PageHeader
        title={config.title}
        description={config.description}
        icon={config.icon}
        actions={
          <>
            <Menu>
              <MenuTrigger asChild>
                <Button variant="outline" loading={exporting}>
                  <Download className="size-4" />
                  تصدير
                </Button>
              </MenuTrigger>
              <MenuContent>
                <MenuItem onSelect={() => void runExport('xlsx')}>
                  <FileSpreadsheet className="size-4" /> Excel
                </MenuItem>
                <MenuItem onSelect={() => void runExport('csv')}>
                  <FileText className="size-4" /> CSV
                </MenuItem>
                <MenuItem onSelect={() => window.print()}>
                  <Printer className="size-4" /> طباعة / PDF
                </MenuItem>
              </MenuContent>
            </Menu>
            {canCreate ? (
              <Button onClick={() => update({ new: '1' })}>
                <Plus className="size-4" />
                إضافة {config.singular}
              </Button>
            ) : null}
          </>
        }
      />

      {config.tabs?.length ? (
        <div className="no-print mb-4 flex gap-1 overflow-x-auto rounded-xl bg-sand-100 p-1" role="tablist">
          {config.tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={t.key === tabKey}
              onClick={() => update({ tab: t.key === config.tabs?.[0]?.key ? null : t.key, page: null })}
              className={cn(
                'shrink-0 rounded-lg px-4 py-1.5 text-sm font-medium transition-colors',
                t.key === tabKey ? 'bg-white text-brand-800 shadow-sm' : 'text-stone-600 hover:text-stone-900',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      ) : null}

      <Card className="overflow-hidden">
        <div className="no-print">
          <FilterBar
            search={search}
            onSearch={setSearch}
            searchPlaceholder={config.searchPlaceholder}
            filters={config.filters ?? []}
            values={filterValues}
            onChange={(key, value) => update({ [`f_${key}`]: value || null, page: null })}
          />
        </div>
        {list.isError ? (
          <ErrorState message={list.error instanceof Error ? list.error.message : 'تعذر التحميل'} onRetry={() => void list.refetch()} />
        ) : (
          <DataTable
            columns={config.columns}
            rows={rows}
            loading={list.isLoading}
            sort={sort[0] ?? null}
            onSort={(s) => update({ sort: `${s.column}:${s.ascending ? 'asc' : 'desc'}`, page: null })}
            onRowClick={(row) => void navigate(`/${config.key}/${String(row.id)}`)}
            actions={(row) => (
              <RowActionsMenu
                config={config}
                row={row}
                onView={() => void navigate(`/${config.key}/${String(row.id)}`)}
                onEdit={() => setEditRow(row)}
              />
            )}
            empty={
              <EmptyState
                icon={<config.icon className="size-7" />}
                title={debouncedSearch || filters.length > (config.baseFilters?.length ?? 0) ? 'لا توجد نتائج مطابقة' : `لا توجد ${config.title} بعد`}
                description={canCreate ? `ابدأ بإضافة ${config.singular} جديد.` : undefined}
                action={
                  canCreate ? (
                    <Button size="sm" onClick={() => update({ new: '1' })}>
                      <Plus className="size-4" /> إضافة {config.singular}
                    </Button>
                  ) : undefined
                }
              />
            }
          />
        )}
        {list.data && list.data.total > PAGE_SIZE ? (
          <div className="no-print border-t border-sand-100">
            <Pagination page={page} pageSize={PAGE_SIZE} total={list.data.total} onPageChange={(p) => update({ page: p > 1 ? String(p) : null })} />
          </div>
        ) : list.data ? (
          <p className="border-t border-sand-100 px-4 py-3 text-sm text-stone-500">{list.data.total} سجل</p>
        ) : null}
      </Card>

      <ResourceFormDrawer
        open={createOpen || Boolean(editRow)}
        onOpenChange={(open) => {
          if (!open) {
            setEditRow(null);
            const next = new URLSearchParams(params);
            [...next.keys()].filter((k) => k === 'new' || k.startsWith('d_')).forEach((k) => next.delete(k));
            setParams(next, { replace: true });
          }
        }}
        table={config.table}
        singular={config.singular}
        fields={config.fields}
        row={editRow}
        defaults={createDefaults}
        {...(config.beforeSave ? { beforeSave: config.beforeSave } : {})}
        size={config.formSize ?? 'lg'}
        onSaved={(saved) => {
          if (!editRow && saved?.id) void navigate(`/${config.key}/${String(saved.id)}`);
        }}
      />
    </div>
  );
}
