import {
  AUDIT_ACTION,
  ENTITY_LABELS,
  FOOD_UNIT,
  formatDate,
  formatHijri,
  formatInteger,
  formatMoney,
  formatNumber,
  formatRelative,
  labelOf,
  PRIORITY,
  RECEIPT_STATUS,
} from '@albaraka/shared';
import { cn, EmptyState, Skeleton } from '@albaraka/ui';
import { useQuery } from '@tanstack/react-query';
import {
  CalendarDays,
  ClipboardList,
  Clock,
  FileText,
  Handshake,
  HeartHandshake,
  House,
  Inbox,
  Leaf,
  MessageSquare,
  PackageCheck,
  ShieldCheck,
  Sprout,
  TrendingDown,
  TrendingUp,
  Truck,
  Users,
  Utensils,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useAuth } from '@/auth/AuthContext';
import { useProfilesMap } from '@/components/AuditTrail';
import { ChartCard, GroupedBars, Legend, MonthTable, SERIES_GREEN, SERIES_ORANGE, SourceSplit, type BarSeries } from '@/components/DashboardViz';
import { StatusBadge } from '@/components/StatusBadge';
import { useDashboardSummary } from '@/layout/AppShell';
import { data } from '@/lib/data';
import { useDocumentTitle } from '@/lib/hooks';
import { RESOURCE_BY_TABLE } from '@/resources/registry';
import type { Row } from '@/resources/types';

type Section = Record<string, number> | undefined;

function useList(resource: string, enabled: boolean, params: Omit<Parameters<ReturnType<typeof data>['list']>[0], 'resource'>) {
  return useQuery({
    queryKey: ['dash-list', resource, params],
    enabled,
    queryFn: () => data().list<Row>({ resource: resource as never, ...params }),
  });
}

/** «يومًا / أيام / يومين» حسب العدد */
function days(n: number) {
  if (n === 1) return 'يوم واحد';
  if (n === 2) return 'يومين';
  if (n >= 3 && n <= 10) return `${n} أيام`;
  return `${n} يومًا`;
}

/** فرق النسبة عن الفترة نفسها من الشهر الماضي؛ الاتجاه بالسهم والإشارة لا باللون وحده */
function Delta({ current, previous, onDark = false }: { current: number | undefined; previous: number | undefined; onDark?: boolean }) {
  if (current == null || !previous) return null;
  const pct = Math.round(((current - previous) / previous) * 100);
  const up = pct >= 0;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12.5px] font-extrabold',
        onDark ? 'bg-white/[0.16] text-white' : up ? 'bg-[#e7f4ec] text-brand-700' : 'bg-peach text-copper',
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      <span dir="ltr">{`${up ? '+' : '−'}${Math.abs(pct)}%`}</span>
    </span>
  );
}

function Kpi({
  label,
  value,
  icon: Icon,
  tone = 'green',
  hero = false,
  foot,
  to,
}: {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  tone?: 'green' | 'orange';
  hero?: boolean;
  foot?: ReactNode;
  to?: string;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className={cn('text-[14px] leading-snug font-bold', hero ? 'text-[#d9e8df]' : 'text-stone-600')}>{label}</span>
        <span
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-xl',
            hero ? 'bg-white/[0.14] text-white' : tone === 'green' ? 'bg-mint text-brand-700' : 'bg-peach text-accent-600',
          )}
        >
          <Icon className="size-[21px]" aria-hidden />
        </span>
      </div>
      <span className={cn('text-[28px] leading-[1.1] font-black sm:text-[36px]', hero ? 'text-white' : 'text-night')}>{value}</span>
      {foot ? <span className={cn('flex flex-wrap items-center gap-1.5 text-[13px] font-semibold', hero ? 'text-[#cfe1d6]' : 'text-stone-500')}>{foot}</span> : null}
    </>
  );
  const className = cn(
    'flex min-w-0 flex-col gap-2.5 rounded-[22px] p-4 transition-[border-color,box-shadow] sm:p-[22px]',
    hero ? 'pat-light bg-brand-700 text-white' : 'border border-line bg-white',
    to && (hero ? 'hover:shadow-lift' : 'hover:border-brand-300 hover:shadow-soft'),
  );
  return to ? (
    <Link to={to} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

function Panel({ title, action, children, className }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn('min-w-0 rounded-[22px] border border-line bg-white py-[22px]', className)}>
      <div className="flex items-center justify-between gap-3 px-5 sm:px-6">
        <h2 className="text-[18px] font-extrabold text-stone-900">{title}</h2>
        {action}
      </div>
      <div className="mt-3.5">{children}</div>
    </section>
  );
}

