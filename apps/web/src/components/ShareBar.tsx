import { Check, Link2, MessageCircle, Share2 } from 'lucide-react';
import { useState } from 'react';

/** مشاركة الصفحة: واتساب أولًا (الأكثر استخدامًا محليًا)، ثم إكس، ثم نسخ الرابط */
export function ShareBar({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window === 'undefined' ? '' : window.location.href;
  const text = `${title}\n${url}`;
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      window.prompt('انسخ الرابط:', url);
    }
  };

  const chip =
    'inline-flex h-10 items-center gap-2 rounded-full border border-stone-300 px-4 text-[14px] font-semibold text-stone-700 transition-colors hover:border-brand-600 hover:text-brand-800';

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="me-1 text-[15px] font-semibold text-stone-600">شارك الصفحة</span>
      <a className={chip} href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">
        <MessageCircle className="size-4" aria-hidden />
        واتساب
      </a>
      <a className={chip} href={`https://x.com/intent/post?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer">
        إكس
      </a>
      <button type="button" className={chip} onClick={() => void copy()}>
        {copied ? <Check className="size-4 text-brand-600" aria-hidden /> : <Link2 className="size-4" aria-hidden />}
        {copied ? 'نُسخ الرابط' : 'نسخ الرابط'}
      </button>
      {canNativeShare ? (
        <button type="button" className={chip} onClick={() => void navigator.share({ title, url }).catch(() => undefined)}>
          <Share2 className="size-4" aria-hidden />
          مشاركة
        </button>
      ) : null}
      <span className="sr-only" aria-live="polite">
        {copied ? 'تم نسخ رابط الصفحة' : ''}
      </span>
    </div>
  );
}
