import { AVAILABILITY, GENDER, isSaudiMobile, normalizeSaudiPhone, toOptions } from '@albaraka/shared';
import { Checkbox } from '@albaraka/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { z } from 'zod';
import { ChipGroup, FormError, FormSection, Honeypot, RadioChips, SelectField, SuccessPanel, TextAreaField, TextField } from '@/components/FormKit';
import { PageHeader } from '@/components/PageHeader';
import { api } from '@/lib/api';
import { useSeo } from '@/lib/seo';

const INTERESTS = ['الاستلام الميداني', 'الفرز والتغليف', 'التوزيع على الأسر', 'التوعية في المدارس والمناسبات', 'التصوير والإعلام', 'الأعمال الإدارية'];
const SKILLS = ['قيادة سيارة', 'التصوير', 'التصميم', 'إدارة حسابات التواصل', 'الإسعافات الأولية', 'تنظيم الفعاليات', 'الحاسب الآلي'];
const EDUCATION = ['متوسط أو أقل', 'ثانوي', 'دبلوم', 'بكالوريوس', 'دراسات عليا'].map((v) => ({ value: v, label: v }));

const schema = z.object({
  full_name: z
    .string()
    .trim()
    .min(3, 'اكتب اسمك الكامل')
    .max(120)
    .refine((v) => v.split(/\s+/).length >= 2, 'اكتب الاسم الأول واسم العائلة على الأقل'),
  phone: z.string().trim().refine(isSaudiMobile, 'رقم الجوال غير صحيح، اكتبه بصيغة 05XXXXXXXX'),
  email: z.union([z.literal(''), z.string().trim().email('البريد الإلكتروني غير صحيح')]),
  gender: z.string(),
  birth_date: z.string().refine((v) => !v || (v >= '1940-01-01' && v <= new Date().toISOString().slice(0, 10)), 'تاريخ الميلاد غير صحيح'),
  city: z.string().trim().max(80),
  district: z.string().trim().max(80),
  education: z.string(),
  occupation: z.string().trim().max(120),
  interests: z.array(z.string()).min(1, 'اختر مجالًا واحدًا على الأقل'),
  skills: z.array(z.string()),
  availability: z.string(),
  notes: z.string().trim().max(1000, 'الملاحظات أطول من المسموح'),
  consent: z.boolean().refine((v) => v, 'يلزم الإقرار قبل الإرسال'),
  website: z.string().optional(),
});
type Values = z.infer<typeof schema>;

