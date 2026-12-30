import { toOptions, type Values } from '@albaraka/shared';
import { Fragment } from 'react';
import { cn, Field, Input, Select, Switch, Textarea } from '@albaraka/ui';
import { Controller, type Control, type FieldErrors, useWatch } from 'react-hook-form';
import type { FieldDef } from '@/resources/types';
import { FileUpload } from './FileUpload';
import { RelationSelect } from './RelationSelect';
import { TagsInput } from './TagsInput';

export function FormFields({
  fields,
  control,
  errors,
  mode,
}: {
  fields: FieldDef[];
  control: Control<Values>;
  errors: FieldErrors<Values>;
  mode: 'create' | 'edit';
}) {
  const values = useWatch({ control }) as Values;

  return (
    <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
      {fields.map((f) => {
        if (f.showIf && !f.showIf(values)) return null;
        const error = errors[f.name]?.message as string | undefined;
        const disabled = mode === 'edit' && f.readOnlyOnEdit;
        const wide = f.span === 2 || ['textarea', 'markdown', 'tags', 'image', 'file'].includes(f.type);
        return (
          <Fragment key={f.name}>
            {f.section ? (
              <h4 className="border-b border-sand-200 pb-2 text-sm font-bold text-brand-800 sm:col-span-2 [&:not(:first-child)]:mt-3">{f.section}</h4>
            ) : null}
          <div className={cn(wide && 'sm:col-span-2')}>
            <Field label={f.type === 'boolean' ? undefined : f.label} hint={f.hint} error={error} required={f.required}>
              {(a11y) => (
                <Controller
                  name={f.name}
                  control={control}
                  render={({ field }) => {
                    const common = {
                      id: a11y.id,
                      'aria-invalid': a11y['aria-invalid'],
                      'aria-describedby': a11y['aria-describedby'],
                      disabled,
                      placeholder: f.placeholder,
                    };
                    const value = field.value as unknown;
                    switch (f.type) {
                      case 'textarea':
                        return <Textarea {...common} rows={3} value={String(value ?? '')} onChange={field.onChange} onBlur={field.onBlur} />;
                      case 'markdown':
                        return (
                          <Textarea
                            {...common}
                            rows={10}
                            className="font-normal"
                            value={String(value ?? '')}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                            placeholder={f.placeholder ?? 'يدعم: ## عنوان، - عنصر قائمة، **نص عريض**، [رابط](https://...)'}
                          />
                        );
                      case 'number':
                      case 'money':
                        return (
                          <div className="relative">
                            <Input
                              {...common}
                              type="number"
                              inputMode="decimal"
                              step={f.step ?? (f.type === 'money' ? 0.01 : 'any')}
                              min={f.min}
                              max={f.max}
                              className={cn('ltr-nums text-end', f.type === 'money' && 'pe-14')}
                              value={value == null ? '' : String(value)}
                              onChange={field.onChange}
                              onBlur={field.onBlur}
                            />
                            {f.type === 'money' ? (
                              <span className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-xs text-stone-400">ر.س</span>
                            ) : null}
                          </div>
                        );
                      case 'date':
                        return <Input {...common} type="date" value={String(value ?? '')} onChange={field.onChange} onBlur={field.onBlur} />;
                      case 'datetime':
                        return (
                          <Input {...common} type="datetime-local" value={String(value ?? '')} onChange={field.onChange} onBlur={field.onBlur} />
                        );
                      case 'select':
                        return (
                          <Select {...common} value={String(value ?? '')} onChange={field.onChange} onBlur={field.onBlur}>
                            <option value="">{f.required ? 'اختر...' : '—'}</option>
                            {toOptions(f.options ?? {}).map((o) => (
                              <option key={o.value} value={o.value}>
                                {o.label}
                              </option>
                            ))}
                          </Select>
                        );
                      case 'radio':
                        return (
                          <div id={a11y.id} role="radiogroup" className="flex flex-wrap gap-2">
                            {toOptions(f.options ?? {}).map((o) => (
                              <button
                                key={o.value}
                                type="button"
                                role="radio"
                                aria-checked={value === o.value}
                                disabled={disabled}
                                onClick={() => field.onChange(o.value)}
                                className={cn(
                                  'rounded-xl border px-3.5 py-2 text-sm transition-colors',
                                  value === o.value
                                    ? 'border-brand-600 bg-brand-50 font-medium text-brand-800'
                                    : 'border-stone-300 bg-white text-stone-600 hover:border-stone-400',
                                )}
                              >
                                {o.label}
                              </button>
                            ))}
                          </div>
                        );
                      case 'relation':
                        return f.relation ? (
                          <RelationSelect
                            spec={f.relation}
                            value={(value as string) || null}
                            onChange={(v) => field.onChange(v ?? '')}
                            id={a11y.id}
                            invalid={Boolean(error)}
                            disabled={disabled}
                            {...(a11y['aria-describedby'] ? { describedBy: a11y['aria-describedby'] } : {})}
                            {...(f.placeholder ? { placeholder: f.placeholder } : {})}
                          />
                        ) : (
                          <span />
                        );
                      case 'tags':
                        return (
                          <TagsInput
                            id={a11y.id}
                            value={(value as string[]) ?? []}
                            onChange={field.onChange}
                            {...(f.options ? { options: f.options } : {})}
                            {...(a11y['aria-describedby'] ? { describedBy: a11y['aria-describedby'] } : {})}
                          />
                        );
                      case 'boolean':
                        return <Switch id={a11y.id} checked={Boolean(value)} onChange={field.onChange} label={f.label} disabled={disabled} />;
                      case 'image':
                      case 'file':
                        return (
                          <FileUpload
                            id={a11y.id}
                            value={(value as string) || null}
                            onChange={(p) => field.onChange(p ?? '')}
                            area={f.area ?? 'site'}
                            kind={f.type}
                            {...(f.accept ? { accept: f.accept } : {})}
                          />
                        );
                      case 'phone':
                      case 'mobile':
                        return (
                          <Input
                            {...common}
                            type="tel"
                            inputMode="tel"
                            dir="ltr"
                            className="text-end"
                            placeholder={f.placeholder ?? '05XXXXXXXX'}
                            value={String(value ?? '')}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                          />
                        );
                      case 'national_id':
                        return (
                          <Input
                            {...common}
                            inputMode="numeric"
                            dir="ltr"
                            maxLength={10}
                            className="text-end"
                            value={String(value ?? '')}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                          />
                        );
                      case 'email':
                      case 'url':
                        return (
                          <Input
                            {...common}
                            type={f.type}
                            dir="ltr"
                            className="text-end"
                            value={String(value ?? '')}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                          />
                        );
                      default:
                        return <Input {...common} maxLength={f.maxLength} value={String(value ?? '')} onChange={field.onChange} onBlur={field.onBlur} />;
                    }
                  }}
                />
              )}
            </Field>
          </div>
          </Fragment>
        );
      })}
    </div>
  );
}
