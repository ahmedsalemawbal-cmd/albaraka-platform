import { formatDateTime } from '@albaraka/shared';
import { Button, Card, CardBody, ConfirmDialog, EmptyState, ErrorState, KeyValue, Skeleton, Tabs, toast, type TabItem } from '@albaraka/ui';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowRight, Pencil, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useAuth } from '@/auth/AuthContext';
import { AttachmentsPanel } from '@/components/AttachmentsPanel';
import { AuditTrail } from '@/components/AuditTrail';
import { Markdown } from '@/components/Markdown';
import { PageHeader } from '@/components/PageHeader';
import { SmartImage } from '@/components/SmartImage';
import { StatusBadge } from '@/components/StatusBadge';
import { data } from '@/lib/data';
import { useDocumentTitle } from '@/lib/hooks';
import { deleteRecord, InlineActions } from './actions';
import { detailFromColumn, renderValue } from './cells';
import { RelatedList } from './RelatedList';
import { ResourceFormDrawer } from './ResourceFormDrawer';
import type { DetailItem, DetailSection, ResourceConfig, Row } from './types';

function autoSections(config: ResourceConfig): DetailSection[] {
  const seen = new Set<string>();
  const items: DetailItem[] = [];
  for (const c of config.columns) {
    seen.add(c.key);
    items.push(detailFromColumn(c));
  }
  for (const f of config.fields) {
    if (seen.has(f.name) || f.type === 'relation') continue;
    const type: DetailItem['type'] =
      f.type === 'select' || f.type === 'radio'
        ? 'badge'
        : f.type === 'markdown'
          ? 'markdown'
          : f.type === 'textarea'
            ? 'longtext'
            : f.type === 'money'
              ? 'money'
              : f.type === 'number'
                ? 'number'
                : f.type === 'date'
                  ? 'date'
                  : f.type === 'datetime'
                    ? 'datetime'
                    : f.type === 'boolean'
                      ? 'boolean'
                      : f.type === 'tags'
                        ? 'tags'
                        : f.type === 'image'
                          ? 'image'
                          : f.type === 'mobile' || f.type === 'phone'
                            ? 'phone'
                            : f.type === 'url'
                              ? 'url'
                              : 'text';
    items.push({ key: f.name, label: f.label, type, ...(f.options ? { options: f.options } : {}) });
  }
  return [{ title: 'البيانات', items }];
}

function DetailValue({ item, row }: { item: DetailItem; row: Row }) {
  const value = row[item.key];
  if (item.render) return <>{item.render(row)}</>;
  if (item.type === 'markdown') return value ? <Markdown source={String(value)} /> : <span className="text-stone-400">—</span>;
  if (item.type === 'longtext') {
    return value ? <p className="whitespace-pre-line leading-7">{String(value)}</p> : <span className="text-stone-400">—</span>;
  }
  if (item.type === 'image') return <SmartImage path={value as string | null} className="h-40 w-full max-w-sm rounded-xl" />;
  if (item.type === 'url') {
    return value ? (
      <a href={String(value)} target="_blank" rel="noreferrer" className="ltr-nums text-brand-700 hover:underline">
        {String(value)}
      </a>
    ) : (
      <span className="text-stone-400">—</span>
    );
  }
  if (item.type === 'email') {
    return value ? (
      <a href={`mailto:${String(value)}`} className="text-brand-700 hover:underline">
        {String(value)}
      </a>
    ) : (
      <span className="text-stone-400">—</span>
    );
  }
  return <>{renderValue({ key: item.key, ...(item.type ? { type: item.type } : {}), ...(item.options ? { options: item.options } : {}) } as never, row)}</>;
}

