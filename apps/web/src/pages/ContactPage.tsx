import { normalizeSaudiPhone } from '@albaraka/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Check, Clock, Copy, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { FormError, Honeypot, SelectField, SuccessPanel, TextAreaField, TextField } from '@/components/FormKit';
import { PageHeader } from '@/components/PageHeader';
import { api } from '@/lib/api';
import { SURPLUS_MESSAGE, telLink, whatsappLink } from '@/lib/contact';
import { useSite } from '@/lib/queries';
import { useSeo } from '@/lib/seo';

const SUBJECTS = ['استفسار عام', 'بلاغ عن فائض طعام', 'طلب مساعدة غذائية', 'التطوع', 'الشراكات والرعاية', 'اقتراح أو ملاحظة'].map((v) => ({ value: v, label: v }));

const schema = z
  .object({
    name: z.string().trim().min(2, 'اكتب اسمك').max(120),
    phone: z.string().trim(),
    email: z.union([z.literal(''), z.string().trim().email('البريد الإلكتروني غير صحيح')]),
    subject: z.string(),
    message: z.string().trim().min(5, 'اكتب رسالتك').max(4000, 'الرسالة أطول من المسموح'),
    website: z.string().optional(),
  })
  .superRefine((v, ctx) => {
    const digits = normalizeSaudiPhone(v.phone);
    if (!digits && !v.email) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['phone'], message: 'اكتب رقم جوالك أو بريدك لنتمكن من الرد عليك' });
    } else if (digits && (digits.length < 9 || digits.length > 15)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['phone'], message: 'رقم الجوال غير صحيح' });
    }
  });
type Values = z.infer<typeof schema>;

function ContactForm() {
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', phone: '', email: '', subject: '', message: '', website: '' },
  });
  const mutation = useMutation({
    mutationFn: (v: Values) =>
      api().submitContact({
        name: v.name,
        phone: v.phone ? normalizeSaudiPhone(v.phone) : undefined,
        email: v.email || undefined,
        subject: v.subject || undefined,
        message: v.message,
        website: v.website || undefined,
      }),
  });
  const { errors } = form.formState;

  if (mutation.isSuccess) {
    return (
      <SuccessPanel
        title="وصلت رسالتك"
        action={
          <button
            type="button"
            className="btn-line"
            onClick={() => {
              form.reset();
              mutation.reset();
            }}
          >
            إرسال رسالة أخرى
          </button>
        }
      >
        شكرًا لتواصلك مع جمعية البركة. سنرد عليك في أقرب وقت خلال أيام العمل.
      </SuccessPanel>
    );
  }

  return (
    <form noValidate onSubmit={form.handleSubmit((v) => mutation.mutate(v))} className="relative space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="الاسم" required autoComplete="name" error={errors.name?.message} {...form.register('name')} />
        <SelectField label="الموضوع" placeholder="اختر الموضوع" options={SUBJECTS} {...form.register('subject')} />
        <TextField label="رقم الجوال" type="tel" inputMode="tel" dir="ltr" autoComplete="tel" placeholder="05XXXXXXXX" error={errors.phone?.message} {...form.register('phone')} />
        <TextField label="البريد الإلكتروني" type="email" dir="ltr" autoComplete="email" error={errors.email?.message} {...form.register('email')} />
        <TextAreaField label="الرسالة" required rows={6} error={errors.message?.message} className="sm:col-span-2" {...form.register('message')} />
      </div>
      <p className="text-[14px] text-stone-500">يكفي رقم الجوال أو البريد الإلكتروني للرد عليك.</p>
      <Honeypot registration={form.register('website')} />
      <FormError message={mutation.error ? mutation.error.message : null} />
      <button type="submit" className="btn-palm min-w-40" disabled={mutation.isPending}>
        {mutation.isPending ? 'جاري الإرسال...' : 'أرسل الرسالة'}
      </button>
    </form>
  );
}

function InfoRow({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-4 py-4 first:pt-0 last:pb-0">
      <span className="mt-1 text-brand-600">{icon}</span>
      <div>
        <p className="text-[14px] text-stone-500">{label}</p>
        <div className="mt-0.5 text-[16px] font-semibold text-stone-800">{children}</div>
      </div>
    </div>
  );
}

function CopyIban({ iban }: { iban: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() =>
        void navigator.clipboard.writeText(iban.replace(/\s/g, '')).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 2200);
        })
      }
      className="inline-flex h-10 items-center gap-2 rounded-full border border-white/30 px-4 text-[14px] font-semibold text-white hover:border-white"
    >
      {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      {copied ? 'نُسخ رقم الآيبان' : 'نسخ الآيبان'}
    </button>
  );
}

