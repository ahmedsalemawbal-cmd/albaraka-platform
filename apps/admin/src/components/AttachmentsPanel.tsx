import { attachmentPath, compressImage, formatDateTime, formatFileSize, MAX_ATTACHMENT } from '@albaraka/shared';
import { Button, ConfirmDialog, cn, EmptyState, Spinner, toast } from '@albaraka/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, FileImage, FileSpreadsheet, FileText, Paperclip, Trash2, UploadCloud } from 'lucide-react';
import { useRef, useState } from 'react';
import { data } from '@/lib/data';
import type { Row } from '@/resources/types';
import { openInNewTab } from '@/lib/hooks';

function iconFor(mime: string | null | undefined) {
  if (mime?.startsWith('image/')) return FileImage;
  if (mime?.includes('sheet') || mime?.includes('excel') || mime?.includes('csv')) return FileSpreadsheet;
  return FileText;
}

/** مرفقات السجل: رفع بالسحب والإفلات، فتح برابط موقّع مؤقت، وحذف */
export function AttachmentsPanel({
  entityType,
  entityId,
  canUpload,
  canDelete,
  title = 'المرفقات',
  description = 'المستندات والفواتير والصور المرتبطة بهذا السجل. تُحفظ في تخزين خاص ولا تُفتح إلا لمن يملك الصلاحية.',
}: {
  entityType: string;
  entityId: string;
  canUpload: boolean;
  canDelete: boolean;
  title?: string;
  description?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [toDelete, setToDelete] = useState<Row | null>(null);
  const qc = useQueryClient();
  const key = ['attachments', entityType, entityId];

  const list = useQuery({
    queryKey: key,
    queryFn: () =>
      data().list<Row>({
        resource: 'attachments',
        filters: [
          { column: 'entity_type', op: 'eq', value: entityType },
          { column: 'entity_id', op: 'eq', value: entityId },
        ],
        sort: [{ column: 'created_at', ascending: false }],
        pageSize: 200,
      }),
  });

  const upload = useMutation({
    mutationFn: async (files: File[]) => {
      for (const original of files) {
        const file = original.type.startsWith('image/') ? await compressImage(original) : original;
        if (file.size > MAX_ATTACHMENT) throw new Error(`الملف ${original.name} أكبر من 25 ميجابايت`);
        const path = attachmentPath(entityType, entityId, original.name);
        await data().storage.upload('attachments', path, file, { contentType: file.type || 'application/octet-stream' });
        try {
          await data().insert('attachments', {
            entity_type: entityType,
            entity_id: entityId,
            storage_path: path,
            file_name: original.name.slice(0, 255),
            mime_type: file.type || null,
            size_bytes: file.size,
            bucket: 'attachments',
          });
        } catch (error) {
          await data().storage.remove('attachments', [path]).catch(() => undefined);
          throw error;
        }
      }
    },
    onSuccess: (_r, files) => {
      toast.success(files.length > 1 ? `تم رفع ${files.length} ملفات` : 'تم رفع الملف');
      void qc.invalidateQueries({ queryKey: key });
    },
  });

  const remove = useMutation({
    mutationFn: async (row: Row) => {
      await data().storage.remove('attachments', [String(row.storage_path)]);
      await data().remove('attachments', String(row.id));
    },
    onSuccess: () => {
      toast.success('تم حذف المرفق');
      setToDelete(null);
      void qc.invalidateQueries({ queryKey: key });
    },
  });

  const open = async (row: Row) => {
    try {
      const url = await data().storage.signedUrl('attachments', String(row.storage_path), 300);
      openInNewTab(url);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'تعذر فتح الملف');
    }
  };

  const onFiles = (files: FileList | null) => {
    if (files?.length) upload.mutate(Array.from(files));
    if (input.current) input.current.value = '';
  };

  const rows = list.data?.rows ?? [];

  return (
    <section aria-label={title}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-stone-900">{title}</h3>
          <p className="text-sm text-stone-500">{description}</p>
        </div>
      </div>

      {canUpload ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            onFiles(e.dataTransfer.files);
          }}
          className={cn(
            'mb-4 flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-6 text-center transition-colors',
            dragging ? 'border-brand-500 bg-brand-50' : 'border-sand-300 bg-sand-50/60',
          )}
        >
          <UploadCloud className="size-7 text-brand-600" aria-hidden />
          <p className="text-sm text-stone-600">اسحب الملفات هنا أو</p>
          <input ref={input} type="file" multiple className="sr-only" onChange={(e) => onFiles(e.target.files)} />
          <Button variant="secondary" size="sm" loading={upload.isPending} onClick={() => input.current?.click()}>
            <Paperclip className="size-4" />
            اختر ملفات
          </Button>
          <p className="text-xs text-stone-400">حتى 25 ميجابايت للملف، والصور تُضغط تلقائيًا</p>
        </div>
      ) : null}

      {list.isLoading ? (
        <div className="flex justify-center py-8">
          <Spinner />
        </div>
      ) : rows.length === 0 ? (
        <EmptyState title="لا توجد مرفقات" description={canUpload ? 'أضف الفواتير أو المستندات أو الصور المتعلقة بهذا السجل.' : undefined} />
      ) : (
        <ul className="divide-y divide-sand-100 rounded-2xl border border-sand-200 bg-white">
          {rows.map((row) => {
            const Icon = iconFor(row.mime_type as string | null);
            return (
              <li key={String(row.id)} className="flex items-center gap-3 px-4 py-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sand-100 text-brand-700">
                  <Icon className="size-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-stone-800">{String(row.file_name)}</p>
                  <p className="text-xs text-stone-500">
                    {formatFileSize(row.size_bytes as number)} · {formatDateTime(row.created_at as string)}
                  </p>
                </div>
                <Button variant="ghost" size="icon-sm" onClick={() => void open(row)} aria-label={`فتح ${String(row.file_name)}`}>
                  <Download className="size-4" />
                </Button>
                {canDelete ? (
                  <Button variant="ghost" size="icon-sm" onClick={() => setToDelete(row)} aria-label="حذف المرفق">
                    <Trash2 className="size-4 text-red-600" />
                  </Button>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="حذف المرفق؟"
        description={toDelete ? `سيُحذف الملف «${String(toDelete.file_name)}» نهائيًا.` : undefined}
        confirmLabel="حذف"
        loading={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete)}
      />
    </section>
  );
}