export default function VolunteerPage() {
  useSeo({ title: 'سجّل متطوعًا', description: 'انضم إلى فرق التطوع في جمعية البركة لحفظ النعمة: الاستلام والفرز والتوزيع والتوعية في محافظة بيش.' });
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      full_name: '',
      phone: '',
      email: '',
      gender: '',
      birth_date: '',
      city: 'بيش',
      district: '',
      education: '',
      occupation: '',
      interests: [],
      skills: [],
      availability: 'flexible',
      notes: '',
      consent: false,
      website: '',
    },
  });
  const mutation = useMutation({
    mutationFn: (v: Values) =>
      api().submitVolunteer({
        full_name: v.full_name,
        phone: normalizeSaudiPhone(v.phone),
        email: v.email || undefined,
        gender: v.gender || undefined,
        birth_date: v.birth_date || undefined,
        city: v.city || undefined,
        district: v.district || undefined,
        education: v.education || undefined,
        occupation: v.occupation || undefined,
        interests: v.interests,
        skills: v.skills,
        availability: v.availability,
        notes: v.notes || undefined,
        website: v.website || undefined,
      }),
    onSuccess: () => window.scrollTo({ top: 0, behavior: 'smooth' }),
  });
  const { errors } = form.formState;

  return (
    <>
      <PageHeader
        title="سجّل متطوعًا"
        description="فرقنا الميدانية تستلم الفائض وتفحصه وتغلّفه وتوصله للأسر، وفرق أخرى تنشر الوعي وتوثّق الأثر. اختر ما يناسب وقتك ومهاراتك."
        crumbs={[{ label: 'سجّل متطوعًا' }]}
      />
      <div className="container-site grid gap-12 py-12 sm:py-16 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          {mutation.isSuccess ? (
            <SuccessPanel
              title={mutation.data.duplicate ? 'رقمك مسجل لدينا مسبقًا' : 'وصلنا طلب تطوعك، شكرًا لك'}
              action={
                <Link to="/initiatives" className="btn-line">
                  تعرّف على مبادراتنا
                </Link>
              }
            >
              {mutation.data.duplicate
                ? 'طلبك السابق محفوظ، وسيتواصل معك مسؤول التطوع على الرقم نفسه. إن تغيّرت بياناتك فأخبرنا عبر صفحة التواصل.'
                : 'سيراجع مسؤول التطوع طلبك ويتواصل معك على رقم جوالك لترتيب لقاء تعريفي وأول فرصة تطوعية.'}
            </SuccessPanel>
          ) : (
            <form noValidate onSubmit={form.handleSubmit((v) => mutation.mutate(v))} className="relative space-y-10">
              <FormSection title="بياناتك الأساسية">
                <TextField label="الاسم الكامل" required autoComplete="name" error={errors.full_name?.message} {...form.register('full_name')} />
                <TextField
                  label="رقم الجوال"
                  required
                  type="tel"
                  inputMode="tel"
                  dir="ltr"
                  autoComplete="tel"
                  placeholder="05XXXXXXXX"
                  error={errors.phone?.message}
                  {...form.register('phone')}
                />
                <TextField label="البريد الإلكتروني" type="email" dir="ltr" autoComplete="email" error={errors.email?.message} {...form.register('email')} />
                <TextField label="تاريخ الميلاد" type="date" error={errors.birth_date?.message} {...form.register('birth_date')} />
                <div className="sm:col-span-2">
                  <Controller
                    control={form.control}
                    name="gender"
                    render={({ field }) => <RadioChips legend="الجنس" name="gender" options={toOptions(GENDER)} value={field.value} onChange={field.onChange} />}
                  />
                </div>
              </FormSection>

              <FormSection title="السكن والمؤهل">
                <TextField label="المدينة أو المركز" autoComplete="address-level2" error={errors.city?.message} {...form.register('city')} />
                <TextField label="الحي" error={errors.district?.message} {...form.register('district')} />
                <SelectField label="المؤهل الدراسي" placeholder="اختر" options={EDUCATION} {...form.register('education')} />
                <TextField label="العمل أو الدراسة الحالية" error={errors.occupation?.message} {...form.register('occupation')} />
              </FormSection>

              <section className="space-y-8 border-t border-stone-200 pt-8">
                <h2 className="font-display text-[22px] font-bold">كيف تحب أن تتطوع؟</h2>
                <Controller
                  control={form.control}
                  name="interests"
                  render={({ field }) => (
                    <div>
                      <ChipGroup legend="مجالات التطوع" hint="اختر مجالًا أو أكثر." options={INTERESTS} value={field.value} onChange={field.onChange} />
                      {errors.interests?.message ? (
                        <p role="alert" className="mt-2 text-xs font-medium text-red-600">
                          {errors.interests.message}
                        </p>
                      ) : null}
                    </div>
                  )}
                />
                <Controller
                  control={form.control}
                  name="skills"
                  render={({ field }) => <ChipGroup legend="مهارات تملكها" hint="اختياري، يساعدنا على توجيهك للفرصة الأنسب." options={SKILLS} value={field.value} onChange={field.onChange} />}
                />
                <Controller
                  control={form.control}
                  name="availability"
                  render={({ field }) => <RadioChips legend="الأوقات المناسبة لك" name="availability" options={toOptions(AVAILABILITY)} value={field.value} onChange={field.onChange} />}
                />
                <TextAreaField label="ملاحظات" rows={4} hint="أي شيء تحب أن نعرفه، مثل خبرة تطوعية سابقة." error={errors.notes?.message} {...form.register('notes')} />
              </section>

              <div className="space-y-5 border-t border-stone-200 pt-8">
                <label className="flex items-start gap-3 text-[15px] leading-7 text-stone-700">
                  <Checkbox className="mt-1.5 size-5" {...form.register('consent')} aria-invalid={errors.consent ? true : undefined} />
                  <span>أقر بصحة البيانات المدخلة، وأوافق على استخدامها في تنظيم العمل التطوعي في الجمعية والتواصل معي بشأنه فقط.</span>
                </label>
                {errors.consent?.message ? <p className="text-xs font-medium text-red-600">{errors.consent.message}</p> : null}
                <Honeypot registration={form.register('website')} />
                <FormError message={mutation.error ? mutation.error.message : null} />
                <button type="submit" className="btn-palm min-w-48" disabled={mutation.isPending}>
                  {mutation.isPending ? 'جاري الإرسال...' : 'أرسل طلب التطوع'}
                </button>
              </div>
            </form>
          )}
        </div>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-[28px] bg-leaf p-6 sm:p-7">
            <h2 className="font-display text-[20px] font-bold">ماذا بعد التسجيل؟</h2>
            <ol className="mt-5 space-y-5">
              {[
                ['مراجعة الطلب', 'يراجع مسؤول التطوع بياناتك ومجالات اهتمامك.'],
                ['لقاء تعريفي', 'نتواصل معك هاتفيًا لنعرّفك بالجمعية وآلية العمل وسلامة الغذاء.'],
                ['أول فرصة تطوعية', 'تنضم لفريق ميداني، وتُسجَّل ساعاتك التطوعية في سجلك لدى الجمعية.'],
              ].map(([title, text], i) => (
                <li key={title} className="flex gap-4">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white font-display text-[15px] font-bold text-brand-700 ring-1 ring-brand-200">
                    {i + 1}
                  </span>
                  <div>
                    <p className="font-bold text-brand-900">{title}</p>
                    <p className="mt-0.5 text-[15px] leading-7 text-stone-600">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </>
  );
}
