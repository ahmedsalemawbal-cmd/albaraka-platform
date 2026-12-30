import { formatInteger, ROLES, type AppRole } from '@albaraka/shared';
import { Button, Dialog, Field, Input, toast } from '@albaraka/ui';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { env } from '@/env';
import { data } from '@/lib/data';
import { useDocumentTitle } from '@/lib/hooks';
import { useAuth } from './AuthContext';

const DEMO_ACCOUNTS: { email: string; role: AppRole }[] = [
  { email: 'admin@albaraka.test', role: 'admin' },
  { email: 'manager@albaraka.test', role: 'manager' },
  { email: 'finance@albaraka.test', role: 'finance' },
  { email: 'operations@albaraka.test', role: 'operations' },
  { email: 'volunteers@albaraka.test', role: 'volunteers' },
  { email: 'media@albaraka.test', role: 'media' },
  { email: 'governance@albaraka.test', role: 'governance' },
  { email: 'viewer@albaraka.test', role: 'viewer' },
];

const MODULES = ['حفظ النعمة', 'المستفيدون', 'المتطوعون', 'الشركاء', 'المالية', 'الحوكمة'];

/** حقل بأيقونة كما في التصميم: الإطار كله يتلون عند التركيز */
function IconField({ id, label, icon, children }: { id: string; label: string; icon: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-[14.5px] font-bold text-stone-900">
        {label}
      </label>
      <div className="flex h-14 items-center gap-2.5 rounded-[14px] border-[1.5px] border-[#dbe5df] bg-white px-4 transition-shadow focus-within:border-brand-700 focus-within:shadow-[0_0_0_4px_rgb(16_92_51/0.12)]">
        <span className="shrink-0 text-stone-400">{icon}</span>
        {children}
      </div>
    </div>
  );
}

const inputClass = 'h-full min-w-0 flex-1 border-0 bg-transparent text-left text-[16px] text-stone-900 outline-none placeholder:text-stone-400';

