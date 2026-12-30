import { ROLES } from '@albaraka/shared';
import { Avatar, Badge, Button, Card, CardBody, CardHeader, Field, Input, toast } from '@albaraka/ui';
import { useMutation } from '@tanstack/react-query';
import { KeyRound, Save, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '@/auth/AuthContext';
import { PageHeader } from '@/components/PageHeader';
import { data } from '@/lib/data';
import { useDocumentTitle } from '@/lib/hooks';

export function ProfilePage() {
  useDocumentTitle('ملفي الشخصي');
  const { access, refresh } = useAuth();
  const profile = access?.profile;
  const [form, setForm] = useState({ full_name: '', phone: '', job_title: '' });
  const [password, setPassword] = useState({ next: '', confirm: '' });

  useEffect(() => {
    if (profile) setForm({ full_name: profile.full_name ?? '', phone: profile.phone ?? '', job_title: profile.job_title ?? '' });
  }, [profile]);

  const save = useMutation({
    mutationFn: () => data().update('profiles', profile!.id, { full_name: form.full_name.trim(), phone: form.phone.trim() || null, job_title: form.job_title.trim() || null }),
    onSuccess: async () => {
      toast.success('تم حفظ بياناتك');
      await refresh();
    },
  });

  const changePassword = useMutation({
    mutationFn: () => data().auth.updatePassword(password.next),
    onSuccess: () => {
      toast.success('تم تغيير كلمة المرور');
      setPassword({ next: '', confirm: '' });
    },
  });

  const passwordError =
    password.next && password.next.length < 8
      ? 'استخدم 8 أحرف على الأقل'
      : password.confirm && password.confirm !== password.next
        ? 'كلمتا المرور غير متطابقتين'
        : undefined;

  return (
    <div className="max-w-3xl">
      <PageHeader title="ملفي الشخصي" icon={UserRound} />
      <div className="space-y-6">
        <Card>
          <CardBody className="flex items-center gap-4">
            <Avatar name={profile?.full_name} className="size-14 text-lg" />
            <div>
              <p className="text-lg font-bold text-stone-900">{profile?.full_name}</p>
              <p className="text-sm text-stone-500">{profile?.email}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                {access?.roles.map((r) => (
                  <Badge key={r} tone={ROLES[r].tone}>
                    {ROLES[r].label}
                  </Badge>
                ))}
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="البيانات الشخصية"
            actions={
              <Button size="sm" onClick={() => save.mutate()} loading={save.isPending} disabled={form.full_name.trim().length < 2}>
                <Save className="size-4" /> حفظ
              </Button>
            }
          />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <Field label="الاسم الكامل" required>
              {(a) => <Input {...a} value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />}
            </Field>
            <Field label="الجوال">
              {(a) => <Input {...a} dir="ltr" className="text-end" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />}
            </Field>
            <Field label="المسمى الوظيفي">
              {(a) => <Input {...a} value={form.job_title} onChange={(e) => setForm({ ...form, job_title: e.target.value })} />}
            </Field>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="تغيير كلمة المرور"
            actions={
              <Button
                size="sm"
                variant="secondary"
                onClick={() => changePassword.mutate()}
                loading={changePassword.isPending}
                disabled={!password.next || Boolean(passwordError) || password.next !== password.confirm || data().mode === 'demo'}
              >
                <KeyRound className="size-4" /> تغيير
              </Button>
            }
          />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <Field label="كلمة المرور الجديدة" error={passwordError}>
              {(a) => <Input {...a} type="password" autoComplete="new-password" value={password.next} onChange={(e) => setPassword({ ...password, next: e.target.value })} />}
            </Field>
            <Field label="تأكيد كلمة المرور">
              {(a) => <Input {...a} type="password" autoComplete="new-password" value={password.confirm} onChange={(e) => setPassword({ ...password, confirm: e.target.value })} />}
            </Field>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
