import { formatRelative, ROLES, type AppRole } from '@albaraka/shared';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Checkbox,
  Dialog,
  EmptyState,
  Field,
  Input,
  Skeleton,
  Table,
  TBody,
  Td,
  Th,
  THead,
  toast,
  Tr,
} from '@albaraka/ui';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Info, Pencil, Power, UserCog, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@/auth/AuthContext';
import { PageHeader } from '@/components/PageHeader';
import { env } from '@/env';
import { data } from '@/lib/data';
import { useDocumentTitle } from '@/lib/hooks';

interface UserRow {
  id: string;
  email: string | null;
  full_name: string;
  phone: string | null;
  job_title: string | null;
  is_active: boolean;
  roles: AppRole[];
  last_sign_in_at: string | null;
}

const ROLE_KEYS = Object.keys(ROLES) as AppRole[];

function RolePicker({ value, onChange, allowAdmin }: { value: AppRole[]; onChange: (v: AppRole[]) => void; allowAdmin: boolean }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {ROLE_KEYS.map((role) => {
        const disabled = role === 'admin' && !allowAdmin;
        const checked = value.includes(role);
        return (
          <label
            key={role}
            className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors ${checked ? 'border-brand-500 bg-brand-50' : 'border-sand-200 hover:border-sand-300'} ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
          >
            <Checkbox
              className="mt-0.5"
              checked={checked}
              disabled={disabled}
              onChange={(e) => onChange(e.target.checked ? [...value, role] : value.filter((r) => r !== role))}
            />
            <span>
              <span className="block text-sm font-semibold text-stone-800">{ROLES[role].label}</span>
              <span className="block text-xs text-stone-500">{ROLES[role].description}</span>
            </span>
          </label>
        );
      })}
    </div>
  );
}

