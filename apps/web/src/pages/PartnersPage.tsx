import { labelOf, normalizeSaudiPhone, PARTNER_TYPE, toOptions } from '@albaraka/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { CircleCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { FormError, Honeypot, SelectField, SuccessPanel, TextAreaField, TextField } from '@/components/FormKit';
import { PartnerMark } from '@/components/Media';
import { PageHeader } from '@/components/PageHeader';
import { EmptyBlock, ErrorBlock, Shimmer } from '@/components/States';
import { api } from '@/lib/api';
import { usePartners } from '@/lib/queries';
import { useSeo } from '@/lib/seo';

const schema = z.object({
  org_name: z.string().trim().min(2, 'اكتب اسم الجهة').max(200),
  contact_name: z.string().trim().min(2, 'اكتب اسم المسؤول عن التواصل').max(120),
  phone: z
    .string()
    .trim()
    .refine((v) => {
      const d = normalizeSaudiPhone(v);
      return d.length >= 9 && d.length <= 15;
    }, 'اكتب رقم تواصل صحيحًا، مثل 05XXXXXXXX'),
  email: z.union([z.literal(''), z.string().trim().email('البريد الإلكتروني غير صحيح')]),
  partner_type: z.string().min(1, 'اختر نوع الجهة'),
  message: z.string().trim().max(4000, 'الرسالة أطول من المسموح').optional(),
  website: z.string().optional(),
});
type Values = z.infer<typeof schema>;

function PartnershipForm() {
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { org_name: '', contact_name: '', phone: '', email: '', partner_type: '', message: '', website: '' },
  });
  const mutation = useMutation({
    mutationFn: (values: Values) =>
      api().submitPartnership({
        org_name: values.org_name,
        contact_name: values.contact_name,
        phone: normalizeSaudiPhone(values.phone),
        email: values.email || undefined,
        partner_type: values.partner_type,
        message: values.message || undefined,
        website: values.website || undefined,
      }),
  });
  const { errors } = form.formState;

  if (mutation.isSuccess) {
    return (
      <SuccessPanel
        title="وصلنا طلب الشراكة"
        action={
          <button
            type="button"
            className="btn-line"
            onClick={() => {
              form.reset();
              mutation.reset();
            }}
          >
            إرسال طلب آخر
          </button>
        }
      >
        شكرًا لاهتمامكم. سيتواصل معكم فريق الشراكات في الجمعية خلال أيام العمل القادمة لترتيب التفاصيل.
      </SuccessPanel>
    );
  }

  return (
    <form noValidate onSubmit={form.handleSubmit((v) => mutation.mutate(v))} className="relative space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="اسم الجهة" required autoComplete="organization" error={errors.org_name?.message} {...form.register('org_name')} />
        <SelectField
          label="نوع الجهة"
          required
          placeholder="اختر"
          options={toOptions(PARTNER_TYPE).filter((o) => o.value !== 'individual')}
          error={errors.partner_type?.message}
          {...form.register('partner_type')}
        />
        <TextField label="اسم المسؤول" required autoComplete="name" error={errors.contact_name?.message} {...form.register('contact_name')} />
        <TextField label="رقم التواصل" required type="tel" inputMode="tel" dir="ltr" autoComplete="tel" placeholder="05XXXXXXXX" error={errors.phone?.message} {...form.register('phone')} />
        <TextField label="البريد الإلكتروني" type="email" dir="ltr" autoComplete="email" error={errors.email?.message} className="sm:col-span-2" {...form.register('email')} />
        <TextAreaField
          label="نوع الشراكة المقترحة"
          hint="مثلًا: توريد فائض يومي من مطعم، رعاية مبادرة، دعم لوجستي."
          error={errors.message?.message}
          className="sm:col-span-2"
          {...form.register('message')}
        />
      </div>
      <Honeypot registration={form.register('website')} />
      <FormError message={mutation.error ? mutation.error.message : null} />
      <button type="submit" className="btn-palm min-w-44" disabled={mutation.isPending}>
        {mutation.isPending ? 'جاري الإرسال...' : 'أرسل طلب الشراكة'}
      </button>
    </form>
  );
}

export default function PartnersPage() {
  const { data, isLoading, isError, refetch } = usePartners();
  useSeo({ title: 'الشركاء', description: 'شركاء جمعية البركة لحفظ النعمة من المطاعم والقاعات والشركات والجهات الحكومية، وطريقة الانضمام كشريك.' });

  return (
    <>
      <PageHeader
        title="شركاء النعمة"
        description="مطاعم وقاعات وفنادق وشركات وجهات حكومية وخيرية تشاركنا حفظ الفائض وإيصاله، بالتوريد المنتظم أو الرعاية أو الدعم."
        crumbs={[{ label: 'الشركاء' }]}
      />
      <div className="container-site py-12 sm:py-16">
        {isError ? (
          <ErrorBlock onRetry={() => void refetch()} />
        ) : isLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Shimmer key={i} className="h-40" />
            ))}
          </div>
        ) : (data ?? []).length === 0 ? (
          <EmptyBlock title="سيُعلن عن شركائنا هنا قريبًا" />
        ) : (
          <ul className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
            {(data ?? []).map((p, i) => {
              const content = (
                <>
                  <PartnerMark name={p.name} path={p.logo_path} type={p.partner_type} tone={i % 2 ? 'orange' : 'green'} />
                  <span className="mt-1 text-[15.5px] font-extrabold leading-6 text-ink">{p.name}</span>
                  <span className="text-[13px] text-muted">{p.sector || (p.partner_type ? labelOf(PARTNER_TYPE, p.partner_type) : '')}</span>
                </>
              );
              return (
                <li key={p.id} className="overflow-hidden rounded-[20px] border border-line bg-white">
                  {p.website ? (
                    <a href={p.website} target="_blank" rel="noreferrer" className="lift flex h-full flex-col items-center justify-center gap-2 px-4 py-8 text-center">
                      {content}
                    </a>
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-2 px-4 py-8 text-center">{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <section id="join" className="pat-green scroll-mt-24 bg-leaf">
        <div className="container-site grid gap-12 py-16 sm:py-20 lg:grid-cols-[1fr_1.3fr]">
          <div>
            <span className="pill">شراكة</span>
            <h2 className="section-title mt-4">كن شريكًا</h2>
            <p className="measure mt-4 text-[17px] leading-8 text-body">
              إن كانت جهتكم تقدم الطعام يوميًا أو تقيم مناسبات، أو ترغب في رعاية مبادرة، فأرسلوا الطلب وسنتواصل معكم لترتيب آلية الاستلام أو الاتفاقية المناسبة.
            </p>
            <ul className="mt-6 space-y-3.5 text-[16px] font-semibold text-ink">
              {['استلام منظّم للفائض في الأوقات التي تناسبكم', 'تقارير دورية بما حُفظ ووُزّع من فائضكم', 'إبراز شراكتكم في موقع الجمعية وتقاريرها'].map((point) => (
                <li key={point} className="flex items-start gap-2.5">
                  <CircleCheck className="mt-1 size-5 shrink-0 text-brand-700" strokeWidth={2.2} aria-hidden />
                  {point}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-[28px] bg-white p-6 shadow-[0_26px_60px_rgb(11_61_35/0.1)] sm:p-9">
            <PartnershipForm />
          </div>
        </div>
      </section>
    </>
  );
}
