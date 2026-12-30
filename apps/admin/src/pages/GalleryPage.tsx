import { compressImage, IMAGE_TYPES, MAX_PUBLIC_FILE, publicMediaPath } from '@albaraka/shared';
import { Button, Card, CardBody, cn, ConfirmDialog, EmptyState, Skeleton, toast } from '@albaraka/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff, ImagePlus, Images, Star, Trash2, UploadCloud } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '@/auth/AuthContext';
import { PageHeader } from '@/components/PageHeader';
import { RelationSelect } from '@/components/RelationSelect';
import { SmartImage } from '@/components/SmartImage';
import { data } from '@/lib/data';
import { useDocumentTitle } from '@/lib/hooks';
import { rel } from '@/resources/helpers';
import type { Row } from '@/resources/types';

async function imageSize(file: File): Promise<{ width: number; height: number } | null> {
  try {
    const bmp = await createImageBitmap(file);
    return { width: bmp.width, height: bmp.height };
  } catch {
    return null;
  }
}

/** معرض الوسائط: رفع عدة صور دفعة واحدة إلى ألبوم، وإدارتها بصريًا */
export function GalleryPage() {
  useDocumentTitle('معرض الوسائط');
  const { can } = useAuth();
  const qc = useQueryClient();
  const [album, setAlbum] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [toDelete, setToDelete] = useState<Row | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const canAdd = can('media', 'create');
  const canEdit = can('media', 'update');

  const items = useQuery({
    queryKey: ['gallery', album],
    queryFn: () =>
      data().list<Row>({
        resource: 'v_media_items',
        filters: album ? [{ column: 'album_id', op: 'eq', value: album }] : [],
        sort: [{ column: 'created_at', ascending: false }],
        pageSize: 120,
      }),
  });

  const upload = useMutation({
    mutationFn: async (files: File[]) => {
      const images = files.filter((f) => IMAGE_TYPES.includes(f.type));
      if (!images.length) throw new Error('اختر صورًا بصيغة JPG أو PNG أو WEBP');
      setProgress({ done: 0, total: images.length });
      let i = 0;
      for (const original of images) {
        const file = await compressImage(original);
        if (file.size > MAX_PUBLIC_FILE) throw new Error(`الصورة ${original.name} أكبر من 10 ميجابايت`);
        const path = publicMediaPath('media', file.name);
        const size = await imageSize(file);
        await data().storage.upload('public-media', path, file, { contentType: file.type });
        await data().insert('media_items', {
          album_id: album,
          media_type: 'image',
          storage_path: path,
          title: original.name.replace(/\.[^.]+$/, '').slice(0, 200),
          width: size?.width ?? null,
          height: size?.height ?? null,
          size_bytes: file.size,
          is_public: true,
          sort_order: 0,
        });
        i += 1;
        setProgress({ done: i, total: images.length });
      }
      return images.length;
    },
    onSuccess: (n) => {
      toast.success(`تم رفع ${n} صورة`);
      void qc.invalidateQueries({ queryKey: ['gallery'] });
    },
    onSettled: () => setProgress(null),
  });

  const togglePublic = useMutation({
    mutationFn: (row: Row) => data().update('media_items', String(row.id), { is_public: !row.is_public }),
  });

  const setCover = useMutation({
    mutationFn: (row: Row) => data().update('media_albums', String(row.album_id), { cover_path: row.storage_path }),
    onSuccess: () => toast.success('تم تعيين صورة الغلاف للألبوم'),
  });

  const remove = useMutation({
    mutationFn: async (row: Row) => {
      await data().remove('media_items', String(row.id));
      if (row.storage_path) await data().storage.remove('public-media', [String(row.storage_path)]).catch(() => undefined);
    },
    onSuccess: () => {
      toast.success('تم حذف الصورة');
      setToDelete(null);
    },
  });

  const onFiles = (list: FileList | null) => {
    if (list?.length) upload.mutate(Array.from(list));
    if (input.current) input.current.value = '';
  };

  const rows = items.data?.rows ?? [];

  return (
    <div>
      <PageHeader
        title="معرض الوسائط"
        description="ارفع صور الفعاليات والمبادرات دفعة واحدة. الصور تُضغط تلقائيًا وتظهر في معرض الموقع إذا كانت عامة."
        icon={Images}
        actions={
          <Link to="/albums" className="text-sm font-medium text-brand-700 hover:underline">
            إدارة الألبومات
          </Link>
        }
      />

      <Card className="mb-6">
        <CardBody className="flex flex-wrap items-center gap-3">
          <div className="w-full sm:w-80">
            <RelationSelect spec={rel.album} value={album} onChange={setAlbum} placeholder="كل الصور (اختر ألبومًا للرفع إليه)" />
          </div>
          <p className="text-sm text-stone-500">{items.data ? `${items.data.total} صورة` : ''}</p>
        </CardBody>
      </Card>

      {canAdd ? (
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
            'mb-6 flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors',
            dragging ? 'border-brand-500 bg-brand-50' : 'border-sand-300 bg-white',
          )}
        >
          <UploadCloud className="size-9 text-brand-600" aria-hidden />
          <div>
            <p className="font-semibold text-stone-800">اسحب الصور وأفلتها هنا</p>
            <p className="text-sm text-stone-500">{album ? 'ستُضاف إلى الألبوم المختار' : 'ستُضاف بدون ألبوم، ويمكن نقلها لاحقًا'}</p>
          </div>
          <input ref={input} type="file" multiple accept={IMAGE_TYPES.join(',')} className="sr-only" onChange={(e) => onFiles(e.target.files)} />
          <Button onClick={() => input.current?.click()} loading={upload.isPending}>
            <ImagePlus className="size-4" />
            {progress ? `جاري الرفع ${progress.done} / ${progress.total}` : 'اختر صورًا'}
          </Button>
        </div>
      ) : null}

      {items.isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[4/3] w-full rounded-2xl" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState icon={<Images className="size-7" />} title="لا توجد صور بعد" description="ارفع أول صور الجمعية لتظهر في معرض الموقع." />
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {rows.map((row) => (
            <li key={String(row.id)} className="group overflow-hidden rounded-2xl border border-sand-200 bg-white shadow-soft">
              <div className="relative aspect-[4/3]">
                <SmartImage path={row.storage_path as string} alt={String(row.title ?? '')} className="size-full" />
                {!row.is_public ? (
                  <span className="absolute start-2 top-2 rounded-full bg-stone-900/70 px-2 py-0.5 text-[11px] text-white">داخلية</span>
                ) : null}
                {canEdit ? (
                  <div className="absolute inset-x-0 bottom-0 flex justify-center gap-1 bg-gradient-to-t from-stone-950/70 to-transparent p-2 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                    <Button variant="secondary" size="icon-sm" onClick={() => togglePublic.mutate(row)} aria-label={row.is_public ? 'إخفاء من الموقع' : 'إظهار في الموقع'}>
                      {row.is_public ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </Button>
                    {row.album_id ? (
                      <Button variant="secondary" size="icon-sm" onClick={() => setCover.mutate(row)} aria-label="تعيين كغلاف للألبوم">
                        <Star className="size-4" />
                      </Button>
                    ) : null}
                    {can('media', 'delete') ? (
                      <Button variant="secondary" size="icon-sm" onClick={() => setToDelete(row)} aria-label="حذف">
                        <Trash2 className="size-4 text-red-600" />
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </div>
              <div className="px-3 py-2">
                <p className="truncate text-sm font-medium text-stone-800">{String(row.title ?? 'بدون عنوان')}</p>
                <p className="truncate text-xs text-stone-500">{String(row.album_title ?? 'بدون ألبوم')}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="حذف الصورة؟"
        description="ستُحذف من المعرض ومن الموقع نهائيًا."
        confirmLabel="حذف"
        loading={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete)}
      />
    </div>
  );
}