const viewAll = (to: string) => (
  <Link to={to} className="text-[14px] font-extrabold text-brand-700 transition-colors hover:text-accent-600">
    عرض الكل
  </Link>
);

interface AttentionItem {
  key: string;
  to: string;
  text: string;
  count?: number;
  icon?: LucideIcon;
}

export function DashboardPage() {
  useDocumentTitle('لوحة المؤشرات');
  const { access, can, session } = useAuth();
  const summary = useDashboardSummary();
  const series = useQuery({
    queryKey: ['dashboard-series'],
    queryFn: () => data().rpc<({ month: string } & Record<string, number | null>)[]>('dashboard_series', { p_months: 12 }),
    staleTime: 5 * 60_000,
  });
  const profiles = useProfilesMap();

  const s = summary.data ?? {};
  const food = s.food as Section;
  const sources = (s.food as { sources_month?: { type: string; meals: number }[] } | undefined)?.sources_month ?? [];
  const fin = s.finance as Section;
  const vol = s.volunteers as Section;
  const ben = s.beneficiaries as Section;
  const ini = s.initiatives as Section;
  const par = s.partners as Section;
  const gov = s.governance as Section;
  const tasks = s.tasks as Section;
  const inbox = (s.inbox ?? {}) as Record<string, number>;

  const today = new Date();
  const firstName = access?.profile?.full_name?.replace(/^(د\.|م\.|أ\.)\s*/, '').split(' ')[0] ?? '';

  const receipts = useList('v_food_receipts', can('food', 'read'), { sort: [{ column: 'received_at', ascending: false }], pageSize: 6 });
  const deadlines = useList('v_compliance_deadlines', can('governance', 'read'), {
    filters: [{ column: 'status', op: 'eq', value: 'pending' }],
    sort: [{ column: 'due_date', ascending: true }],
    pageSize: 5,
  });
  const expiring = useList('v_partner_agreements', can('partners', 'read'), {
    filters: [
      { column: 'effective_status', op: 'eq', value: 'active' },
      { column: 'days_to_expiry', op: 'lte', value: 45 },
    ],
    sort: [{ column: 'end_date', ascending: true }],
    pageSize: 3,
  });
  const myTasks = useList('v_tasks', Boolean(session), {
    filters: [
      { column: 'assignee_id', op: 'eq', value: session?.userId ?? '' },
      { column: 'status', op: 'in', value: ['todo', 'in_progress'] },
    ],
    sort: [{ column: 'due_date', ascending: true }],
    pageSize: 5,
  });
  const activity = useList('audit_log', can('audit', 'read'), { sort: [{ column: 'occurred_at', ascending: false }], pageSize: 6 });

  // ---------------------------------------------------------------- بطاقات المؤشرات
  const kpis: ReactNode[] = [];
  if (food) {
    kpis.push(
      <Kpi
        key="meals"
        hero
        icon={Utensils}
        label="وجبات محفوظة هذا الشهر"
        value={formatInteger(food.meals_saved_month)}
        to="/food-receipts"
        foot={
          food.meals_saved_prev_period ? (
            <>
              <Delta current={food.meals_saved_month} previous={food.meals_saved_prev_period} onDark /> عن الفترة نفسها من الشهر الماضي
            </>
          ) : (
            `الإجمالي ${formatInteger(food.meals_saved_total)} وجبة`
          )
        }
      />,
      <Kpi
        key="dist"
        icon={Truck}
        tone="orange"
        label="وجبات موزعة"
        value={formatInteger(food.meals_distributed_month)}
        to="/food-distributions"
        foot={
          <>
            <Delta current={food.meals_distributed_month} previous={food.meals_distributed_prev_period} /> في {formatInteger(food.distributions_month)} عملية توزيع
          </>
        }
      />,
      <Kpi
        key="kg"
        icon={Leaf}
        label="كجم أُنقذت من الهدر"
        value={formatNumber(food.kg_month)}
        to={food.awaiting_distribution ? '/food-receipts?tab=pending' : undefined}
        foot={food.awaiting_distribution ? `${formatInteger(food.awaiting_distribution)} عملية استلام بانتظار التوزيع` : 'كل ما استُلم وُزّع'}
      />,
    );
  }
  if (ben) {
    kpis.push(
      <Kpi
        key="ben"
        icon={House}
        tone="orange"
        label="أسر مستفيدة"
        value={formatInteger(ben.families)}
        to="/beneficiaries"
        foot={`${formatInteger(ben.benefits_month)} استفادة هذا الشهر`}
      />,
    );
  }
  if (vol) {
    kpis.push(
      <Kpi
        key="vol"
        icon={Users}
        label="متطوعون نشطون"
        value={formatInteger(vol.active)}
        to={vol.pending ? '/volunteers?tab=pending' : '/volunteers'}
        foot={vol.pending ? `${formatInteger(vol.pending)} طلب بانتظار الاعتماد` : `${formatNumber(vol.hours_month)} ساعة تطوع هذا الشهر`}
      />,
    );
  }
  if (fin) {
    kpis.push(
      <Kpi key="rev" icon={Wallet} label="إيرادات الشهر" value={formatMoney(fin.revenue_month)} to="/revenues" foot={`منذ بداية العام ${formatMoney(fin.revenue_year)}`} />,
    );
  }
  if (ini) {
    kpis.push(
      <Kpi
        key="ini"
        icon={Sprout}
        tone="orange"
        label="مبادرات نشطة"
        value={formatInteger(ini.active)}
        to="/initiatives"
        foot={`${formatInteger(ini.planned)} مخطط لها، ${formatInteger(ini.completed)} مكتملة`}
      />,
    );
  }
  if (par) {
    kpis.push(
      <Kpi
        key="par"
        icon={Handshake}
        label="شركاء نشطون"
        value={formatInteger(par.active)}
        to="/partners"
        foot={`${formatInteger(par.agreements_active)} اتفاقية سارية`}
      />,
    );
  }
  if (gov) {
    kpis.push(
      <Kpi
        key="gov"
        icon={ShieldCheck}
        tone="orange"
        label="مؤشرات الحوكمة المستوفاة"
        value={`${formatInteger(gov.indicators_met)} من ${formatInteger(gov.indicators_total)}`}
        to="/indicators"
        foot={`${formatInteger(gov.decisions_open)} قرار قيد التنفيذ`}
      />,
    );
  }
  if (tasks) {
    kpis.push(
      <Kpi
        key="tasks"
        icon={ClipboardList}
        label="مهامي المفتوحة"
        value={formatInteger(tasks.mine_open)}
        to="/tasks"
        foot={tasks.mine_overdue ? `${formatInteger(tasks.mine_overdue)} متأخرة` : 'لا توجد مهام متأخرة'}
      />,
    );
  }
  const shownKpis = kpis.slice(0, 4);

  // ---------------------------------------------------------------- يحتاج انتباهك
  const attention: AttentionItem[] = [];
  const pendingVolunteers = vol?.pending ?? inbox.volunteer_applications ?? 0;
  if (pendingVolunteers) attention.push({ key: 'vol', to: '/volunteers?tab=pending', count: pendingVolunteers, text: 'طلبات تطوع بانتظار الاعتماد' });
  if (fin?.pending_expenses) attention.push({ key: 'exp', to: '/expenses?tab=pending', count: fin.pending_expenses, text: 'مصروفات بانتظار الاعتماد' });
  if (gov?.deadlines_late) attention.push({ key: 'late', to: '/deadlines', count: gov.deadlines_late, text: 'مواعيد نظامية متأخرة عن موعدها' });
  if (tasks?.mine_overdue) attention.push({ key: 'tasks', to: '/tasks', count: tasks.mine_overdue, text: 'مهام متأخرة مسندة إليك' });
  const agreement = expiring.data?.rows[0];
  if (agreement) {
    const d = Number(agreement.days_to_expiry);
    attention.push({
      key: `agr-${String(agreement.id)}`,
      to: `/agreements/${String(agreement.id)}`,
      icon: FileText,
      text: `اتفاقية ${String(agreement.partner_name ?? agreement.title)} تنتهي ${d <= 0 ? 'اليوم' : `خلال ${days(d)}`}`,
    });
  }
  const deadline = deadlines.data?.rows.find((r) => Number(r.days_left) >= 0);
  if (deadline) {
    const d = Number(deadline.days_left);
    attention.push({
      key: `dl-${String(deadline.id)}`,
      to: `/deadlines/${String(deadline.id)}`,
      icon: CalendarDays,
      text: `${String(deadline.title)} ${d === 0 ? 'اليوم' : `بعد ${days(d)}`}`,
    });
  }
  if (inbox.partnership_requests) attention.push({ key: 'pr', to: '/partnership-requests', count: inbox.partnership_requests, text: 'طلبات شراكة جديدة من الموقع' });
  if (inbox.contact_messages) attention.push({ key: 'msg', to: '/messages', count: inbox.contact_messages, text: 'رسائل تواصل جديدة من الموقع', icon: MessageSquare });

  // ---------------------------------------------------------------- المخططات
  const months = series.data ?? [];
  const foodSeries: BarSeries[] = [
    { key: 'meals_saved', label: 'محفوظة', color: SERIES_GREEN },
    { key: 'meals_distributed', label: 'موزعة', color: SERIES_ORANGE },
  ];
  const moneySeries: BarSeries[] = [
    { key: 'revenue', label: 'الإيرادات', color: SERIES_GREEN, format: (v) => formatMoney(v) },
    { key: 'expense', label: 'المصروفات', color: SERIES_ORANGE, format: (v) => formatMoney(v) },
  ];

  const quickActions = [
    can('food', 'create') ? { to: '/food-distributions?new=1', label: 'عملية توزيع' } : null,
    can('beneficiaries', 'create') ? { to: '/beneficiaries?new=1', label: 'مستفيد جديد' } : null,
    can('reports', 'read') ? { to: '/reports', label: 'تقرير الشهر' } : null,
  ].filter(Boolean) as { to: string; label: string }[];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3.5">
        <div>
          <p className="text-[14px] font-semibold text-stone-500">
            {formatDate(today)}، الموافق {formatHijri(today)}
          </p>
          <h1 className="mt-1 text-[26px] leading-[1.35] font-black text-night sm:text-[34px]">مرحبًا{firstName ? `، ${firstName}` : ''}</h1>
          <p className="mt-1 text-[15.5px] text-stone-600">هذه نظرة سريعة على أداء الجمعية هذا الشهر.</p>
        </div>
        {quickActions.length ? (
          <div className="flex flex-wrap gap-2">
            {quickActions.map((a) => (
              <Link
                key={a.to}
                to={a.to}
                className="inline-flex h-11 items-center rounded-xl border border-[#d7e3dc] bg-white px-4 text-[14.5px] font-bold text-stone-900 transition-colors hover:border-brand-600 hover:text-brand-700"
              >
                {a.label}
              </Link>
            ))}
          </div>
        ) : null}
      </div>

      {summary.isLoading ? (
        <div className="mt-[22px] grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[150px] rounded-[22px]" />
          ))}
        </div>
      ) : shownKpis.length ? (
        <div className="mt-[22px] grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">{shownKpis}</div>
      ) : null}

      {food ? (
        <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <ChartCard
            title="حفظ النعمة خلال 12 شهرًا"
            description="الوجبات المحفوظة مقابل الموزعة"
            legend={<Legend items={foodSeries} />}
            table={<MonthTable data={months} series={foodSeries} caption="الوجبات المحفوظة والموزعة شهريًا" />}
          >
            {series.isLoading ? <Skeleton className="h-[250px] w-full" /> : <GroupedBars data={months} series={foodSeries} />}
          </ChartCard>
          <section className="min-w-0 rounded-[22px] border border-line bg-white px-5 py-[22px] sm:px-6">
            <h2 className="text-[18px] font-extrabold text-stone-900">مصادر الفائض هذا الشهر</h2>
            <p className="mt-0.5 text-[13.5px] text-stone-500">حسب عدد الوجبات المستلمة من كل نوع جهة</p>
            <div className="mt-5">{summary.isLoading ? <Skeleton className="h-48 w-full" /> : <SourceSplit items={sources} />}</div>
          </section>
        </div>
      ) : null}

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {can('food', 'read') ? (
          <Panel title="آخر عمليات الاستلام" action={viewAll('/food-receipts')}>
            {receipts.isLoading ? (
              <div className="space-y-2 px-6">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            ) : receipts.data?.rows.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] border-collapse text-[14px]">
                  <thead>
                    <tr className="text-[13px] text-stone-500">
                      <th scope="col" className="px-6 py-2.5 text-start font-bold">
                        الرقم
                      </th>
                      <th scope="col" className="px-3 py-2.5 text-start font-bold">
                        المصدر
                      </th>
                      <th scope="col" className="px-3 py-2.5 text-start font-bold">
                        الكمية
                      </th>
                      <th scope="col" className="px-3 py-2.5 text-start font-bold">
                        الحالة
                      </th>
                      <th scope="col" className="px-6 py-2.5 text-start font-bold">
                        الوقت
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {receipts.data.rows.map((r) => (
                      <tr key={String(r.id)} className="border-t border-stone-100 transition-colors hover:bg-stone-50">
                        <td className="px-6 py-[13px]">
                          <Link to={`/food-receipts/${String(r.id)}`} dir="ltr" className="font-extrabold whitespace-nowrap text-brand-700 hover:text-accent-600">
                            {String(r.receipt_no ?? '—')}
                          </Link>
                        </td>
                        <td className="max-w-56 truncate px-3 py-[13px] font-bold text-stone-900">{String(r.source_display ?? '')}</td>
                        <td className="px-3 py-[13px] whitespace-nowrap text-stone-700">
                          {formatNumber(r.quantity as number)} {labelOf(FOOD_UNIT, String(r.unit))}
                        </td>
                        <td className="px-3 py-[13px]">
                          <StatusBadge map={RECEIPT_STATUS} value={r.status} />
                        </td>
                        <td className="px-6 py-[13px] whitespace-nowrap text-stone-500">{formatRelative(r.received_at as string)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState icon={<PackageCheck className="size-7" />} title="لا توجد عمليات استلام بعد" className="py-8" />
            )}
          </Panel>
        ) : null}

        <Panel title="يحتاج انتباهك">
          <div className="px-5 sm:px-6">
            {summary.isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full rounded-[14px]" />
                ))}
              </div>
            ) : attention.length ? (
              <ul className="flex flex-col gap-3">
                {attention.slice(0, 5).map((item) => {
                  const Icon = item.icon;
                  const counted = item.count != null;
                  return (
                    <li key={item.key}>
                      <Link
                        to={item.to}
                        className={cn(
                          'flex items-center gap-3 rounded-[14px] p-3 text-stone-900 transition-colors',
                          counted ? 'bg-[#fdf6ec] hover:bg-peach' : 'bg-[#f4f8f5] hover:bg-mint',
                        )}
                      >
                        <span
                          className={cn(
                            'flex size-[38px] shrink-0 items-center justify-center rounded-[11px] font-black',
                            counted ? 'bg-accent-500 text-[#1a1206]' : 'bg-brand-700 text-white',
                          )}
                        >
                          {counted ? formatInteger(item.count) : Icon ? <Icon className="size-[18px]" aria-hidden /> : null}
                        </span>
                        <span className="text-[14px] leading-[1.6] font-bold">{item.text}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState icon={<Inbox className="size-7" />} title="لا شيء يحتاج انتباهك الآن" description="الطلبات والاعتمادات والمواعيد كلها في وقتها." className="py-6" />
            )}
          </div>
        </Panel>
      </div>

      {fin || gov ? (
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {fin ? (
            <>
              <Link to="/revenues" className="rounded-[22px] border border-line bg-white px-[22px] py-5 transition-colors hover:border-brand-300">
                <span className="text-[14px] font-bold text-stone-600">إيرادات الشهر</span>
                <p className="mt-1.5 text-[28px] leading-[1.2] font-black text-night">
                  {formatMoney(fin.revenue_month, { withCurrency: false })} <span className="text-[15px] font-bold text-stone-500">ر.س</span>
                </p>
                <span className="text-[13px] text-stone-500">منذ بداية العام {formatMoney(fin.revenue_year)}</span>
              </Link>
              <Link
                to={fin.pending_expenses ? '/expenses?tab=pending' : '/expenses'}
                className="rounded-[22px] border border-line bg-white px-[22px] py-5 transition-colors hover:border-brand-300"
              >
                <span className="text-[14px] font-bold text-stone-600">مصروفات الشهر المعتمدة</span>
                <p className="mt-1.5 text-[28px] leading-[1.2] font-black text-night">
                  {formatMoney(fin.expense_month, { withCurrency: false })} <span className="text-[15px] font-bold text-stone-500">ر.س</span>
                </p>
                <span className="text-[13px] text-stone-500">
                  {fin.pending_expenses ? `${formatInteger(fin.pending_expenses)} مصروفات بانتظار الاعتماد` : `منذ بداية العام ${formatMoney(fin.expense_year)}`}
                </span>
              </Link>
            </>
          ) : null}
          {gov ? (
            <Link to="/indicators" className="rounded-[22px] border border-line bg-white px-[22px] py-5 transition-colors hover:border-brand-300">
              <span className="text-[14px] font-bold text-stone-600">مؤشرات الحوكمة المستوفاة</span>
              <p className="mt-1.5 text-[28px] leading-[1.2] font-black text-night">
                {formatInteger(gov.indicators_met)} <span className="text-[15px] font-bold text-stone-500">من {formatInteger(gov.indicators_total)}</span>
              </p>
              <div
                className="mt-2 h-2 overflow-hidden rounded-full bg-[#edf3ef]"
                role="progressbar"
                aria-label="نسبة مؤشرات الحوكمة المستوفاة"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={gov.indicators_total ? Math.round(((gov.indicators_met ?? 0) / gov.indicators_total) * 100) : 0}
              >
                <div
                  className="h-full rounded-full bg-accent-500"
                  style={{ width: `${gov.indicators_total ? ((gov.indicators_met ?? 0) / gov.indicators_total) * 100 : 0}%` }}
                />
              </div>
            </Link>
          ) : null}
        </div>
      ) : null}

      <div className="mt-4 grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {fin ? (
          <ChartCard
            title="الإيرادات والمصروفات"
            description="آخر 12 شهرًا (المصروفات المعتمدة)"
            legend={<Legend items={moneySeries} />}
            table={<MonthTable data={months} series={moneySeries} caption="الإيرادات والمصروفات المعتمدة شهريًا" />}
          >
            {series.isLoading ? <Skeleton className="h-[250px] w-full" /> : <GroupedBars data={months} series={moneySeries} />}
          </ChartCard>
        ) : null}
        <div className={cn('grid gap-4', !fin && 'xl:col-span-2 xl:grid-cols-2')}>
          <Panel title="مهامي" action={viewAll('/tasks')}>
            {myTasks.data?.rows.length ? (
              <ul className="divide-y divide-stone-100">
                {myTasks.data.rows.map((t) => (
                  <li key={String(t.id)}>
                    <Link to={`/tasks/${String(t.id)}`} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-stone-50 sm:px-6">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-bold text-stone-900">{String(t.title)}</span>
                        <span className={cn('text-[12.5px]', t.is_overdue ? 'font-bold text-red-600' : 'text-stone-500')}>
                          {t.due_date ? `الاستحقاق ${formatDate(t.due_date as string)}` : 'بدون موعد'}
                        </span>
                      </span>
                      <StatusBadge map={PRIORITY} value={t.priority} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={<ClipboardList className="size-7" />} title="لا مهام مفتوحة مسندة إليك" className="py-6" />
            )}
          </Panel>
          {can('audit', 'read') ? (
            <Panel title="آخر العمليات" action={viewAll('/audit')}>
              {activity.data?.rows.length ? (
                <ul className="divide-y divide-stone-100">
                  {activity.data.rows.map((a) => {
                    const resource = RESOURCE_BY_TABLE.get(String(a.table_name));
                    const action = String(a.action);
                    const content = (
                      <>
                        <Clock className="size-4 shrink-0 text-stone-400" aria-hidden />
                        <span className="min-w-0 flex-1 text-[13.5px]">
                          <span className="font-bold text-stone-900">{profiles.data?.get(String(a.actor_id)) ?? 'النظام'}</span>{' '}
                          <span className="text-stone-500">{AUDIT_ACTION[action]?.label ?? action}</span>{' '}
                          <span className="text-stone-700">{ENTITY_LABELS[String(a.table_name)] ?? String(a.table_name)}</span>
                          <span className="block text-[12px] text-stone-400">{formatRelative(a.occurred_at as string)}</span>
                        </span>
                      </>
                    );
                    return (
                      <li key={String(a.id)}>
                        {resource && action !== 'DELETE' ? (
                          <Link to={`/${resource.key}/${String(a.record_id)}`} className="flex items-center gap-3 px-5 py-2.5 transition-colors hover:bg-stone-50 sm:px-6">
                            {content}
                          </Link>
                        ) : (
                          <div className="flex items-center gap-3 px-5 py-2.5 sm:px-6">{content}</div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <EmptyState icon={<HeartHandshake className="size-7" />} title="لا عمليات مسجلة بعد" className="py-6" />
              )}
            </Panel>
          ) : null}
        </div>
      </div>
    </div>
  );
}
