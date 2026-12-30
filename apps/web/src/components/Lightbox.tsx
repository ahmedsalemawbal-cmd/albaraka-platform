import * as Dialog from '@radix-ui/react-dialog';
import { ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react';
import { useEffect, useRef } from 'react';

export interface LightboxItem {
  src: string | null;
  alt: string;
  caption?: string | null;
  videoUrl?: string | null;
}

export function youtubeId(url: string | null | undefined): string | null {
  if (!url) return null;
  const match = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/.exec(url);
  return match?.[1] ?? null;
}

/**
 * عارض صور بملء الشاشة: أسهم لوحة المفاتيح والسحب على الجوال.
 * في الواجهة العربية «التالي» يكون لليسار، لذا السهم الأيسر يعرض الصورة التالية.
 */
export function Lightbox({
  items,
  index,
  onIndexChange,
  onClose,
}: {
  items: LightboxItem[];
  index: number | null;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}) {
  const touchX = useRef<number | null>(null);
  const open = index !== null && items.length > 0;
  const current = open ? items[index] : undefined;
  const count = items.length;

  const go = (delta: number) => {
    if (index === null) return;
    onIndexChange((index + delta + count) % count);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') go(1);
      if (event.key === 'ArrowRight') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const video = youtubeId(current?.videoUrl);

  return (
    <Dialog.Root open={open} onOpenChange={(value) => (!value ? onClose() : undefined)}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/92 data-[state=open]:animate-fade-in" />
        <Dialog.Content
          dir="rtl"
          className="fixed inset-0 z-50 flex flex-col outline-none"
          onTouchStart={(e) => {
            touchX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            const start = touchX.current;
            const end = e.changedTouches[0]?.clientX;
            touchX.current = null;
            if (start === null || end === undefined) return;
            const delta = end - start;
            if (Math.abs(delta) > 50) go(delta > 0 ? 1 : -1);
          }}
        >
          <div className="flex items-center justify-between px-4 py-3 text-white">
            <Dialog.Title className="truncate font-sans text-[15px] font-medium text-white">{current?.alt ?? 'عرض الصور'}</Dialog.Title>
            <Dialog.Description className="sr-only">استخدم الأسهم للتنقل بين الصور</Dialog.Description>
            <div className="flex items-center gap-3">
              {count > 1 ? (
                <span className="ltr-nums text-[14px] text-white/70">
                  {(index ?? 0) + 1} / {count}
                </span>
              ) : null}
              <Dialog.Close className="inline-flex size-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20" aria-label="إغلاق العارض">
                <X className="size-5" aria-hidden />
              </Dialog.Close>
            </div>
          </div>

          <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-4 sm:px-20">
            {current ? (
              video ? (
                <iframe
                  key={video}
                  title={current.alt}
                  src={`https://www.youtube-nocookie.com/embed/${video}?rel=0`}
                  className="aspect-video w-full max-w-5xl rounded-xl bg-black"
                  allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                />
              ) : current.videoUrl ? (
                <a href={current.videoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 font-bold text-stone-900">
                  <ExternalLink className="size-4" aria-hidden />
                  مشاهدة الفيديو
                </a>
              ) : current.src ? (
                <img key={current.src} src={current.src} alt={current.alt} className="max-h-full max-w-full rounded-lg object-contain data-[state=open]:animate-fade-in" />
              ) : null
            ) : null}

            {count > 1 ? (
              <>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  className="absolute end-auto start-3 top-1/2 hidden size-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:inline-flex"
                  aria-label="الصورة السابقة"
                >
                  <ChevronRight className="size-6" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  className="absolute end-3 top-1/2 hidden size-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:inline-flex"
                  aria-label="الصورة التالية"
                >
                  <ChevronLeft className="size-6" aria-hidden />
                </button>
              </>
            ) : null}
          </div>
          {current?.caption ? <p className="mx-auto max-w-3xl px-6 pb-6 text-center text-[15px] text-white/80">{current.caption}</p> : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
