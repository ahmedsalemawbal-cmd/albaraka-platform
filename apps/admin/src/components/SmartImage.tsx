import { cn } from '@albaraka/ui';
import { ImageOff } from 'lucide-react';
import { useState } from 'react';
import { data } from '@/lib/data';

/** صورة من الحاوية العامة مع بديل أنيق إذا لم تتوفر */
export function SmartImage({ path, alt = '', className }: { path: string | null | undefined; alt?: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!path || failed) {
    return (
      <div className={cn('flex items-center justify-center bg-gradient-to-br from-sand-100 to-brand-50 text-sand-400', className)}>
        <ImageOff className="size-6" aria-hidden />
      </div>
    );
  }
  return (
    <img
      src={data().storage.publicUrl(path)}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={cn('object-cover', className)}
    />
  );
}
