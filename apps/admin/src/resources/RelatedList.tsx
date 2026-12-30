import type { AppModule } from '@albaraka/shared';
import { Button, ConfirmDialog, EmptyState, Menu, MenuContent, MenuItem, MenuTrigger, toast } from '@albaraka/ui';
import { useMutation, useQuery } from '@tanstack/react-query';
import { MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '@/auth/AuthContext';
import { DataTable } from '@/components/DataTable';
import { data } from '@/lib/data';
import { deleteRecord } from './actions';
import { ResourceFormDrawer } from './ResourceFormDrawer';
import type { RelatedDef, Row } from './types';

export function RelatedList({ def, parent, parentModule }: { def: RelatedDef; parent: Row; parentModule: AppModule }) {
  const { can } = useAuth();
  const navigate = useNavigate();
  const module = def.module ?? parentModule;
  const [formRow, setFormRow] = useState<Row | null | undefined>(undefined);
  const [toDelete, setToDelete] = useState<Row | null>(null);

  const list = useQuery({
    queryKey: ['related', def.key, parent.id],
    queryFn: () =>
      data().list<Row>({
        resource: def.resource,
        filters: [{ column: def.foreignKey, op: 'eq', value: parent.id }],
        sort: def.defaultSort ?? [{ column: 'created_at', ascending: false }],
        pageSize: 200,
      }),
  });

  const remove = useMutation({
    mutationFn: (row: Row) => deleteRecord(def.table, String(row.id)),
    onSuccess: () => {
      toast.success('تم الحذف');
      setToDelete(null);
    },
  });

  const canCreate = Boolean(def.fields?.length) && can(module, 'create');
  const canUpdate = Boolean(def.fields?.length) && can(module, 'update');
  const canDelete = can(module, 'delete');
  const singular = def.singular ?? 'سجل';

  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="font-bold text-stone-900">
          {def.title}
          {list.data ? <span className="ms-2 text-sm font-normal text-stone-500">({list.data.total})</span> : null}
        </h3>
        {canCreate ? (
          <Button size="sm" variant="secondary" onClick={() => setFormRow(null)}>
            <Plus className="size-4" /> إضافة {singular}
          </Button>
        ) : null}
      </div>
      <div className="overflow-hidden rounded-2xl border border-sand-200 bg-white">
        <DataTable
          compact
          columns={def.columns}
          rows={list.data?.rows ?? []}
          loading={list.isLoading}
          onRowClick={
            def.linkTo ? (row) => void navigate(def.linkTo!(row)) : canUpdate ? (row) => setFormRow(row) : undefined
          }
          actions={
            canUpdate || canDelete
              ? (row) => (
                  <Menu>
                    <MenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label="إجراءات">
                        <MoreHorizontal className="size-4" />
                      </Button>
                    </MenuTrigger>
                    <MenuContent>
                      {canUpdate ? (
                        <MenuItem onSelect={() => setFormRow(row)}>
                          <Pencil className="size-4" /> تعديل
                        </MenuItem>
                      ) : null}
                      {canDelete ? (
                        <MenuItem tone="danger" onSelect={() => setToDelete(row)}>
                          <Trash2 className="size-4" /> حذف
                        </MenuItem>
                      ) : null}
                    </MenuContent>
                  </Menu>
                )
              : undefined
          }
          empty={<EmptyState title={`لا توجد ${def.title}`} className="py-10" />}
        />
      </div>

      {def.fields ? (
        <ResourceFormDrawer
          open={formRow !== undefined}
          onOpenChange={(o) => !o && setFormRow(undefined)}
          table={def.table}
          singular={singular}
          fields={def.fields}
          row={formRow ?? null}
          defaults={def.defaults?.(parent) ?? {}}
          extra={{ [def.foreignKey]: parent.id }}
          size="md"
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(toDelete)}
        onOpenChange={(o) => !o && setToDelete(null)}
        title={`حذف ${singular}؟`}
        confirmLabel="حذف"
        loading={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete)}
      />
    </section>
  );
}
