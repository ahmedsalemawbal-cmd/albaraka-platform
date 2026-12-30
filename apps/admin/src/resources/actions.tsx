import type { TableName, Values } from '@albaraka/shared';
import { Button, ConfirmDialog, Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger, toast } from '@albaraka/ui';
import { useMutation } from '@tanstack/react-query';
import { Eye, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '@/auth/AuthContext';
import { data } from '@/lib/data';
import type { ActionContext, ResourceConfig, Row, RowAction } from './types';

export function useActionContext(): ActionContext {
  const { can, hasRole, session } = useAuth();
  const navigate = useNavigate();
  return useMemo(
    () => ({
      userId: session?.userId ?? null,
      can,
      hasRole,
      navigate: (to: string) => void navigate(to),
      update: async (table: TableName, id: string, values: Values) => {
        await data().update(table, id, values);
      },
      insert: async (table: TableName, values: Values) => data().insert<Row>(table, values),
      openCreate: (resourceKey: string, defaults: Values) => {
        const params = new URLSearchParams({ new: '1' });
        for (const [k, v] of Object.entries(defaults)) if (v != null) params.set(`d_${k}`, String(v));
        void navigate(`/${resourceKey}?${params.toString()}`);
      },
    }),
    [can, hasRole, navigate, session],
  );
}

/** حذف سجل مع ملفات مرفقاته من التخزين */
export async function deleteRecord(table: TableName, id: string): Promise<void> {
  const attachments = await data()
    .list<Row>({
      resource: 'attachments',
      filters: [
        { column: 'entity_type', op: 'eq', value: table },
        { column: 'entity_id', op: 'eq', value: id },
      ],
      pageSize: 0,
    })
    .catch(() => ({ rows: [] as Row[], total: 0 }));
  await data().remove(table, id);
  const paths = attachments.rows.map((a) => String(a.storage_path));
  if (paths.length) await data().storage.remove('attachments', paths).catch(() => undefined);
}

export function RowActionsMenu({
  config,
  row,
  onView,
  onEdit,
  onDeleted,
}: {
  config: ResourceConfig;
  row: Row;
  onView?: () => void;
  onEdit?: () => void;
  onDeleted?: () => void;
}) {
  const ctx = useActionContext();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, setPending] = useState<RowAction | null>(null);

  const canEdit = config.canEdit !== false && (config.openToStaff || ctx.can(config.module, 'update'));
  const canDelete = config.canDelete !== false && (ctx.can(config.module, 'delete') || (config.openToStaff && row.created_by === ctx.userId));
  const custom = (config.rowActions ?? []).filter((a) => !a.visible || a.visible(row, ctx));

  const run = useMutation({
    mutationFn: async (action: RowAction) => action.run?.(row, ctx),
    onSuccess: (_r, action) => {
      toast.success(`تم: ${action.label}`);
      setPending(null);
    },
  });

  const remove = useMutation({
    mutationFn: () => deleteRecord(config.table, String(row.id)),
    onSuccess: () => {
      toast.success('تم الحذف');
      setConfirmDelete(false);
      onDeleted?.();
    },
  });

  const trigger = (action: RowAction) => {
    if (action.confirm) setPending(action);
    else run.mutate(action);
  };

  return (
    <>
      <Menu>
        <MenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label="إجراءات">
            <MoreHorizontal className="size-4" />
          </Button>
        </MenuTrigger>
        <MenuContent>
          {onView ? (
            <MenuItem onSelect={onView}>
              <Eye className="size-4" /> عرض التفاصيل
            </MenuItem>
          ) : null}
          {canEdit && onEdit ? (
            <MenuItem onSelect={onEdit}>
              <Pencil className="size-4" /> تعديل
            </MenuItem>
          ) : null}
          {custom.length ? <MenuSeparator /> : null}
          {custom.map((a) => {
            const Icon = a.icon;
            return (
              <MenuItem key={a.key} onSelect={() => trigger(a)} tone={a.tone === 'danger' ? 'danger' : 'default'}>
                {Icon ? <Icon className="size-4" /> : null} {a.label}
              </MenuItem>
            );
          })}
          {canDelete ? (
            <>
              <MenuSeparator />
              <MenuItem tone="danger" onSelect={() => setConfirmDelete(true)}>
                <Trash2 className="size-4" /> حذف
              </MenuItem>
            </>
          ) : null}
        </MenuContent>
      </Menu>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`حذف ${config.singular}؟`}
        description={`سيُحذف «${String(row[config.titleField] ?? '')}» ومرفقاته نهائيًا، ويبقى أثر العملية في سجل العمليات.`}
        confirmLabel="حذف نهائي"
        loading={remove.isPending}
        onConfirm={() => remove.mutate()}
      />
      <ConfirmDialog
        open={Boolean(pending)}
        onOpenChange={(o) => !o && setPending(null)}
        title={pending?.label ?? ''}
        description={pending?.confirm}
        tone={pending?.tone === 'danger' ? 'danger' : 'primary'}
        confirmLabel={pending?.label ?? 'تأكيد'}
        loading={run.isPending}
        onConfirm={() => pending && run.mutate(pending)}
      />
    </>
  );
}

/** أزرار الإجراءات المخصصة في رأس صفحة التفاصيل */
export function InlineActions({ config, row }: { config: ResourceConfig; row: Row }) {
  const ctx = useActionContext();
  const [pending, setPending] = useState<RowAction | null>(null);
  const actions = (config.rowActions ?? []).filter((a) => !a.visible || a.visible(row, ctx));
  const run = useMutation({
    mutationFn: async (action: RowAction) => action.run?.(row, ctx),
    onSuccess: (_r, action) => {
      toast.success(`تم: ${action.label}`);
      setPending(null);
    },
  });
  if (!actions.length) return null;
  return (
    <>
      {actions.map((a) => {
        const Icon = a.icon;
        return (
          <Button
            key={a.key}
            variant={a.tone === 'danger' ? 'outline' : a.tone === 'primary' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => (a.confirm ? setPending(a) : run.mutate(a))}
            loading={run.isPending && run.variables?.key === a.key}
          >
            {Icon ? <Icon className="size-4" /> : null}
            {a.label}
          </Button>
        );
      })}
      <ConfirmDialog
        open={Boolean(pending)}
        onOpenChange={(o) => !o && setPending(null)}
        title={pending?.label ?? ''}
        description={pending?.confirm}
        tone={pending?.tone === 'danger' ? 'danger' : 'primary'}
        confirmLabel={pending?.label ?? 'تأكيد'}
        loading={run.isPending}
        onConfirm={() => pending && run.mutate(pending)}
      />
    </>
  );
}
