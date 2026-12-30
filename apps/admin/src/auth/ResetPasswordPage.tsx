import { Button, Card, CardBody, Field, Input, toast } from '@albaraka/ui';
import { useMutation } from '@tanstack/react-query';
import { KeyRound } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { env } from '@/env';
import { data } from '@/lib/data';

/** تُفتح من رابط الدعوة أو استعادة كلمة المرور المرسل بالبريد */
export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const error = password && password.length < 8 ? 'استخدم 8 أحرف على الأقل' : confirm && confirm !== password ? 'كلمتا المرور غير متطابقتين' : undefined;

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
            <h1 className="text-xl font-bold text-stone-900">تعيين كلمة المرور</h1>
            <p className="mt-1 text-sm text-stone-500">اختر كلمة مرور قوية لا تقل عن 8 أحرف.</p>
          </div>
          <Field label="كلمة المرور الجديدة" error={error}>
            {(a) => <Input {...a} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
          </Field>
          <Field label="تأكيد كلمة المرور">
            {(a) => <Input {...a} type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />}
          </Field>
          <Button className="w-full" size="lg" onClick={() => save.mutate()} loading={save.isPending} disabled={!password || Boolean(error) || confirm !== password}>
            <KeyRound className="size-4" /> حفظ والدخول
          </Button>
        </CardBody>
      </Card>
    </div>
  );
}
