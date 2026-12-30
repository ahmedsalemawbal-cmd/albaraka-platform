import { ClipboardCheck, House, MessageCircle, Package } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';

const STEPS = [
  { icon: MessageCircle, title: 'بلاغ من المانح', text: 'مطعم أو قاعة أو أسرة لديها طعام فائض صالح تتواصل معنا.' },
  { icon: ClipboardCheck, title: 'الاستلام وفحص الجودة', text: 'يصل فريقنا الميداني ويتحقق من سلامة الطعام وصلاحيته.' },
  { icon: Package, title: 'الفرز والتغليف', text: 'يُفرز الطعام ويُغلّف في عبوات نظيفة تحفظ كرامة المستفيد.' },
  { icon: House, title: 'إلى بيت الأسرة', text: 'يصل إلى أسر مسجلة لدى الجمعية، غالبًا في اليوم نفسه.' },
];

/**
 * «مسار الوجبة»: العنصر المميز في واجهة الموقع.
 * أربع محطات حقيقية يمر بها الفائض، ونقطة برتقالية تقطع المسار مرة واحدة عند فتح الصفحة.
 */
export function MealRoute() {
  const listRef = useRef<HTMLOListElement>(null);
  const lastRef = useRef<HTMLSpanElement>(null);
  // نهاية خط المسار عند مركز آخر محطة بالضبط (ارتفاع نص المحطة الأخيرة يختلف حسب عرض الشاشة)
  const [trackBottom, setTrackBottom] = useState(22);
  useLayoutEffect(() => {
    const list = listRef.current;
    const last = lastRef.current;
    if (!list || !last) return;
    const measure = () => {
      const center = last.getBoundingClientRect().top - list.getBoundingClientRect().top + last.offsetHeight / 2;
      setTrackBottom(Math.max(0, list.clientHeight - center));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  return (
    <figure className="rounded-[28px] border border-brand-100 bg-leaf p-6 sm:p-8">
      <figcaption className="font-display text-[20px] font-bold text-brand-900">مسار الوجبة من المائدة إلى المستحق</figcaption>
      <ol ref={listRef} className="relative mt-6">
        {/* خط المسار يمر بمراكز الدوائر: من منتصف أول دائرة إلى منتصف آخرها */}
        <div className="absolute start-[21px] top-[22px] w-0.5 bg-brand-200" style={{ bottom: trackBottom }} aria-hidden>
          <span className="route-dot absolute left-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-500 ring-4 ring-accent-200/70" />
        </div>
        {STEPS.map(({ icon: Icon, title, text }, i) => (
          <li key={title} className="relative flex gap-4 pb-7 last:pb-0">
            <span
              ref={i === STEPS.length - 1 ? lastRef : undefined}
              className={`relative z-10 flex size-11 shrink-0 items-center justify-center rounded-full border border-brand-200 bg-white text-brand-700 ${
                i === STEPS.length - 1 ? 'route-arrive' : ''
              }`}
            >
              <Icon className="size-5" aria-hidden />
            </span>
            <div className="pt-1">
              <p className="text-[17px] font-bold text-brand-900">
                <span className="sr-only">المحطة {i + 1}: </span>
                {title}
              </p>
              <p className="mt-0.5 text-[15px] leading-7 text-stone-600">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </figure>
  );
}
