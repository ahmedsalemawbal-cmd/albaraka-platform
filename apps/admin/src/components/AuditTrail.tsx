import { AUDIT_ACTION, formatDateTime, formatRelative } from '@albaraka/shared';
import { Badge, EmptyState, Spinner } from '@albaraka/ui';
import { useQuery } from '@tanstack/react-query';
import { History } from 'lucide-react';
import { data } from '@/lib/data';
import type { Row } from '@/resources/types';

export function useProfilesMap() {
  return useQuery({
    queryKey: ['profiles-map'],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const res = await data().list<Row>({ resource: 'profiles', pageSize: 0 });
      return new Map(res.rows.map((p) => [String(p.id), String(p.full_name ?? p.email ?? '')]));
    },
  });
}

/** تاريخ تعديلات السجل من سجل العمليات */
export function AuditTrail({ table, recordId, labels }: { table: string; recordId: string; labels: Record<string, string> }) {
  const profiles = useProfilesMap();
  const log = useQuery({
    queryKey: ['audit', table, recordId],
    queryFn: () =>
      data().list<Row>({
        resource: 'audit_log',
        filters: [
          { column: 'table_name', op: 'eq', value: table },
          { column: 'record_id', op: 'eq', value: recordId },
        ],
        sort: [{ column: 'occurred_at', ascending: false }],
        pageSize: 30,
      }),
  });

  if (log.isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Spinner />
      </div>
    );
  }
  const rows = log.data?.rows ?? [];
  if (!rows.length) return <EmptyState icon={<History className="size-7" />} title="لا يوجد سجل تعديلات" />;

  return (
    <ol className="relative space-y-5 border-s-2 border-sand-200 ps-6">
      {rows.map((r) => {
        const action = String(r.action);
        const fields = ((r.changed_fields as string[] | null) ?? []).map((f) => labels[f] ?? f);
        return (
          <li key={String(r.id)} className="relative">
            <span className="absolute -start-[1.95rem] top-1 size-3.5 rounded-full border-2 border-white bg-brand-600 ring-2 ring-brand-100" />
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Badge tone={AUDIT_ACTION[action]?.tone ?? 'neutral'}>{AUDIT_ACTION[action]?.label ?? action}</Badge>
              <span className="font-medium text-stone-800">{profiles.data?.get(String(r.actor_id)) ?? 'النظام'}</span>
              <span className="text-stone-400" title={formatDateTime(r.occurred_at as string)}>
                {formatRelative(r.occurred_at as string)}
              </span>
            </div>
            {fields.length ? <p className="mt-1 text-sm text-stone-500">الحقول: {fields.join('، ')}</p> : null}
          </li>
        );
      })}
    </ol>
  );
}