export function ResourceDetail({ config }: { config: ResourceConfig }) {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { can, session } = useAuth();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const query = useQuery({
    queryKey: ['one', config.key, id],
    queryFn: () => data().getOne<Row>(config.view ?? config.table, id),
  });
  const row = query.data;
  useDocumentTitle(row ? String(row[config.titleField] ?? config.singular) : config.singular);

  const remove = useMutation({
    mutationFn: () => deleteRecord(config.table, id),
    onSuccess: () => {
      toast.success('تم الحذف');
      void navigate(`/${config.key}`);
    },
  });

  const labels = useMemo(() => {
    const map: Record<string, string> = {};
    for (const f of config.fields) map[f.name] = f.label;
    for (const c of config.columns) map[c.key] ??= c.label;
    return map;
  }, [config]);

  if (query.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  if (query.isError) return <ErrorState message={query.error instanceof Error ? query.error.message : 'تعذر التحميل'} onRetry={() => void query.refetch()} />;
  if (!row) {
    return (
      <EmptyState
        title="السجل غير موجود"
        description="ربما حُذف أو لا تملك صلاحية عرضه."
        action={
          <Link to={`/${config.key}`} className="text-sm font-medium text-brand-700 hover:underline">
            العودة إلى {config.title}
          </Link>
        }
      />
    );
  }

  const sections = config.detail?.sections ?? autoSections(config);
  const badges = config.columns.filter((c) => c.type === 'badge' && c.options).slice(0, 2);
  const canEdit = config.canEdit !== false && (config.openToStaff || can(config.module, 'update'));
  const canDelete =
    config.canDelete !== false && (can(config.module, 'delete') || Boolean(config.openToStaff && row.created_by === session?.userId));
  const showAttachments = config.detail?.attachments !== false;

  const tabs: TabItem[] = [
    {
      value: 'details',
      label: 'البيانات',
      content: (
        <div className="space-y-5">
          {sections.map((s) => (
            <Card key={s.title}>
              <CardBody>
                <h3 className="mb-4 text-sm font-bold text-brand-800">{s.title}</h3>
                <dl className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                  {s.items.map((item) => (
                    <KeyValue
                      key={item.key}
                      label={item.label}
                      className={
                        item.span === 3 || item.type === 'markdown' || item.type === 'longtext'
                          ? 'sm:col-span-2 lg:col-span-3'
                          : item.span === 2
                            ? 'sm:col-span-2'
                            : undefined
                      }
                    >
                      <DetailValue item={item} row={row} />
                    </KeyValue>
                  ))}
                </dl>
              </CardBody>
            </Card>
          ))}
          <p className="text-xs text-stone-400">
            أُنشئ {formatDateTime(row.created_at as string)}
            {row.updated_at && row.updated_at !== row.created_at ? ` · آخر تعديل ${formatDateTime(row.updated_at as string)}` : ''}
          </p>
        </div>
      ),
    },
    ...(config.detail?.related ?? [])
      .filter((r) => can(r.module ?? config.module, 'read'))
      .map((r) => ({
        value: r.key,
        label: r.title,
        content: <RelatedList def={r} parent={row} parentModule={config.module} />,
      })),
  ];

  if (showAttachments) {
    tabs.push({
      value: 'attachments',
      label: config.detail?.attachmentsLabel ?? 'المرفقات',
      content: (
        <AttachmentsPanel
          entityType={config.table}
          entityId={id}
          canUpload={Boolean(config.openToStaff) || can(config.module, 'create') || can(config.module, 'update')}
          canDelete={can(config.module, 'delete')}
          {...(config.detail?.attachmentsLabel ? { title: config.detail.attachmentsLabel } : {})}
          {...(config.detail?.attachmentsHint ? { description: config.detail.attachmentsHint } : {})}
        />
      ),
    });
  }
  if (config.detail?.history !== false && can('audit', 'read')) {
    tabs.push({ value: 'history', label: 'سجل التعديلات', content: <AuditTrail table={config.table} recordId={id} labels={labels} /> });
  }

  return (
    <div>
      <PageHeader
        crumbs={[{ label: config.title, to: `/${config.key}` }, { label: String(row[config.titleField] ?? '') }]}
        title={String(row[config.titleField] ?? config.singular)}
        description={config.subtitleField ? (row[config.subtitleField] as string | undefined) : undefined}
        icon={config.icon}
        meta={badges.map((b) => (
          <StatusBadge key={b.key} map={b.options!} value={row[b.key]} />
        ))}
        actions={
          <>
            <Button variant="ghost" size="sm" onClick={() => void navigate(`/${config.key}`)}>
              <ArrowRight className="size-4" /> رجوع
            </Button>
            <InlineActions config={config} row={row} />
            {canEdit ? (
              <Button size="sm" onClick={() => setEditing(true)}>
                <Pencil className="size-4" /> تعديل
              </Button>
            ) : null}
            {canDelete ? (
              <Button size="sm" variant="outline" onClick={() => setConfirmDelete(true)} aria-label="حذف">
                <Trash2 className="size-4 text-red-600" />
              </Button>
            ) : null}
          </>
        }
      />

      <Tabs items={tabs} />

      <ResourceFormDrawer
        open={editing}
        onOpenChange={setEditing}
        table={config.table}
        singular={config.singular}
        fields={config.fields}
        row={row}
        {...(config.beforeSave ? { beforeSave: config.beforeSave } : {})}
        size={config.formSize ?? 'lg'}
      />
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`حذف ${config.singular}؟`}
        description="سيُحذف السجل ومرفقاته نهائيًا، ويبقى أثر العملية في سجل العمليات."
        confirmLabel="حذف نهائي"
        loading={remove.isPending}
        onConfirm={() => remove.mutate()}
      />
    </div>
  );
}
