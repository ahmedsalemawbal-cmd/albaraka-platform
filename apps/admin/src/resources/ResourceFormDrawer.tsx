import type { TableName, Values } from '@albaraka/shared';
import { Button, Drawer, toast } from '@albaraka/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { FormFields } from '@/components/FormFields';
import { data } from '@/lib/data';
import { buildSchema, initialValues, toPayload } from './form';
import type { FieldDef, Row } from './types';

export interface ResourceFormDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  table: TableName;
  singular: string;
  fields: FieldDef[];
  row: Row | null;
  defaults?: Values;
  /** قيم ثابتة تُضاف للحفظ (مثل المفتاح الأجنبي في القوائم المرتبطة) */
  extra?: Values;
  beforeSave?: (values: Values, mode: 'create' | 'edit') => Values;
  size?: 'md' | 'lg' | 'xl';
  onSaved?: (row: Row) => void;
}

export function ResourceFormDrawer({
  open,
  onOpenChange,
  table,
  singular,
  fields,
  row,
  defaults,
  extra,
  beforeSave,
  size = 'lg',
  onSaved,
}: ResourceFormDrawerProps) {
  const mode = row ? 'edit' : 'create';
  const schema = useMemo(() => buildSchema(fields), [fields]);
  const form = useForm<Values>({
    resolver: zodResolver(schema) as never,
    defaultValues: initialValues(fields, row, defaults),
  });

  useEffect(() => {
    if (open) form.reset(initialValues(fields, row, defaults));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, row]);

  const save = useMutation({
    mutationFn: async (values: Values) => {
      let payload = { ...toPayload(fields, values), ...(extra ?? {}) };
      if (beforeSave) payload = beforeSave(payload, mode);
      return row
        ? data().update<Row>(table, String(row.id), payload)
        : data().insert<Row>(table, payload);
    },
    onSuccess: (saved) => {
      toast.success(mode === 'edit' ? 'تم حفظ التعديلات' : `تمت إضافة ${singular}`);
      onOpenChange(false);
      onSaved?.(saved);
    },
  });

  const submit = form.handleSubmit(
    (values) => save.mutate(values),
    () => toast.error('راجع الحقول المظللة باللون الأحمر'),
  );

  return (
    <Drawer
      open={open}
      onOpenChange={(o) => !save.isPending && onOpenChange(o)}
      title={mode === 'edit' ? `تعديل ${singular}` : `إضافة ${singular}`}
      size={size}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={save.isPending}>
            إلغاء
          </Button>
          <Button onClick={() => void submit()} loading={save.isPending}>
            {mode === 'edit' ? 'حفظ التعديلات' : 'حفظ'}
          </Button>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
        noValidate
      >
        <FormFields fields={fields} control={form.control} errors={form.formState.errors} mode={mode} />
        <button type="submit" className="hidden" aria-hidden tabIndex={-1} />
      </form>
    </Drawer>
  );
}