export function UsersPage() {
  useDocumentTitle('المستخدمون');
  const { can, hasRole, session } = useAuth();
  const canManage = can('users', 'update');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [editing, setEditing] = useState<UserRow | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [invite, setInvite] = useState({ email: '', full_name: '', phone: '', job_title: '' });
  const [inviteRoles, setInviteRoles] = useState<AppRole[]>(['viewer']);

  const users = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      try {
        const res = await data().invoke<{ users: UserRow[] }>('admin-users', { action: 'list' });
        return { users: res.users, fallback: false };
      } catch {
        // إذا لم تُنشر دالة admin-users بعد، نعرض القائمة من قاعدة البيانات مباشرة
        const res = await data().list<UserRow>({ resource: 'v_users', sort: [{ column: 'full_name', ascending: true }], pageSize: 0 });
        return { users: res.rows.map((u) => ({ ...u, last_sign_in_at: null })), fallback: true };
      }
    },
  });

  const saveRoles = useMutation({
    mutationFn: (payload: { user_id: string; roles: AppRole[] }) => data().invoke('admin-users', { action: 'set_roles', ...payload }),
    onSuccess: () => {
      toast.success('تم تحديث الأدوار');
      setEditing(null);
    },
  });

  const setActive = useMutation({
    mutationFn: (payload: { user_id: string; active: boolean }) => data().invoke('admin-users', { action: 'set_active', ...payload }),
    onSuccess: (_r, v) => toast.success(v.active ? 'تم تفعيل الحساب' : 'تم إيقاف الحساب'),
  });

  const sendInvite = useMutation({
    mutationFn: () =>
      data().invoke('admin-users', {
        action: 'invite',
        ...invite,
        roles: inviteRoles,
        redirect_to: `${window.location.origin}${env.base}${env.router === 'hash' ? '#/' : ''}reset-password`,
      }),
    onSuccess: () => {
      toast.success('أُرسلت الدعوة إلى بريد المستخدم');
      setInviteOpen(false);
      setInvite({ email: '', full_name: '', phone: '', job_title: '' });
      setInviteRoles(['viewer']);
    },
  });

  return (
    <div>
      <PageHeader
        title="المستخدمون"
        description="حسابات فريق الجمعية وأدوارهم. كل دور يحدد الوحدات التي يراها المستخدم وما يستطيع فعله فيها."
        icon={UserCog}
        actions={
          canManage ? (
            <Button onClick={() => setInviteOpen(true)}>
              <UserPlus className="size-4" /> دعوة مستخدم
            </Button>
          ) : null
        }
      />

      {users.data?.fallback ? (
        <div className="mb-4 flex items-start gap-3 rounded-2xl border border-accent-200 bg-accent-50 p-4 text-sm text-accent-900">
          <Info className="mt-0.5 size-4 shrink-0" />
          <p>دالة إدارة المستخدمين (admin-users) غير منشورة بعد، لذلك الدعوة وتعديل الأدوار غير متاحة. راجع دليل النشر لتفعيلها.</p>
        </div>
      ) : null}

      <Card className="overflow-hidden">
        {users.isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : !users.data?.users.length ? (
          <EmptyState title="لا يوجد مستخدمون" />
        ) : (
          <Table>
            <THead>
              <Tr>
                <Th>المستخدم</Th>
                <Th>الأدوار</Th>
                <Th>الحالة</Th>
                <Th className="hidden md:table-cell">آخر دخول</Th>
                {canManage ? <Th className="w-24"><span className="sr-only">إجراءات</span></Th> : null}
              </Tr>
            </THead>
            <TBody>
              {users.data.users.map((u) => (
                <Tr key={u.id}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <Avatar name={u.full_name} />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-stone-900">
                          {u.full_name}
                          {u.id === session?.userId ? <span className="ms-2 text-xs font-normal text-stone-400">(أنت)</span> : null}
                        </p>
                        <p className="truncate text-xs text-stone-500">{u.email}</p>
                        {u.job_title ? <p className="truncate text-xs text-stone-400">{u.job_title}</p> : null}
                      </div>
                    </div>
                  </Td>
                  <Td>
                    <div className="flex flex-wrap gap-1">
                      {u.roles.length ? (
                        u.roles.map((r) => (
                          <Badge key={r} tone={ROLES[r]?.tone ?? 'neutral'}>
                            {ROLES[r]?.label ?? r}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-xs text-stone-400">بدون دور</span>
                      )}
                    </div>
                  </Td>
                  <Td>
                    <Badge tone={u.is_active ? 'success' : 'danger'} dot>
                      {u.is_active ? 'نشط' : 'موقوف'}
                    </Badge>
                  </Td>
                  <Td className="hidden text-xs text-stone-500 md:table-cell">{u.last_sign_in_at ? formatRelative(u.last_sign_in_at) : '—'}</Td>
                  {canManage ? (
                    <Td>
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label="تعديل الأدوار"
                          disabled={users.data.fallback}
                          onClick={() => {
                            setEditing(u);
                            setRoles(u.roles);
                          }}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={u.is_active ? 'إيقاف الحساب' : 'تفعيل الحساب'}
                          disabled={users.data.fallback || u.id === session?.userId}
                          onClick={() => setActive.mutate({ user_id: u.id, active: !u.is_active })}
                        >
                          <Power className={`size-4 ${u.is_active ? 'text-red-600' : 'text-brand-600'}`} />
                        </Button>
                      </div>
                    </Td>
                  ) : null}
                </Tr>
              ))}
            </TBody>
          </Table>
        )}
      </Card>

      <Dialog
        open={Boolean(editing)}
        onOpenChange={(o) => !o && setEditing(null)}
        title={`أدوار ${editing?.full_name ?? ''}`}
        description="يمكن للمستخدم أن يحمل أكثر من دور، وتُجمع صلاحياتها."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditing(null)}>
              إلغاء
            </Button>
            <Button loading={saveRoles.isPending} onClick={() => editing && saveRoles.mutate({ user_id: editing.id, roles })}>
              حفظ الأدوار
            </Button>
          </>
        }
      >
        <RolePicker value={roles} onChange={setRoles} allowAdmin={hasRole('admin')} />
      </Dialog>

      <Dialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        title="دعوة مستخدم جديد"
        description="تصل المستخدم رسالة على بريده لتعيين كلمة المرور والدخول."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setInviteOpen(false)}>
              إلغاء
            </Button>
            <Button
              loading={sendInvite.isPending}
              disabled={!invite.email || !invite.full_name || !inviteRoles.length}
              onClick={() => sendInvite.mutate()}
            >
              إرسال الدعوة
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="الاسم الكامل" required>
              {(a) => <Input {...a} value={invite.full_name} onChange={(e) => setInvite({ ...invite, full_name: e.target.value })} />}
            </Field>
            <Field label="البريد الإلكتروني" required>
              {(a) => <Input {...a} type="email" dir="ltr" value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} />}
            </Field>
            <Field label="الجوال">
              {(a) => <Input {...a} dir="ltr" value={invite.phone} onChange={(e) => setInvite({ ...invite, phone: e.target.value })} />}
            </Field>
            <Field label="المسمى الوظيفي">
              {(a) => <Input {...a} value={invite.job_title} onChange={(e) => setInvite({ ...invite, job_title: e.target.value })} />}
            </Field>
          </div>
          <div>
            <p className="mb-2 text-sm font-medium text-stone-700">الأدوار</p>
            <RolePicker value={inviteRoles} onChange={setInviteRoles} allowAdmin={hasRole('admin')} />
          </div>
        </div>
      </Dialog>
    </div>
  );
}
