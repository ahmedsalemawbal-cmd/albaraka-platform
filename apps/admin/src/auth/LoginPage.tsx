import { ROLES, type AppRole } from '@albaraka/shared';
import { Button, Dialog, Field, Input, toast } from '@albaraka/ui';
import { useMutation } from '@tanstack/react-query';
import { ArrowLeft, Eye, EyeOff, LogIn, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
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

export function LoginPage() {
  useDocumentTitle('تسجيل الدخول');
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const demo = data().mode === 'demo';

  const login = useMutation({
    mutationFn: (creds: { email: string; password: string }) => signIn(creds.email.trim(), creds.password),
    onError: (e) => setError(e instanceof Error ? e.message : 'تعذر تسجيل الدخول'),
    onMutate: () => setError(null),
  });

  const reset = useMutation({
    mutationFn: () =>
      data().auth.sendPasswordReset(
        resetEmail.trim(),
        `${window.location.origin}${env.base}${env.router === 'hash' ? '#/' : ''}reset-password`,
      ),
    onSuccess: () => {
      toast.success('إذا كان البريد مسجلًا ستصلك رسالة لإعادة تعيين كلمة المرور');
      setResetOpen(false);
    },
  });

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-brand-700 via-brand-800 to-brand-950 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '28px 28px' }}
        />
        <div className="absolute -bottom-32 -start-24 size-96 rounded-full bg-accent-500/20 blur-3xl" />
        <img src={`${env.base}brand/logo-white.png`} alt="جمعية البركة لحفظ النعمة" className="relative h-36 w-auto self-start" />
        <div className="relative max-w-md">
          <h1 className="text-4xl leading-tight font-bold text-white">نحفظ النعمة.. ونوصلها لمستحقيها</h1>
          <p className="mt-4 text-lg leading-8 text-brand-100">
            النظام الداخلي لإدارة المبادرات وحفظ النعمة والمستفيدين والمتطوعين والشراكات والمالية والحوكمة، في منصة واحدة.
          </p>
        </div>
        <p className="relative flex items-center gap-2 text-sm text-brand-200">
          <ShieldCheck className="size-4" /> اتصال مشفّر وصلاحيات مطبقة داخل قاعدة البيانات
        </p>
      </div>

      <div className="flex flex-col justify-center px-6 py-10 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <img src={`${env.base}brand/logo.png`} alt="جمعية البركة لحفظ النعمة" className="mb-8 h-24 w-auto lg:hidden" />
          <h2 className="text-2xl font-bold text-stone-900">تسجيل الدخول</h2>
          <p className="mt-1 text-sm text-stone-500">للفريق المصرح لهم فقط. الحسابات تُنشأ من مدير النظام.</p>

          {!demo ? (
            <form
              className="mt-8 space-y-5"
              onSubmit={(e) => {
                e.preventDefault();
                login.mutate({ email, password });
              }}
            >
              <Field label="البريد الإلكتروني">
                {(a) => <Input {...a} type="email" dir="ltr" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />}
              </Field>
              <Field label="كلمة المرور">
                {(a) => (
                  <div className="relative">
                    <Input
                      {...a}
                      type={show ? 'text' : 'password'}
                      dir="ltr"
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pe-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShow(!show)}
                      className="absolute end-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                      aria-label={show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                    >
                      {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                )}
              </Field>
              {error ? (
                <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
                  {error}
                </p>
              ) : null}
              <Button type="submit" size="lg" className="w-full" loading={login.isPending}>
                <LogIn className="size-4" /> دخول
              </Button>
              <button
                type="button"
                onClick={() => {
                  setResetEmail(email);
                  setResetOpen(true);
                }}
                className="w-full text-center text-sm text-brand-700 hover:underline"
              >
                نسيت كلمة المرور؟
              </button>
            </form>
          ) : (
            <div className="mt-8">
              <p className="mb-3 rounded-xl bg-accent-50 px-3 py-2 text-sm text-accent-900">
                وضع العرض التجريبي: اختر دورًا لتجربة النظام بصلاحياته.
              </p>
              <ul className="space-y-2">
                {DEMO_ACCOUNTS.map((a) => (
                  <li key={a.email}>
                    <button
                      type="button"
                      disabled={login.isPending}
                      onClick={() => login.mutate({ email: a.email, password: 'demo' })}
                      className="group flex w-full items-center justify-between gap-3 rounded-xl border border-sand-200 bg-white px-4 py-3 text-start transition-colors hover:border-brand-400 hover:bg-brand-50"
                    >
                      <span>
                        <span className="block text-sm font-semibold text-stone-800">{ROLES[a.role].label}</span>
                        <span className="block text-xs text-stone-500">{ROLES[a.role].description}</span>
                      </span>
                      <ArrowLeft className="size-4 text-stone-300 group-hover:text-brand-600" />
                    </button>
                  </li>
                ))}
              </ul>
              {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
            </div>
          )}
          <p className="mt-10 text-center text-xs text-stone-400">جمعية البركة لحفظ النعمة · محافظة بيش</p>
        </div>
      </div>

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
