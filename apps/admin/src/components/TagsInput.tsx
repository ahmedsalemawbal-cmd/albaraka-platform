import { toOptions, type OptionMap } from '@albaraka/shared';
import { cn } from '@albaraka/ui';
import { X } from 'lucide-react';
import { useState } from 'react';

export function TagsInput({
  value,
  onChange,
  options,
  id,
  placeholder = 'اكتب ثم اضغط Enter',
  describedBy,
}: {
  value: string[];
  onChange: (value: string[]) => void;
  options?: OptionMap;
  id?: string;
  placeholder?: string;
  describedBy?: string;
}) {
  const [draft, setDraft] = useState('');
  const tags = value ?? [];

  if (options) {
    return (
      <div id={id} className="flex flex-wrap gap-2" role="group" aria-describedby={describedBy}>
        {toOptions(options).map((o) => {
          const active = tags.includes(o.value);
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(active ? tags.filter((t) => t !== o.value) : [...tags, o.value])}
              className={cn(
                'rounded-full border px-3 py-1 text-sm transition-colors',
                active ? 'border-brand-600 bg-brand-50 text-brand-800' : 'border-stone-300 bg-white text-stone-600 hover:border-stone-400',
              )}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    );
  }

  const add = () => {
    const parts = draft
      .split(/[,،]/)
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length) onChange([...new Set([...tags, ...parts])].slice(0, 20));
    setDraft('');
  };

  return (
    <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-2 py-1.5 focus-within:border-brand-600 focus-within:ring-3 focus-within:ring-brand-600/15">
      {tags.map((t) => (
        <span key={t} className="inline-flex items-center gap-1 rounded-lg bg-sand-100 px-2 py-0.5 text-sm text-stone-700">
          {t}
          <button type="button" onClick={() => onChange(tags.filter((x) => x !== t))} aria-label={`إزالة ${t}`} className="text-stone-400 hover:text-stone-700">
            <X className="size-3" />
          </button>
        </span>
      ))}
      <input
        id={id}
        aria-describedby={describedBy}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',' || e.key === '،') {
            e.preventDefault();
            add();
          } else if (e.key === 'Backspace' && !draft && tags.length) {
            onChange(tags.slice(0, -1));
          }
        }}
        onBlur={add}
        placeholder={tags.length ? '' : placeholder}
        className="min-w-24 flex-1 bg-transparent px-1 text-sm outline-none placeholder:text-stone-400"
      />
    </div>
  );
}