export default function ContactPage() {
  const { data: site } = useSite();
  const contact = site?.settings['site.contact'];
  const donation = site?.settings['site.donation'];
  const tel = telLink(contact?.phone);
  const wa = whatsappLink(contact);
  const surplus = whatsappLink(contact, SURPLUS_MESSAGE);
  useSeo({ title: 'تواصل معنا', description: 'تواصل مع جمعية البركة لحفظ النعمة في محافظة بيش: بلاغات الفائض والتطوع والشراكات والاستفسارات.' });

  return (
    <>
      <PageHeader title="تواصل معنا" description="لبلاغ فائض طعام، أو استفسار، أو اقتراح. فريق الجمعية يرد خلال أيام العمل." crumbs={[{ label: 'تواصل معنا' }]} />
      <div className="container-site grid gap-12 py-12 sm:py-16 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-[28px] border border-stone-200 p-6 sm:p-8">
          <h2 className="font-display text-[24px] font-bold">أرسل رسالة</h2>
          <div className="mt-6">
            <ContactForm />
          </div>
        </div>

        <div className="space-y-8">
          {surplus ? (
            <div className="rounded-[28px] border-2 border-accent-300 bg-accent-50 p-6">
              <h2 className="font-display text-[20px] font-bold text-brand-900">عندك فائض طعام الآن؟</h2>
              <p className="mt-2 text-[15px] leading-7 text-stone-700">الأسرع أن تراسلنا على واتساب. جهّزنا لك رسالة فيها الأسئلة التي يحتاجها فريق الاستلام.</p>
              <a href={surplus} target="_blank" rel="noreferrer" className="btn-mango mt-4">
                <MessageCircle className="size-5" aria-hidden />
                بلّغ عبر واتساب
              </a>
            </div>
          ) : null}

          <div className="divide-y divide-stone-200">
            {contact?.phone && tel ? (
              <InfoRow icon={<Phone className="size-5" aria-hidden />} label="الهاتف">
                <a href={tel} className="ltr-nums hover:text-brand-700">
                  {contact.phone}
                </a>
              </InfoRow>
            ) : null}
            {wa ? (
              <InfoRow icon={<MessageCircle className="size-5" aria-hidden />} label="واتساب">
                <a href={wa} target="_blank" rel="noreferrer" className="hover:text-brand-700">
                  راسلنا على واتساب
                </a>
              </InfoRow>
            ) : null}
            {contact?.email ? (
              <InfoRow icon={<Mail className="size-5" aria-hidden />} label="البريد الإلكتروني">
                <a href={`mailto:${contact.email}`} dir="ltr" className="hover:text-brand-700">
                  {contact.email}
                </a>
              </InfoRow>
            ) : null}
            {contact?.address ? (
              <InfoRow icon={<MapPin className="size-5" aria-hidden />} label="العنوان">
                {contact.address}
                {contact.map_url ? (
                  <a href={contact.map_url} target="_blank" rel="noreferrer" className="link-quiet ms-3 text-[14px]">
                    الموقع على الخريطة
                  </a>
                ) : null}
              </InfoRow>
            ) : null}
            {contact?.working_hours ? (
              <InfoRow icon={<Clock className="size-5" aria-hidden />} label="أوقات العمل">
                {contact.working_hours}
              </InfoRow>
            ) : null}
          </div>

          {donation?.iban ? (
            <div className="rounded-[28px] bg-night p-6 text-white">
              <h2 className="font-display text-[20px] font-bold text-white">ادعم الجمعية</h2>
              <p className="mt-2 text-[15px] leading-7 text-white/75">{donation.note || 'تبرعك يغطي تكاليف النقل والتغليف وحفظ الطعام حتى يصل لمستحقيه.'}</p>
              <dl className="mt-4 space-y-2 text-[15px]">
                {donation.bank_name ? (
                  <div className="flex gap-2">
                    <dt className="text-white/60">البنك:</dt>
                    <dd>{donation.bank_name}</dd>
                  </div>
                ) : null}
                {donation.account_name ? (
                  <div className="flex gap-2">
                    <dt className="text-white/60">اسم الحساب:</dt>
                    <dd>{donation.account_name}</dd>
                  </div>
                ) : null}
                <div>
                  <dt className="text-white/60">رقم الآيبان:</dt>
                  <dd className="mt-1 font-mono text-[17px] tracking-wide" dir="ltr">
                    {donation.iban}
                  </dd>
                </div>
              </dl>
              <div className="mt-4">
                <CopyIban iban={donation.iban} />
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}
