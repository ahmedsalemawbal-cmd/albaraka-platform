import {
  AUDIT_ACTION,
  ENTITY_LABELS,
  formatDate,
  formatHijri,
  formatInteger,
  formatMoney,
  formatNumber,
  formatRelative,
  PRIORITY,
} from '@albaraka/shared';
import { Badge, Card, CardBody, CardHeader, EmptyState, ProgressBar, Skeleton } from '@albaraka/ui';
import { useQuery } from '@tanstack/react-query';
import {
  CalendarClock,
  ClipboardList,
  Clock,
  FileSignature,
  Handshake,
  HeartHandshake,
  Leaf,
  PackageCheck,
  ShieldCheck,
  Sprout,
  TrendingDown,
  TrendingUp,
  Truck,
  Users,
  Wheat,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useAuth } from '@/auth/AuthContext';
import { useProfilesMap } from '@/components/AuditTrail';
import { MonthlyAreaChart, MonthlyBarChart } from '@/components/charts';
import { StatCard } from '@/components/StatCard';
import { StatusBadge } from '@/components/StatusBadge';
import { useDashboardSummary } from '@/layout/AppShell';
import { data } from '@/lib/data';
import { useDocumentTitle } from '@/lib/hooks';
import { RESOURCE_BY_TABLE } from '@/resources/registry';
import type { Row } from '@/resources/types';

type Section = Record<string, number> | undefined;

function MiniList({ title, to, children, empty }: { title: string; to: string; children: ReactNode; empty?: boolean }) {
  return (
    <Card className="flex flex-col">
      <CardHeader
        title={title}
        actions={
          <Link to={to} className="text-xs font-medium text-brand-700 hover:underline">
            عرض الكل
          </Link>
        }
      />
      <div className="flex-1">{empty ? <EmptyState title="لا يوجد شيء هنا الآن" className="py-8" /> : children}</div>
    </Card>
  );
}

function useList(resource: string, enabled: boolean, params: Omit<Parameters<ReturnType<typeof data>['list']>[0], 'resource'>) {
  return useQuery({
    queryKey: ['dash-list', resource, params],
    enabled,
    queryFn: () => data().list<Row>({ resource: resource as never, ...params }),
  });
}

