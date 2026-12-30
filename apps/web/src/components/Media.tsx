import { cn } from '@albaraka/ui';
import { BedDouble, Building2, CookingPot, Handshake, HeartHandshake, Landmark, UtensilsCrossed, Wheat, type LucideIcon } from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import { mediaUrl } from '@/lib/api';

/**
 * صورة من التخزين العام مع تحميل كسول ونسبة أبعاد ثابتة (لا قفز في التخطيط)،
 * وخلفية بلون الهوية إذا لم توجد صورة أو تعذر تحميلها.
 */
export function Img({
  path,
  alt,
  className,
  ratio = 'aspect-[3/2]',
  eager = false,
  sizes,
  style,
}: {
  path: string | null | undefined;
  alt: string;
  className?: string;
  ratio?: string;
  eager?: boolean;
  sizes?: string;
  style?: CSSProperties;
}) {
  const [failed, setFailed] = useState(false);
  const src = mediaUrl(path);
  return (
    <div className={cn('relative overflow-hidden bg-brand-50', ratio, className)} style={style}>
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          sizes={sizes}
          onError={() => setFailed(true)}
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center text-brand-200" aria-hidden>
          <Wheat className="size-1/4 max-h-16 max-w-16" strokeWidth={1.5} />
        </div>
      )}
    </div>
  );
}

const TYPE_ICONS: Record<string, LucideIcon> = {
  restaurant: UtensilsCrossed,
  hotel: BedDouble,
  caterer: CookingPot,
  company: Building2,
  government: Landmark,
  charity: HeartHandshake,
};

/** شعار الشريك، أو أيقونة نوع الجهة إن لم يُرفع شعار */
export function PartnerMark({
  name,
  path,
  type,
  className,
  tone = 'green',
}: {
  name: string;
  path: string | null;
  type?: string | null;
  className?: string;
  tone?: 'green' | 'orange';
}) {
  const [failed, setFailed] = useState(false);
  const src = mediaUrl(path);
  if (src && !failed) {
    return <img src={src} alt={name} loading="lazy" onError={() => setFailed(true)} className={cn('mx-auto max-h-14 w-auto object-contain', className)} />;
  }
  const Icon = (type && TYPE_ICONS[type]) || Handshake;
  return (
    <span
      aria-hidden
      className={cn(
        'mx-auto flex size-14 items-center justify-center rounded-2xl',
        tone === 'orange' ? 'bg-peach text-accent-600' : 'bg-mint text-brand-700',
        className,
      )}
    >
      <Icon className="size-[26px]" strokeWidth={2} />
    </span>
  );
}
