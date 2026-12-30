import { MODULES, ROLES, type AppModule, type AppRole } from '@albaraka/shared';
import { Card, cn, Skeleton, Table, TBody, Td, Th, THead, toast, Tr } from '@albaraka/ui';
import { useMutation, useQuery } from '@tanstack/react-query';
import { KeyRound, Lock } from 'lucide-react';
import { useAuth } from '@/auth/AuthContext';
import { PageHeader } from '@/components/PageHeader';
import { data } from '@/lib/data';
import { useDocumentTitle } from '@/lib/hooks';

type Perm = { role: AppRole; module: AppModule; can_read: boolean; can_create: boolean; can_update: boolean; can_delete: boolean };
const ACTIONS = [
  ['can_read', 'ق', 'قراءة'],
  ['can_create', 'إ', 'إضافة'],
  ['can_update', 'ت', 'تعديل'],
  ['can_delete', 'ح', 'حذف'],
] as const;
const EDITABLE_ROLES = (Object.keys(ROLES) as AppRole[]).filter((r) => r !== 'admin');

export function PermissionsPage() {
  useDocumentTitle('مصفوفة الصلاحيات');
  const { hasRole } = useAuth();
  const editable = hasRole('admin');

  const perms = useQuery({
    queryKey: ['role-permissions'],
    queryFn: () => data().list<Perm>({ resource: 'role_permissions', pageSize: 0 }),
  });

  const toggle = useMutation({
    mutationFn: (p: Perm) => data().upsert('role_permissions', p as unknown as Record<string, unknown>, 'role,module'),
    onSuccess: () => toast.success('تم تحديث الصلاحية'),
  });

  const find = (role: AppRole, module: AppModule): Perm =>
    perms.data?.rows.find((p) => p.role === role && p.module === module) ?? {
      role,
      module,
      can_read: false,
      can_create: false,
      can_update: false,
      can_delete: false,
    };

  return (
    <div>
      <PageHeader
        title="مصفوفة الصلاحيات"
        description="ماذا يستطيع كل دور في كل وحدة. التطبيق الفعلي داخل قاعدة البيانات نفسها، فلا يمكن تجاوزه من الواجهة."
        icon={KeyRound}
      />
      <div className="mb-4 flex flex-wrap items-center gap-4 text-xs text-stone-600">
        {ACTIONS.map(([, short, label]) => (
          <span key={short} className="inline-flex items-center gap-1.5">
            <span className="flex size-5 items-center justify-center rounded-md bg-brand-700 font-bold text-white">{short}</span> {label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5 text-stone-500">
          <Lock className="size-3.5" /> مدير النظام يملك كل الصلاحيات دائمًا{editable ? '' : '، والتعديل متاح له فقط'}
        </span>
      </div>
      <Card className="overflow-hidden">
        {perms.isLoading ? (
          <Skeleton className="m-4 h-96" />
        ) : (
          <Table className="text-xs">
            <THead>
              <Tr>
                <Th className="sticky start-0 z-10 bg-sand-50">الوحدة</Th>
                {EDITABLE_ROLES.map((r) => (
                  <Th key={r} className="text-center">
                    {ROLES[r].label}
                  </Th>
                ))}
              </Tr>
            </THead>
            <TBody>
              {(Object.keys(MODULES) as AppModule[]).map((module) => (
                <Tr key={module}>
                  <Td className="sticky start-0 z-10 bg-white font-semibold text-stone-800">{MODULES[module].label}</Td>
                  {EDITABLE_ROLES.map((role) => {
                    const p = find(role, module);
                    return (
                      <Td key={role} className="text-center">
                        <div className="inline-flex gap-1">
                          {ACTIONS.map(([key, short, label]) => {
                            const on = p[key];
                            return (
                              <button
                                key={key}
                                type="button"
                                disabled={!editable || toggle.isPending}
                                title={`${label} · ${ROLES[role].label} · ${MODULES[module].label}`}
                                aria-label={`${label} ${MODULES[module].label} لدور ${ROLES[role].label}`}
                                aria-pressed={on}
                                onClick={() => toggle.mutate({ ...p, [key]: !on })}
                                className={cn(
                                  'flex size-6 items-center justify-center rounded-md text-[11px] font-bold transition-colors disabled:cursor-default',
                                  on ? 'bg-brand-700 text-white' : 'bg-stone-100 text-stone-400',
                                  editable && 'hover:ring-2 hover:ring-brand-300',
                                )}
                              >
                                {short}
                              </button>
                            );
                          })}
                        </div>
                      </Td>
                    );
                  })}
                </Tr>
              ))}
            </TBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
