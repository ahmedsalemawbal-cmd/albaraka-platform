import { compressImage, IMAGE_TYPES, MAX_PUBLIC_FILE, publicMediaPath, type PublicArea } from '@albaraka/shared';
import { Button, toast } from '@albaraka/ui';
import { FileText, ImagePlus, Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { data } from '@/lib/data';
import { SmartImage } from './SmartImage';

/** رفع صورة أو ملف منشور إلى الحاوية العامة، والقيمة المحفوظة هي مسار الملف */
export function FileUpload({
  value,
  onChange,
  area,
  kind = 'image',
  accept,
  id,
}: {
  value: string | null | undefined;
  onChange: (path: string | null) => void;
  area: PublicArea;
  kind?: 'image' | 'file';
  accept?: string;
  id?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    if (kind === 'image' && !IMAGE_TYPES.includes(file.type)) {
      toast.error('اختر صورة بصيغة JPG أو PNG أو WEBP');
      return;
    }
    setBusy(true);
    try {
      const prepared = kind === 'image' ? await compressImage(file) : file;
      if (prepared.size > MAX_PUBLIC_FILE) {
        toast.error('الحد الأقصى لحجم الملف 10 ميجابايت');
        return;
      }
      const path = publicMediaPath(area, prepared.name);
      await data().storage.upload('public-media', path, prepared, { contentType: prepared.type });
      onChange(path);
      toast.success('تم رفع الملف');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'تعذر رفع الملف');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  return (
    <div className="flex items-center gap-3">
      {kind === 'image' ? (
        <SmartImage path={value} className="size-20 shrink-0 rounded-xl border border-sand-200" />
      ) : value ? (
        <a
          href={data().storage.publicUrl(value)}
          target="_blank"
          rel="noreferrer"
          className="flex min-w-0 items-center gap-2 rounded-xl border border-sand-200 bg-sand-50 px-3 py-2 text-sm text-brand-700 hover:underline"
        >
          <FileText className="size-4 shrink-0" />
          <span className="truncate">{value.split('/').pop()}</span>
        </a>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <input
          ref={input}
          id={id}
          type="file"
          className="sr-only"
          accept={accept ?? (kind === 'image' ? IMAGE_TYPES.join(',') : 'application/pdf')}
          onChange={(e) => void pick(e.target.files?.[0])}
        />
        <Button variant="outline" size="sm" loading={busy} onClick={() => input.current?.click()}>
          {kind === 'image' ? <ImagePlus className="size-4" /> : <Upload className="size-4" />}
          {value ? 'تغيير' : kind === 'image' ? 'رفع صورة' : 'رفع ملف'}
        </Button>
        {value ? (
          <Button variant="ghost" size="sm" onClick={() => onChange(null)}>
            <Trash2 className="size-4" />
            إزالة
          </Button>
        ) : null}
      </div>
    </div>
  );
}