/** أرقام الأثر العامة (نفس أرقام الموقع) لجانب الهوية؛ لا شيء يُعرض إن تعذر جلبها */
function ImpactGlance() {
  const stats = useQuery({
    queryKey: ['login-public-stats'],
    queryFn: () => data().rpc<Record<string, number> | null>('public_stats'),
    staleTime: 10 * 60_000,
    retry: false,
  });
  const s = stats.data;
  if (!s) return null;
  const items = [
    { value: s.meals_saved, label: 'وجبة حُفظت من الهدر' },
    { value: s.families, label: 'أسرة مستفيدة' },
    { value: s.volunteers, label: 'متطوع ومتطوعة' },
  ];
  return (
    <div className="mt-[30px] max-w-[520px] rounded-[22px] border border-white/[0.14] bg-white/[0.07] p-[22px]">
      <p className="text-[14.5px] font-bold text-[#d9e8df]">أثر الجمعية حتى اليوم</p>
      <dl className="mt-3 grid grid-cols-3 gap-4">
        {items.map((item) => (
          <div key={item.label} className="flex flex-col-reverse gap-1">
            <dt className="text-[13px] leading-5 text-[#cfe1d6]">{item.label}</dt>
            <dd className="text-[30px] leading-[1.15] font-black text-white">{formatInteger(item.value)}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 border-t border-white/10 pt-3 text-[12.5px] text-[#9fc2ad]">محسوبة من سجلات الاستلام والتوزيع، كما تظهر في موقع الجمعية.</p>
    </div>
  );
}

export function LoginPage() {
  useDocumentTitle('تسجيل الدخول');
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const demo = data().mode === 'demo';
  const year = new Date().getFullYear();

  const login = useMutation({
    mutationFn: (creds: { email: string; password: string }) => signIn(creds.email.trim(), creds.password, { remember }),
    onError: (e) => setError(e instanceof Error ? e.message : 'تعذر تسجيل الدخول'),
    onMutate: () => setError(null),
  });

  const reset = useMutation({
    mutationFn: () =>
      data().auth.sendPasswordReset(resetEmail.trim(), `${window.location.origin}${env.base}${env.router === 'hash' ? '#/' : ''}reset-password`),
    onSuccess: () => {
      toast.success('إذا كان البريد مسجلًا ستصلك رسالة لإعادة تعيين كلمة المرور');
      setResetOpen(false);
    },
  });

  return (
    <div className="flex min-h-screen flex-wrap bg-white">
      <main className="flex min-w-0 flex-[1_1_520px] flex-col justify-between gap-10 px-6 py-9 sm:px-[clamp(24px,5vw,72px)]">
        <div className="flex items-center gap-3">
          <img src={`${env.base}brand/logo-mark.png`} alt="" className="h-[52px] w-auto" width={39} height={52} />
          <span className="flex flex-col leading-[1.35]">
            <span className="text-[18px] font-extrabold text-night">جمعية البركة لحفظ النعمة</span>
            <span className="text-[13px] font-semibold text-stone-500">النظام الإداري</span>
          </span>
        </div>

        <div className="mx-auto w-full max-w-[430px]">
          <span className="inline-flex items-center gap-2 rounded-full bg-mint px-3.5 py-1.5 text-[13.5px] font-extrabold text-brand-700">
            <Lock className="size-[15px]" strokeWidth={2.2} aria-hidden />
            للفريق المصرح لهم فقط
          </span>
          <h1 className="mt-[18px] text-[30px] leading-[1.35] font-black text-night sm:text-[40px]">مرحبًا بعودتك</h1>
          <p className="mt-2.5 text-[16.5px] leading-[1.85] text-stone-600">
            سجّل الدخول لإدارة المبادرات وحفظ النعمة والمستفيدين والمتطوعين والمالية والحوكمة.
          </p>

          {!demo ? (
            <form
              className="mt-[30px] flex flex-col gap-[18px]"
              onSubmit={(e) => {
                e.preventDefault();
                login.mutate({ email, password });
              }}
            >
              <IconField id="login-email" label="البريد الإلكتروني" icon={<Mail className="size-5" aria-hidden />}>
                <input
                  id="login-email"
                  type="email"
                  dir="ltr"
                  autoComplete="email"
                  placeholder="name@albarakabaish.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                />
              </IconField>
              <IconField id="login-password" label="كلمة المرور" icon={<Lock className="size-5" aria-hidden />}>
                <input
                  id="login-password"
                  type={show ? 'text' : 'password'}
                  dir="ltr"
                  autoComplete="current-password"
                  placeholder="••••••••••"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() => setShow(!show)}
                  className="flex size-10 shrink-0 items-center justify-center rounded-[10px] text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900"
                  aria-label={show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                  aria-pressed={show}
                >
                  {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                </button>
              </IconField>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2.5 text-[14.5px] font-semibold text-stone-700">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="size-5 rounded accent-brand-700"
                  />
                  تذكرني على هذا الجهاز
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(email);
                    setResetOpen(true);
                  }}
                  className="text-[14.5px] font-extrabold text-brand-700 transition-colors hover:text-accent-600"
                >
                  نسيت كلمة المرور؟
                </button>
              </div>

              {error ? (
                <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-700">
                  {error}
                </p>
              ) : null}

              <Button
                type="submit"
                loading={login.isPending}
                className="mt-1.5 h-[58px] w-full gap-2.5 rounded-[14px] text-[17px] font-extrabold shadow-[0_14px_30px_rgb(16_92_51/0.25)]"
              >
                تسجيل الدخول
                {login.isPending ? null : <ArrowLeft className="size-5" strokeWidth={2.2} aria-hidden />}
              </Button>
            </form>
          ) : (
            <div className="mt-[30px]">
              <p className="mb-3 rounded-[14px] bg-peach px-4 py-3 text-[14px] font-semibold text-copper">
                وضع العرض التجريبي: اختر دورًا لتجربة النظام بصلاحياته.
              </p>
              <ul className="grid gap-2 sm:grid-cols-2">
                {DEMO_ACCOUNTS.map((a) => (
                  <li key={a.email}>
                    <button
                      type="button"
                      disabled={login.isPending}
                      onClick={() => login.mutate({ email: a.email, password: 'demo' })}
                      className="group flex h-full w-full items-center justify-between gap-3 rounded-[14px] border-[1.5px] border-[#dbe5df] bg-white px-4 py-3 text-start transition-colors hover:border-brand-700 disabled:opacity-60"
                    >
                      <span className="min-w-0">
                        <span className="block text-[14.5px] font-extrabold text-stone-900">{ROLES[a.role].label}</span>
                        <span className="line-clamp-2 block text-[12.5px] leading-5 text-stone-500">{ROLES[a.role].description}</span>
                      </span>
                      <ArrowLeft className="size-4 shrink-0 text-stone-400 transition-colors group-hover:text-brand-700" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
              {error ? <p className="mt-3 text-sm font-semibold text-red-600">{error}</p> : null}
            </div>
          )}

          <div className="mt-[26px] flex items-start gap-3 rounded-[14px] border border-[#e6eee9] bg-stone-50 px-4 py-3.5">
            <ShieldCheck className="mt-0.5 size-[22px] shrink-0 text-brand-700" aria-hidden />
            <p className="text-[14px] leading-[1.8] text-stone-700">
              اتصال مشفّر، وكل مستخدم يرى ما تسمح به صلاحياته فقط. الحسابات تُنشأ بدعوة من مدير النظام.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap justify-between gap-2 text-[13px] text-[#7a857e]">
          <span>
            © <span dir="ltr">{year}</span> جمعية البركة لحفظ النعمة
          </span>
          <span>تحتاج مساعدة؟ تواصل مع مدير النظام</span>
        </div>
      </main>

      <aside className="pat-light relative hidden min-w-0 flex-[1_1_560px] flex-col justify-between gap-10 overflow-hidden bg-night px-[clamp(32px,4vw,64px)] py-[52px] text-white min-[900px]:flex">
        <img
          src={`${env.base}brand/logo-mark-white.png`}
          alt=""
          aria-hidden
          className="pointer-events-none absolute -end-[90px] -bottom-[110px] h-[560px] w-auto opacity-[0.06] select-none"
        />
        <img src={`${env.base}brand/logo-white.png`} alt="جمعية البركة لحفظ النعمة" className="relative h-[118px] w-auto self-start" />

        <div className="relative">
          <h2 className="text-[30px] leading-[1.35] font-black text-white xl:text-[44px]">منصة واحدة تدير أثر الجمعية كاملًا</h2>
          <p className="mt-3.5 max-w-[520px] text-[17px] leading-[1.9] text-[#cfe1d6]">
            من بلاغ الفائض حتى بيت الأسرة، ومن المتطوعين إلى الميزانية والحوكمة، في نظام واحد بصلاحيات دقيقة لكل دور.
          </p>
          <ImpactGlance />
          <ul className="mt-[18px] flex max-w-[560px] flex-wrap gap-2.5" aria-label="وحدات النظام">
            {MODULES.map((m) => (
              <li key={m} className="rounded-xl bg-white/[0.08] px-3.5 py-2 text-[14px] font-bold">
                {m}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-[13.5px] text-[#9fc2ad]">جمعية أهلية مرخصة في محافظة بيش، منطقة جازان</p>
      </aside>

      <Dialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="إعادة تعيين كلمة المرور"
        description="أدخل بريدك وسنرسل لك رابطًا لتعيين كلمة مرور جديدة."
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setResetOpen(false)}>
              إلغاء
            </Button>
            <Button onClick={() => reset.mutate()} loading={reset.isPending} disabled={!resetEmail}>
              إرسال الرابط
            </Button>
          </>
        }
      >
        <Field label="البريد الإلكتروني">
          {(a) => <Input {...a} type="email" dir="ltr" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} />}
        </Field>
      </Dialog>
    </div>
  );
}