export function DashboardPage() {
  useDocumentTitle('لوحة المؤشرات');
  const { access, can, session } = useAuth();
  const summary = useDashboardSummary();
  const series = useQuery({
    queryKey: ['dashboard-series'],
    queryFn: () => data().rpc<Record<string, number | string | null>[]>('dashboard_series', { p_months: 12 }),
    staleTime: 5 * 60_000,
  });
  const profiles = useProfilesMap();

  const s = summary.data ?? {};
  const food = s.food as Section;
  const fin = s.finance as Section;
  const vol = s.volunteers as Section;
  const ben = s.beneficiaries as Section;
  const ini = s.initiatives as Section;
  const par = s.partners as Section;
  const gov = s.governance as Section;
  const tasks = s.tasks as Section;

  const today = new Date();
  const todayIso = new Date(Date.now() + 3 * 3600_000).toISOString().slice(0, 10);

  const deadlines = useList('v_compliance_deadlines', can('governance', 'read'), {
    filters: [{ column: 'status', op: 'eq', value: 'pending' }],
    sort: [{ column: 'due_date', ascending: true }],
    pageSize: 5,
  });
  const myTasks = useList('v_tasks', Boolean(session), {
    filters: [
      { column: 'assignee_id', op: 'eq', value: session?.userId ?? '' },
      { column: 'status', op: 'in', value: ['todo', 'in_progress'] },
    ],
    sort: [{ column: 'due_date', ascending: true }],
    pageSize: 5,
  });
  const expiring = useList('v_partner_agreements', can('partners', 'read'), {
    filters: [
      { column: 'effective_status', op: 'eq', value: 'active' },
      { column: 'days_to_expiry', op: 'lte', value: 45 },
    ],
    sort: [{ column: 'end_date', ascending: true }],
    pageSize: 5,
  });
  const awaiting = useList('v_food_receipts', can('food', 'read'), {
    filters: [{ column: 'status', op: 'in', value: ['received', 'sorted'] }],
    sort: [{ column: 'received_at', ascending: false }],
    pageSize: 5,
  });
  const activity = useList('audit_log', can('audit', 'read'), { sort: [{ column: 'occurred_at', ascending: false }], pageSize: 8 });

  const cards: ReactNode[] = [];
  if (food) {
    cards.push(
      <StatCard key="meals" icon={Wheat} label="وجبات محفوظة هذا الشهر" value={formatInteger(food.meals_saved_month)} hint={`الإجمالي: ${formatInteger(food.meals_saved_total)} وجبة`} to="/food-receipts" />,
      <StatCard key="dist" icon={Truck} tone="accent" label="وجبات موزعة هذا الشهر" value={formatInteger(food.meals_distributed_month)} hint={`${formatInteger(food.distributions_month)} عملية توزيع`} to="/food-distributions" />,
      <StatCard key="kg" icon={Leaf} label="كجم أُنقذت من الهدر" value={formatNumber(food.kg_month)} hint="هذا الشهر" />,
      <StatCard key="await" icon={PackageCheck} tone={food.awaiting_distribution ? 'accent' : 'stone'} label="بانتظار التوزيع" value={formatInteger(food.awaiting_distribution)} hint="عمليات استلام لم توزع بعد" to="/food-receipts?tab=pending" />,
    );
  }
  if (ben) cards.push(<StatCard key="ben" icon={HeartHandshake} label="أسر مستفيدة" value={formatInteger(ben.families)} hint={`${formatInteger(ben.individuals)} فرد · ${formatInteger(ben.benefits_month)} استفادة هذا الشهر`} to="/beneficiaries" />);
  if (vol) cards.push(<StatCard key="vol" icon={Users} tone="sky" label="متطوعون نشطون" value={formatInteger(vol.active)} hint={vol.pending ? `${formatInteger(vol.pending)} طلب بانتظار الاعتماد` : `${formatNumber(vol.hours_month)} ساعة هذا الشهر`} to={vol.pending ? '/volunteers?tab=pending' : '/volunteers'} />);
  if (fin) {
    cards.push(
      <StatCard key="rev" icon={TrendingUp} label="إيرادات الشهر" value={formatMoney(fin.revenue_month)} hint={`منذ بداية العام: ${formatMoney(fin.revenue_year)}`} to="/revenues" />,
      <StatCard key="exp" icon={TrendingDown} tone="accent" label="مصروفات الشهر المعتمدة" value={formatMoney(fin.expense_month)} hint={fin.pending_expenses ? `${formatInteger(fin.pending_expenses)} مصروف بانتظار الاعتماد` : `منذ بداية العام: ${formatMoney(fin.expense_year)}`} to={fin.pending_expenses ? '/expenses?tab=pending' : '/expenses'} />,
    );
  }
  if (ini) cards.push(<StatCard key="ini" icon={Sprout} label="مبادرات نشطة" value={formatInteger(ini.active)} hint={`${formatInteger(ini.planned)} مخطط لها · ${formatInteger(ini.completed)} مكتملة`} to="/initiatives" />);
  if (par) cards.push(<StatCard key="par" icon={Handshake} tone="sky" label="شركاء نشطون" value={formatInteger(par.active)} hint={par.agreements_expiring ? `${formatInteger(par.agreements_expiring)} اتفاقية تنتهي خلال 30 يومًا` : `${formatInteger(par.agreements_active)} اتفاقية سارية`} to="/partners" />);
  if (gov) {
    cards.push(
      <StatCard key="dl" icon={CalendarClock} tone={gov.deadlines_late ? 'accent' : 'brand'} label="مواعيد نظامية قادمة" value={formatInteger(gov.deadlines_upcoming)} hint={gov.deadlines_late ? `${formatInteger(gov.deadlines_late)} موعد متأخر` : 'خلال 30 يومًا'} to="/deadlines" />,
      <StatCard key="ind" icon={ShieldCheck} label="مؤشرات الحوكمة المستوفاة" value={`${formatInteger(gov.indicators_met)} / ${formatInteger(gov.indicators_total)}`} hint={`${formatInteger(gov.decisions_open)} قرار قيد التنفيذ`} to="/indicators" />,
    );
  }
  if (tasks) cards.push(<StatCard key="tasks" icon={ClipboardList} tone="stone" label="مهامي المفتوحة" value={formatInteger(tasks.mine_open)} hint={tasks.mine_overdue ? `${formatInteger(tasks.mine_overdue)} متأخرة` : 'لا توجد مهام متأخرة'} to="/tasks" />);

  const chartData = (series.data ?? []).map((m) => ({ ...m }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-stone-500">
            {formatDate(today)} · {formatHijri(today)}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-stone-900">مرحبًا، {access?.profile?.full_name?.split(' ')[0] ?? ''}</h1>
          <p className="mt-1 text-sm text-stone-500">هذه نظرة سريعة على أداء الجمعية اليوم.</p>
        </div>
      </div>

      {summary.isLoading ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">{cards}</div>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        {food ? (
          <Card>
            <CardHeader title="حفظ النعمة خلال 12 شهرًا" description="الوجبات المحفوظة مقابل الموزعة" />
            <CardBody>
              {series.isLoading ? (
                <Skeleton className="h-64 w-full" />
              ) : (
                <MonthlyAreaChart
                  data={chartData}
                  series={[
                    { key: 'meals_saved', label: 'وجبات محفوظة', color: '#105c33' },
                    { key: 'meals_distributed', label: 'وجبات موزعة', color: '#e8932f' },
                  ]}
                />
              )}
            </CardBody>
          </Card>
        ) : null}
        {fin ? (
          <Card>
            <CardHeader title="الإيرادات والمصروفات" description="آخر 12 شهرًا (المصروفات المعتمدة)" />
            <CardBody>
              {series.isLoading ? (
                <Skeleton className="h-64 w-full" />
              ) : (
                <MonthlyBarChart
                  data={chartData}
                  series={[
                    { key: 'revenue', label: 'الإيرادات', color: '#105c33', format: (v) => formatMoney(v) },
                    { key: 'expense', label: 'المصروفات', color: '#e8932f', format: (v) => formatMoney(v) },
                  ]}
                />
              )}
            </CardBody>
          </Card>
        ) : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <MiniList title="مهامي" to="/tasks" empty={!myTasks.isLoading && !myTasks.data?.rows.length}>
          <ul className="divide-y divide-sand-100">
            {myTasks.data?.rows.map((t) => (
              <li key={String(t.id)}>
                <Link to={`/tasks/${String(t.id)}`} className="flex items-center gap-3 px-5 py-3 hover:bg-sand-50">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-stone-800">{String(t.title)}</span>
                    <span className={`text-xs ${t.is_overdue ? 'font-medium text-red-600' : 'text-stone-500'}`}>
                      {t.due_date ? `الاستحقاق ${formatDate(t.due_date as string)}` : 'بدون موعد'}
                    </span>
                  </span>
                  <StatusBadge map={PRIORITY} value={t.priority} />
                </Link>
              </li>
            ))}
          </ul>
        </MiniList>

        {can('governance', 'read') ? (
          <MiniList title="المواعيد النظامية القادمة" to="/deadlines" empty={!deadlines.isLoading && !deadlines.data?.rows.length}>
            <ul className="divide-y divide-sand-100">
              {deadlines.data?.rows.map((d) => {
                const days = Number(d.days_left);
                return (
                  <li key={String(d.id)}>
                    <Link to={`/deadlines/${String(d.id)}`} className="flex items-center gap-3 px-5 py-3 hover:bg-sand-50">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-stone-800">{String(d.title)}</span>
                        <span className="text-xs text-stone-500">{formatDate(d.due_date as string)}</span>
                      </span>
                      <Badge tone={days < 0 ? 'danger' : days <= 7 ? 'warning' : 'neutral'}>
                        {days < 0 ? `متأخر ${Math.abs(days)} يوم` : days === 0 ? 'اليوم' : `بعد ${days} يوم`}
                      </Badge>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </MiniList>
        ) : null}

        {can('food', 'read') ? (
          <MiniList title="بانتظار التوزيع" to="/food-receipts?tab=pending" empty={!awaiting.isLoading && !awaiting.data?.rows.length}>
            <ul className="divide-y divide-sand-100">
              {awaiting.data?.rows.map((r) => (
                <li key={String(r.id)}>
                  <Link to={`/food-receipts/${String(r.id)}`} className="flex items-center gap-3 px-5 py-3 hover:bg-sand-50">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-stone-800">{String(r.source_display ?? '')}</span>
                      <span className="text-xs text-stone-500">
                        {String(r.receipt_no)} · {formatRelative(r.received_at as string)}
                      </span>
                    </span>
                    <span className="text-sm font-semibold tabular-nums text-brand-700">{formatInteger(r.estimated_meals as number)} وجبة</span>
                  </Link>
                </li>
              ))}
            </ul>
          </MiniList>
        ) : null}

        {can('partners', 'read') ? (
          <MiniList title="اتفاقيات تقترب من الانتهاء" to="/agreements?tab=expiring" empty={!expiring.isLoading && !expiring.data?.rows.length}>
            <ul className="divide-y divide-sand-100">
              {expiring.data?.rows.map((a) => (
                <li key={String(a.id)}>
                  <Link to={`/agreements/${String(a.id)}`} className="flex items-center gap-3 px-5 py-3 hover:bg-sand-50">
                    <FileSignature className="size-4 shrink-0 text-stone-400" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-stone-800">{String(a.title)}</span>
                      <span className="text-xs text-stone-500">{String(a.partner_name)}</span>
                    </span>
                    <Badge tone="warning">{String(a.days_to_expiry)} يوم</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          </MiniList>
        ) : null}

        {gov ? (
          <Card>
            <CardHeader title="جاهزية الحوكمة" description={`مؤشرات عام ${todayIso.slice(0, 4)}`} />
            <CardBody className="space-y-4">
              <div>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span className="text-stone-600">المؤشرات المستوفاة</span>
                  <span className="font-semibold tabular-nums">
                    {formatInteger(gov.indicators_met)} من {formatInteger(gov.indicators_total)}
                  </span>
                </div>
                <ProgressBar value={gov.indicators_total ? ((gov.indicators_met ?? 0) / gov.indicators_total) * 100 : 0} />
              </div>
              <dl className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-sand-50 p-3">
                  <dt className="text-xs text-stone-500">قرارات مفتوحة</dt>
                  <dd className="mt-1 text-lg font-bold">{formatInteger(gov.decisions_open)}</dd>
                </div>
                <div className="rounded-xl bg-sand-50 p-3">
                  <dt className="text-xs text-stone-500">مواعيد متأخرة</dt>
                  <dd className={`mt-1 text-lg font-bold ${gov.deadlines_late ? 'text-red-600' : ''}`}>{formatInteger(gov.deadlines_late)}</dd>
                </div>
                <div className="rounded-xl bg-sand-50 p-3">
                  <dt className="text-xs text-stone-500">سياسات للمراجعة</dt>
                  <dd className="mt-1 text-lg font-bold">{formatInteger(gov.policies_review_due)}</dd>
                </div>
              </dl>
            </CardBody>
          </Card>
        ) : null}

        {can('audit', 'read') ? (
          <MiniList title="آخر العمليات" to="/audit" empty={!activity.isLoading && !activity.data?.rows.length}>
            <ul className="divide-y divide-sand-100">
              {activity.data?.rows.map((a) => {
                const resource = RESOURCE_BY_TABLE.get(String(a.table_name));
                const action = String(a.action);
                const content = (
                  <>
                    <Clock className="size-4 shrink-0 text-stone-300" aria-hidden />
                    <span className="min-w-0 flex-1 text-sm">
                      <span className="font-medium text-stone-800">{profiles.data?.get(String(a.actor_id)) ?? 'النظام'}</span>{' '}
                      <span className="text-stone-500">{AUDIT_ACTION[action]?.label ?? action}</span>{' '}
                      <span className="text-stone-700">{ENTITY_LABELS[String(a.table_name)] ?? String(a.table_name)}</span>
                      <span className="block text-xs text-stone-400">{formatRelative(a.occurred_at as string)}</span>
                    </span>
                  </>
                );
                return (
                  <li key={String(a.id)}>
                    {resource && action !== 'DELETE' ? (
                      <Link to={`/${resource.key}/${String(a.record_id)}`} className="flex items-center gap-3 px-5 py-2.5 hover:bg-sand-50">
                        {content}
                      </Link>
                    ) : (
                      <div className="flex items-center gap-3 px-5 py-2.5">{content}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </MiniList>
        ) : null}
      </div>
    </div>
  );
}
