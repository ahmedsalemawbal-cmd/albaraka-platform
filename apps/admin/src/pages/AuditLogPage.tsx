import { AUDIT_ACTION, ENTITY_LABELS, formatDateTime, type Filter } from '@albaraka/shared';
import { Badge, Card, Dialog, EmptyState, Input, Pagination, Select, Skeleton, Table, TBody, Td, Th, THead, Tr } from '@albaraka/ui';
import { useQuery } from '@tanstack/react-query';
import { History } from 'lucide-react';
import { useState } from 'react';
import { useProfilesMap } from '@/components/AuditTrail';
import { PageHeader } from '@/components/PageHeader';
import { RelationSelect } from '@/components/RelationSelect';
import { data } from '@/lib/data';
import { useDocumentTitle } from '@/lib/hooks';
import { rel } from '@/resources/helpers';
import type { Row } from '@/resources/types';

const PAGE = 30;
const HIDDEN = new Set(['id', 'created_at', 'updated_at', 'created_by', 'updated_by']);

function show(v: unknown): string {
  if (v == null || v === '') return '—';
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

export function AuditLogPage() {
  useDocumentTitle('سجل العمليات');
  const profiles = useProfilesMap();
  const [table, setTable] = useState('');
  const [action, setAction] = useState('');
  const [actor, setActor] = useState<string | null>(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Row | null>(null);

  const filters: Filter[] = [];
  if (table) filters.push({ column: 'table_name', op: 'eq', value: table });
  if (action) filters.push({ column: 'action', op: 'eq', value: action });
  if (actor) filters.push({ column: 'actor_id', op: 'eq', value: actor });
  if (from) filters.push({ column: 'occurred_at', op: 'gte', value: `${from}T00:00:00+03:00` });
  if (to) filters.push({ column: 'occurred_at', op: 'lte', value: `${to}T23:59:59+03:00` });

  const log = useQuery({
    queryKey: ['audit-page', filters, page],
    queryFn: () => data().list<Row>({ resource: 'audit_log', filters, sort: [{ column: 'occurred_at', ascending: false }], page, pageSize: PAGE }),
    placeholderData: (p) => p,
  });

  const changed = selected
    ? ((selected.changed_fields as string[] | null) ??
        Object.keys((selected.new_data ?? selected.old_data ?? {}) as object)).filter((k) => !HIDDEN.has(k))
    : [];

  return (
    <div>
      <PageHeader
        title="سجل العمليات"
        description="كل إضافة وتعديل وحذف في النظام مع الفاعل والوقت والقيم قبل وبعد. السجل غير قابل للتعديل أو الحذف."
        icon={History}
      />
      <Card className="overflow-hidden">
        <div className="flex flex-wrap gap-2 border-b border-sand-100 p-4">
          <div className="w-full sm:w-52">
            <Select value={table} onChange={(e) => { setTable(e.target.value); setPage(1); }} aria-label="الجدول">
              <option value="">كل الجداول</option>
              {Object.entries(ENTITY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          </div>
          <div className="w-full sm:w-40">
            <Select value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }} aria-label="العملية">
              <option value="">كل العمليات</option>
              {Object.entries(AUDIT_ACTION).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="w-full sm:w-56">
            <RelationSelect spec={rel.profile} value={actor} onChange={(v) => { setActor(v); setPage(1); }} placeholder="كل المستخدمين" />
          </div>
          <Input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} aria-label="من" className="w-full sm:w-40" />
          <Input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} aria-label="إلى" className="w-full sm:w-40" />
        </div>
        {log.isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : !log.data?.rows.length ? (
          <EmptyState title="لا توجد عمليات مطابقة" />
        ) : (
          <Table>
            <THead>
              <Tr>
                <Th>الوقت</Th>
                <Th>المستخدم</Th>
                <Th>العملية</Th>
                <Th>الجدول</Th>
                <Th className="hidden lg:table-cell">الحقول المتغيرة</Th>
              </Tr>
            </THead>
            <TBody>
              {log.data.rows.map((r) => {
                const a = String(r.action);
                return (
                  <Tr key={String(r.id)} onClick={() => setSelected(r)} className="cursor-pointer hover:bg-brand-50/40">
                    <Td className="whitespace-nowrap text-xs">{formatDateTime(r.occurred_at as string)}</Td>
                    <Td className="font-medium text-stone-800">{profiles.data?.get(String(r.actor_id)) ?? 'النظام / الموقع'}</Td>
                    <Td>
                      <Badge tone={AUDIT_ACTION[a]?.tone ?? 'neutral'}>{AUDIT_ACTION[a]?.label ?? a}</Badge>
                    </Td>
                    <Td>{ENTITY_LABELS[String(r.table_name)] ?? String(r.table_name)}</Td>
                    <Td className="hidden max-w-xs truncate text-xs text-stone-500 lg:table-cell">
                      {((r.changed_fields as string[] | null) ?? []).join('، ') || '—'}
                    </Td>
                  </Tr>
                );
              })}
            </TBody>
          </Table>
        )}
        {log.data && log.data.total > PAGE ? (
          <div className="border-t border-sand-100">
            <Pagination page={page} pageSize={PAGE} total={log.data.total} onPageChange={setPage} />
          </div>
        ) : null}
      </Card>

      <Dialog
        open={Boolean(selected)}
        onOpenChange={(o) => !o && setSelected(null)}
        title="تفاصيل العملية"
        description={selected ? `${formatDateTime(selected.occurred_at as string)} · ${ENTITY_LABELS[String(selected.table_name)] ?? ''}` : undefined}
        size="xl"
      >
        {selected ? (
          <div className="overflow-hidden rounded-xl border border-sand-200">
            <Table className="text-xs">
              <THead>
                <Tr>
                  <Th>الحقل</Th>
                  <Th>قبل</Th>
                  <Th>بعد</Th>
                </Tr>
              </THead>
              <TBody>
                {changed.map((k) => (
                  <Tr key={k}>
                    <Td className="font-mono text-stone-500">{k}</Td>
                    <Td className="max-w-xs break-words text-red-700">{show((selected.old_data as Row | null)?.[k])}</Td>
                    <Td className="max-w-xs break-words text-brand-800">{show((selected.new_data as Row | null)?.[k])}</Td>
                  </Tr>
                ))}
              </TBody>
            </Table>
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}
