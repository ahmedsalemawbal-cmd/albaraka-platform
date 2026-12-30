import { Button, Card, CardBody, CardHeader, Field, Input, Skeleton, Textarea, toast } from '@albaraka/ui';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Save, Settings } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '@/auth/AuthContext';
import { PageHeader } from '@/components/PageHeader';
import { data } from '@/lib/data';
import { useDocumentTitle } from '@/lib/hooks';

type FieldSpec = { key: string; label: string; type?: 'text' | 'textarea' | 'number' | 'ltr'; hint?: string };
type Group = { key: string; title: string; description: string; isPublic: boolean; fields: FieldSpec[] };

const GROUPS: Group[] = [
  {
    key: 'site.identity',
    title: 'هوية الجمعية',
    description: 'الاسم والتعريف الظاهر في الموقع والتقارير.',
    isPublic: true,
    fields: [
      { key: 'name', label: 'اسم الجمعية' },
      { key: 'short_name', label: 'الاسم المختصر' },
      { key: 'tagline', label: 'الشعار النصي' },
      { key: 'license_no', label: 'رقم الترخيص', type: 'ltr' },
      { key: 'city', label: 'المحافظة' },
      { key: 'region', label: 'المنطقة' },
      { key: 'description', label: 'نبذة تعريفية', type: 'textarea' },
    ],
  },
  {
    key: 'site.hero',
    title: 'الواجهة الرئيسية للموقع',
    description: 'العنوان والنص وأزرار الواجهة في أعلى الصفحة الرئيسية.',
    isPublic: true,
    fields: [
      { key: 'title', label: 'العنوان الرئيسي' },
      { key: 'subtitle', label: 'النص التعريفي', type: 'textarea' },
      { key: 'primary_cta', label: 'نص الزر الأساسي', hint: 'يفتح واتساب الجمعية برسالة بلاغ فائض جاهزة، أو صفحة التواصل إن لم يُضبط رقم واتساب.' },
      { key: 'secondary_cta', label: 'نص الزر الثانوي', hint: 'يفتح نموذج تسجيل المتطوعين.' },
    ],
  },
  {
    key: 'site.contact',
    title: 'بيانات التواصل',
    description: 'تظهر في صفحة التواصل وأسفل كل صفحة.',
    isPublic: true,
    fields: [
      { key: 'phone', label: 'الهاتف', type: 'ltr' },
      { key: 'whatsapp', label: 'واتساب (بالصيغة الدولية 9665...)', type: 'ltr', hint: 'يُستخدم لزر «بلّغ عن فائض» في الموقع.' },
      { key: 'email', label: 'البريد الإلكتروني', type: 'ltr' },
      { key: 'working_hours', label: 'أوقات العمل' },
      { key: 'address', label: 'العنوان' },
      { key: 'map_url', label: 'رابط الموقع على الخريطة', type: 'ltr' },
    ],
  },
  {
    key: 'site.social',
    title: 'حسابات التواصل الاجتماعي',
    description: 'روابط كاملة تبدأ بـ https://',
    isPublic: true,
    fields: [
      { key: 'x', label: 'إكس (تويتر)', type: 'ltr' },
      { key: 'instagram', label: 'إنستقرام', type: 'ltr' },
      { key: 'snapchat', label: 'سناب شات', type: 'ltr' },
      { key: 'tiktok', label: 'تيك توك', type: 'ltr' },
      { key: 'youtube', label: 'يوتيوب', type: 'ltr' },
      { key: 'whatsapp_channel', label: 'قناة واتساب', type: 'ltr' },
    ],
  },
  {
    key: 'site.donation',
    title: 'بيانات التبرع',
    description: 'الحساب البنكي الرسمي للجمعية الظاهر في صفحة "ادعمنا".',
    isPublic: true,
    fields: [
      { key: 'bank_name', label: 'اسم البنك' },
      { key: 'account_name', label: 'اسم الحساب' },
      { key: 'iban', label: 'رقم الآيبان', type: 'ltr' },
      { key: 'note', label: 'ملاحظة', type: 'textarea' },
    ],
  },
  {
    key: 'site.stats_baseline',
    title: 'أرقام ما قبل النظام',
    description: 'إنجازات الجمعية قبل بدء استخدام النظام، تُضاف تلقائيًا لأرقام الأثر في الموقع.',
    isPublic: false,
    fields: [
      { key: 'meals_saved', label: 'وجبات محفوظة', type: 'number' },
      { key: 'families', label: 'أسر مستفيدة', type: 'number' },
      { key: 'volunteers', label: 'متطوعون', type: 'number' },
      { key: 'partners', label: 'شركاء', type: 'number' },
      { key: 'kg_saved', label: 'كجم محفوظة', type: 'number' },
    ],
  },
];

function SettingsGroup({ group, initial, canEdit }: { group: Group; initial: Record<string, unknown>; canEdit: boolean }) {
  const [values, setValues] = useState<Record<string, unknown>>(initial);
  useEffect(() => setValues(initial), [initial]);

  const save = useMutation({
    mutationFn: () => {
      const value: Record<string, unknown> = { ...initial };
      for (const f of group.fields) {
        const v = values[f.key];
        value[f.key] = f.type === 'number' ? Number(v ?? 0) || 0 : String(v ?? '').trim();
      }
      return data().upsert('settings', { key: group.key, value, is_public: group.isPublic }, 'key');
    },
    onSuccess: () => toast.success(`تم حفظ ${group.title}`),
  });

  return (
    <Card>
      <CardHeader
        title={group.title}
        description={group.description}
        actions={
          canEdit ? (
            <Button size="sm" onClick={() => save.mutate()} loading={save.isPending}>
              <Save className="size-4" /> حفظ
            </Button>
          ) : null
        }
      />
      <CardBody className="grid gap-4 sm:grid-cols-2">
        {group.fields.map((f) => (
          <Field key={f.key} label={f.label} hint={f.hint} className={f.type === 'textarea' ? 'sm:col-span-2' : undefined}>
            {(a) =>
              f.type === 'textarea' ? (
                <Textarea {...a} rows={3} disabled={!canEdit} value={String(values[f.key] ?? '')} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} />
              ) : (
                <Input
                  {...a}
                  disabled={!canEdit}
                  type={f.type === 'number' ? 'number' : 'text'}
                  dir={f.type === 'ltr' || f.type === 'number' ? 'ltr' : undefined}
                  className={f.type === 'ltr' || f.type === 'number' ? 'text-end' : undefined}
                  value={String(values[f.key] ?? '')}
                  onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                />
              )
            }
          </Field>
        ))}
      </CardBody>
    </Card>
  );
}

export function SettingsPage() {
  useDocumentTitle('الإعدادات');
  const { can } = useAuth();
  const settings = useQuery({
    queryKey: ['settings'],
    queryFn: () => data().list<{ key: string; value: Record<string, unknown> }>({ resource: 'settings', pageSize: 0 }),
  });
  const byKey = new Map((settings.data?.rows ?? []).map((s) => [s.key, s.value ?? {}]));

  return (
    <div>
      <PageHeader title="الإعدادات" description="بيانات الموقع العام والإعدادات العامة للنظام." icon={Settings} />
      {settings.isLoading ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <div className="grid gap-6 xl:grid-cols-2">
          {GROUPS.map((g) => (
            <SettingsGroup key={g.key} group={g} initial={byKey.get(g.key) ?? {}} canEdit={can('settings', 'update')} />
          ))}
        </div>
      )}
    </div>
  );
}
