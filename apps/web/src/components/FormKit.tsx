import { cn, Field, Input, Select, Textarea } from '@albaraka/ui';
import { CheckCircle2 } from 'lucide-react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import { forwardRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

/** حقول الموقع العام: ارتفاع 48 وخط 16 (يمنع تكبير الصفحة تلقائيًا في iPhone عند الكتابة) */
const big = 'h-[52px] rounded-[14px] text-[16px]';

interface Common {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  className?: string;
}

export const TextField = forwardRef<HTMLInputElement, Common & Omit<InputHTMLAttributes<HTMLInputElement>, 'className'>>(function TextField(
  { label, hint, error, required, className, ...props },
  ref,
) {
  return (
    <Field label={label} hint={hint} error={error} required={required} className={className}>
      {(a) => <Input ref={ref} {...a} {...props} aria-required={required || undefined} className={big} />}
    </Field>
  );
});

export const TextAreaField = forwardRef<HTMLTextAreaElement, Common & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'className'>>(
  function TextAreaField({ label, hint, error, required, className, rows = 5, ...props }, ref) {
    return (
      <Field label={label} hint={hint} error={error} required={required} className={className}>
        {(a) => <Textarea ref={ref} rows={rows} {...a} {...props} aria-required={required || undefined} className="rounded-[14px] text-[16px]" />}
      </Field>
    );
  },
);

export const SelectField = forwardRef<
  HTMLSelectElement,
  Common & Omit<SelectHTMLAttributes<HTMLSelectElement>, 'className'> & { options: { value: string; label: string }[]; placeholder?: string }
>(function SelectField({ label, hint, error, required, className, options, placeholder, ...props }, ref) {
  return (
    <Field label={label} hint={hint} error={error} required={required} className={className}>
      {(a) => (
        <Select ref={ref} {...a} {...props} aria-required={required || undefined} className={big}>
          {placeholder ? <option value="">{placeholder}</option> : null}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );
});

/** اختيار متعدد بأزرار قابلة للتبديل (مثل المهارات والاهتمامات) */
export function ChipGroup({
  legend,
  hint,
  options,
  value,
  onChange,
}: {
  legend: string;
  hint?: string;
  options: string[];
  value: string[];
  onChange: (value: string[]) => void;
}) {
  return (
    <fieldset>
      <legend className="text-sm font-bold text-stone-800">{legend}</legend>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((option) => {
          const on = value.includes(option);
          return (
            <button
              key={option}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? value.filter((v) => v !== option) : [...value, option])}
              className={cn(
                'rounded-full border px-4 py-2 text-[15px] font-medium transition-colors',
                on ? 'border-brand-700 bg-brand-700 text-white' : 'border-line bg-white text-ink hover:border-brand-700 hover:text-brand-700',
              )}
            >
              {option}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** اختيار واحد بأزرار راديو بشكل شرائح */
export function RadioChips({
  legend,
  name,
  options,
  value,
  onChange,
}: {
  legend: string;
  name: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <fieldset>
      <legend className="text-sm font-bold text-stone-800">{legend}</legend>
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o.value}
            className={cn(
              'cursor-pointer rounded-full border px-4 py-2 text-[15px] font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-500',
              value === o.value ? 'border-brand-700 bg-brand-700 text-white' : 'border-line bg-white text-ink hover:border-brand-700 hover:text-brand-700',
            )}
          >
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** حقل مخفي عن البشر لاصطياد البرامج الآلية (تتجاهله قاعدة البيانات إن امتلأ) */
export function Honeypot({ registration }: { registration: UseFormRegisterReturn }) {
  return (
    <div aria-hidden className="absolute -start-[9999px] h-px w-px overflow-hidden">
      <label>
        لا تكتب شيئًا هنا
        <input type="text" tabIndex={-1} autoComplete="off" {...registration} />
      </label>
    </div>
  );
}

export function FormSection({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="border-t border-line pt-8 first:border-t-0 first:pt-0">
      <h2 className="text-[22px] font-extrabold">{title}</h2>
      {description ? <p className="mt-1 text-[15px] text-body">{description}</p> : null}
      <div className="mt-6 grid gap-5 sm:grid-cols-2">{children}</div>
    </section>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[15px] font-medium text-red-800">
      {message}
    </p>
  );
}

export function SuccessPanel({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div role="status" className="rounded-[28px] border border-brand-200 bg-leaf p-8 sm:p-10">
      <CheckCircle2 className="size-10 text-brand-600" aria-hidden />
      <h2 className="mt-4 text-[26px] font-extrabold">{title}</h2>
      <div className="mt-2 text-[17px] leading-8 text-body">{children}</div>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
