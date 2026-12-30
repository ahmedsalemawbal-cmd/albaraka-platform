import type { EmailLinkType } from '@albaraka/shared';
import { Button, Card, CardBody, Field, Input, Spinner, toast } from '@albaraka/ui';
import { useMutation } from '@tanstack/react-query';
import { KeyRound } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { env } from '@/env';
import { data } from '@/lib/data';

/** تُفتح من رابط الدعوة أو استعادة كلمة المرور المرسل بالبريد */
const LINK_TYPES: EmailLinkType[] = ['invite', 'recovery', 'magiclink', 'email'];

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const tokenHash = params.get('token_hash');
  const type = params.get('type') as EmailLinkType | null;
  const isInvite = type === 'invite';
  // رابط البريد يحمل token_hash: نتحقق منه مرة واحدة لإنشاء الجلسة قبل تعيين كلمة المرور
  const [link, setLink] = useState<'none' | 'checking' | 'ok' | 'failed'>(tokenHash ? 'checking' : 'none');
  const [linkError, setLinkError] = useState('');
  const verified = useRef(false);
  useEffect(() => {
    if (!tokenHash || verified.current) return;
    verified.current = true;
    if (!type || !LINK_TYPES.includes(type)) {
      setLink('failed');
      setLinkError('الرابط غير صالح');
      return;
    }
    data()
      .auth.verifyEmailLink(tokenHash, type)
      .then(() => setLink('ok'))
      .catch((e: unknown) => {
        setLink('failed');
        setLinkError(e instanceof Error ? e.message : 'انتهت صلاحية الرابط');
      });
  }, [tokenHash, type]);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const error = password && password.length < 10 ? 'استخدم 10 أحرف على الأقل' : confirm && confirm !== password ? 'كلمتا المرور غير متطابقتين' : undefined;

  const save = useMutation({
    mutationFn: () => data().auth.updatePassword(password),
    onSuccess: () => {
      toast.success('تم تعيين كلمة المرور');
      void navigate('/');
    },
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-sand-50 px-4">
      <Card className="w-full max-w-md">
        <CardBody className="space-y-5 p-8">
          <img src={`${env.base}brand/logo.png`} alt="جمعية البركة لحفظ النعمة" className="mx-auto h-20" />
          <div className="text-center">
            <h1 className="text-xl font-bold text-stone-900">{isInvite ? 'مرحبًا بك في نظام الجمعية' : 'تعيين كلمة المرور'}</h1>
            <p className="mt-1 text-sm text-stone-500">
              {isInvite ? 'اختر كلمة مرور لحسابك لتكمل التفعيل.' : 'اختر كلمة مرور قوية لا تقل عن 10 أحرف.'}
            </p>
          </div>
          {link === 'checking' ? (
            <div className="flex items-center justify-center gap-3 py-6 text-sm text-stone-600">
              <Spinner /> جاري التحقق من الرابط...
            </div>
          ) : link === 'failed' ? (
            <div className="space-y-4 text-center">
              <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                {linkError}. اطلب رابطًا جديدًا من صفحة الدخول (نسيت كلمة المرور) أو من مدير النظام.
              </p>
              <Link to="/" className="text-sm font-semibold text-brand-700 underline underline-offset-4">
                الذهاب لصفحة الدخول
              </Link>
            </div>
          ) : (
          <>
          <Field label="كلمة المرور الجديدة" error={error}>
            {(a) => <Input {...a} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
          </Field>
          <Field label="تأكيد كلمة المرور">
            {(a) => <Input {...a} type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />}
          </Field>
          <Button className="w-full" size="lg" onClick={() => save.mutate()} loading={save.isPending} disabled={!password || Boolean(error) || confirm !== password}>
            <KeyRound className="size-4" /> حفظ والدخول
          </Button>
          </>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
