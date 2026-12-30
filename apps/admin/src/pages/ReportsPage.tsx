import {
  BENEFICIARY_CATEGORY,
  BENEFIT_TYPE,
  DONOR_TYPE,
  FOOD_TYPE,
  formatDate,
  formatHijri,
  formatInteger,
  formatMoney,
  formatNumber,
  INITIATIVE_STATUS,
  labelOf,
} from '@albaraka/shared';
import { Button, Card, CardBody, CardHeader, cn, EmptyState, ErrorState, Input, Skeleton, Table, TBody, Td, Th, THead, Tr } from '@albaraka/ui';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, FileSpreadsheet, Printer } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { DonutChart } from '@/components/charts';
import { PageHeader } from '@/components/PageHeader';
import { StatusBadge } from '@/components/StatusBadge';
import { env } from '@/env';
import { data } from '@/lib/data';
import { exportExcel, type ExportSheet } from '@/lib/export';
import { useDocumentTitle } from '@/lib/hooks';

type Json = Record<string, unknown>;
type Preset = 'month' | 'quarter' | 'year' | 'custom';

function iso(d: Date) {
  return new Date(d.getTime() + 3 * 3600_000).toISOString().slice(0, 10);
}

function presetRange(p: Exclude<Preset, 'custom'>): [string, string] {
  const now = new Date();
  const today = iso(now);
  if (p === 'month') return [`${today.slice(0, 7)}-01`, today];
  if (p === 'year') return [`${today.slice(0, 4)}-01-01`, today];
  const from = new Date(now);
  from.setMonth(from.getMonth() - 3);
  return [iso(from), today];
}

function Kpi({ label, value, tone = 'brand' }: { label: string; value: ReactNode; tone?: 'brand' | 'accent' | 'stone' }) {
  const tones = { brand: 'text-brand-800', accent: 'text-accent-700', stone: 'text-stone-800' };
  return (
    <div className="rounded-xl bg-sand-50 p-4 print:border print:border-sand-200">
      <p className="text-xs text-stone-500">{label}</p>
      <p className={cn('mt-1 text-xl font-bold tabular-nums', tones[tone])}>{value}</p>
    </div>
  );
}

function SimpleTable({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  if (!rows.length) return <p className="py-4 text-center text-sm text-stone-400">لا توجد بيانات في هذه الفترة</p>;
  return (
    <div className="overflow-hidden rounded-xl border border-sand-200">
      <Table>
        <THead>
          <Tr>
            {head.map((h) => (
              <Th key={h}>{h}</Th>
            ))}
          </Tr>
        </THead>
        <TBody>
          {rows.map((r, i) => (
            <Tr key={i}>
              {r.map((c, j) => (
                <Td key={j} className={j > 0 ? 'tabular-nums' : 'font-medium text-stone-800'}>
                  {c}
                </Td>
              ))}
            </Tr>
          ))}
        </TBody>
      </Table>
    </div>
  );
}

const arr = (v: unknown) => (Array.isArray(v) ? (v as Json[]) : []);
const num = (v: unknown) => Number(v ?? 0);

export function ReportsPage() {
  useDocumentTitle('التقارير');
  const [preset, setPreset] = useState<Preset>('quarter');
  const [custom, setCustom] = useState<[string, string]>(presetRange('month'));
  const [from, to] = preset === 'custom' ? custom : presetRange(preset);

  const report = useQuery({
    queryKey: ['report', from, to],
    enabled: Boolean(from && to && from <= to),
    queryFn: () => data().rpc<Json>('report_period', { p_from: from, p_to: to }),
  });
  const r = report.data ?? {};
  const food = r.food as Json | undefined;
  const ben = r.beneficiaries as Json | undefined;
  const vol = r.volunteers as Json | undefined;
  const fin = r.finance as Json | undefined;
  const par = r.partners as Json | undefined;
  const gov = r.governance as Json | undefined;
  const adm = r.admin as Json | undefined;
  const inis = arr(r.initiatives);

  const periodLabel = `من ${formatDate(from)} إلى ${formatDate(to)}`;

  const sheets = useMemo<ExportSheet[]>(() => {
    const out: ExportSheet[] = [];
    const kv = (name: string, pairs: [string, unknown, ('number' | 'money')?][]) =>
      out.push({
        name,
        title: `${name} · ${periodLabel}`,
        columns: [
          { header: 'المؤشر', key: 'k', width: 36 },
          { header: 'القيمة', key: 'v', width: 20, type: 'number' },
        ],
        rows: pairs.map(([k, v]) => ({ k, v: num(v) })),
      });
    if (food) {
      kv('حفظ النعمة', [
        ['عمليات الاستلام', food.receipts],
        ['الوجبات المحفوظة', food.meals_saved],
        ['الكمية المستلمة (كجم)', food.kg_received],
        ['عمليات التوزيع', food.distributions],
        ['الوجبات الموزعة', food.meals_distributed],
        ['الأسر المخدومة', food.families_served],
        ['المستفيدون', food.beneficiaries_served],
        ['استلامات مرفوضة', food.rejected],
      ]);
      out.push({
        name: 'أكثر المصادر',
        columns: [
          { header: 'المصدر', key: 'name', width: 36 },
          { header: 'مرات الاستلام', key: 'receipts', type: 'number' },
          { header: 'الوجبات', key: 'meals', type: 'number' },
        ],
        rows: arr(food.top_sources),
      });
    }
    if (ben) kv('المستفيدون', [['مستفيدون جدد', ben.new_registered], ['مرات الاستفادة', ben.benefit_records], ['مستفيدون مخدومون', ben.served]]);
    if (vol) kv('التطوع', [['متطوعون جدد', vol.new_volunteers], ['متطوعون مشاركون', vol.participants], ['ساعات التطوع', vol.hours], ['المشاركات', vol.participations]]);
    if (fin) {
      kv('المالية', [
        ['إجمالي الإيرادات', fin.total_revenue],
        ['إجمالي المصروفات المعتمدة', fin.total_expense],
        ['الصافي', num(fin.total_revenue) - num(fin.total_expense)],
        ['مصروفات بانتظار الاعتماد', fin.pending_expense],
        ['إيرادات مقيدة', fin.restricted_revenue],
      ]);
      out.push({
        name: 'الإيرادات حسب التصنيف',
        columns: [
          { header: 'التصنيف', key: 'name', width: 36 },
          { header: 'المبلغ', key: 'amount', type: 'money' },
        ],
        rows: arr(fin.revenue_by_category),
      });
      out.push({
        name: 'المصروفات حسب التصنيف',
        columns: [
          { header: 'التصنيف', key: 'name', width: 36 },
          { header: 'المبلغ', key: 'amount', type: 'money' },
        ],
        rows: arr(fin.expense_by_category),
      });
    }
    if (inis.length) {
      out.push({
        name: 'المبادرات',
        columns: [
          { header: 'المبادرة', key: 'title', width: 36 },
          { header: 'وجبات محفوظة', key: 'meals_saved', type: 'number' },
          { header: 'وجبات موزعة', key: 'meals_distributed', type: 'number' },
          { header: 'ساعات التطوع', key: 'volunteer_hours', type: 'number' },
        ],
        rows: inis,
      });
    }
    if (gov) {
      kv('الحوكمة', [
        ['اجتماعات منعقدة', gov.meetings_held],
        ['قرارات', gov.decisions],
        ['مواعيد مستحقة', gov.deadlines_due],
        ['مواعيد مسلّمة', gov.deadlines_submitted],
        ['مواعيد متأخرة', gov.deadlines_late],
      ]);
    }
    return out;
  }, [food, ben, vol, fin, gov, inis, periodLabel]);

  return (
    <div>
      <PageHeader
        title="التقارير"
        description="تقرير شامل لأي فترة، يجمع الأثر والعمليات والمالية والحوكمة حسب صلاحياتك."
        icon={BarChart3}
        actions={
          <>
            <Button variant="outline" onClick={() => void exportExcel(`تقرير-${from}-${to}`, sheets)} disabled={!report.data || !sheets.length}>
              <FileSpreadsheet className="size-4" /> Excel
            </Button>
            <Button onClick={() => window.print()} disabled={!report.data}>
              <Printer className="size-4" /> طباعة / PDF
            </Button>
          </>
        }
      />

      <Card className="no-print mb-6">
        <CardBody className="flex flex-wrap items-end gap-3">
          <div className="flex gap-1 rounded-xl bg-sand-100 p-1" role="tablist" aria-label="الفترة">
            {(
              [
                ['month', 'هذا الشهر'],
                ['quarter', 'آخر 3 أشهر'],
                ['year', 'منذ بداية العام'],
                ['custom', 'فترة مخصصة'],
              ] as [Preset, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={preset === key}
                onClick={() => setPreset(key)}
                className={cn(
                  'rounded-lg px-4 py-1.5 text-sm font-medium',
                  preset === key ? 'bg-white text-brand-800 shadow-sm' : 'text-stone-600 hover:text-stone-900',
                )}
              >
                {label}
              </button>
            ))}
          </div>
          {preset === 'custom' ? (
            <div className="flex items-center gap-2">
              <Input type="date" value={custom[0]} onChange={(e) => setCustom([e.target.value, custom[1]])} aria-label="من" className="w-40" />
              <span className="text-sm text-stone-500">إلى</span>
              <Input type="date" value={custom[1]} onChange={(e) => setCustom([custom[0], e.target.value])} aria-label="إلى" className="w-40" />
            </div>
          ) : null}
          {data().mode === 'demo' ? <p className="text-xs text-accent-700">في وضع العرض تُعرض أرقام فترات جاهزة.</p> : null}
        </CardBody>
      </Card>

      {/* ترويسة الطباعة */}
      <div className="mb-6 hidden items-center justify-between border-b-2 border-brand-700 pb-4 print:flex">
        <div>
          <h2 className="text-xl font-bold text-brand-800">تقرير الأداء والأثر</h2>
          <p className="text-sm text-stone-600">{periodLabel}</p>
          <p className="text-xs text-stone-500">
            {formatHijri(from)} – {formatHijri(to)}
          </p>
        </div>
        <img src={`${env.base}brand/logo.png`} alt="جمعية البركة لحفظ النعمة" className="h-20" />
      </div>

      {report.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : report.isError ? (
        <ErrorState message={report.error instanceof Error ? report.error.message : 'تعذر إنشاء التقرير'} onRetry={() => void report.refetch()} />
      ) : !report.data ? (
        <EmptyState title="اختر فترة صحيحة" />
      ) : (
        <div className="space-y-6">
          {food ? (
            <Card className="break-inside-avoid">
              <CardHeader title="حفظ النعمة" description={periodLabel} />
              <CardBody className="space-y-5">
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                  <Kpi label="الوجبات المحفوظة" value={formatInteger(num(food.meals_saved))} />
                  <Kpi label="الوجبات الموزعة" value={formatInteger(num(food.meals_distributed))} tone="accent" />
                  <Kpi label="الكمية المستلمة (كجم)" value={formatNumber(num(food.kg_received))} />
                  <Kpi label="الأسر المخدومة" value={formatInteger(num(food.families_served))} tone="stone" />
                  <Kpi label="عمليات الاستلام" value={formatInteger(num(food.receipts))} tone="stone" />
                  <Kpi label="عمليات التوزيع" value={formatInteger(num(food.distributions))} tone="stone" />
                  <Kpi label="المستفيدون من التوزيع" value={formatInteger(num(food.beneficiaries_served))} tone="stone" />
                  <Kpi label="استلامات مرفوضة" value={formatInteger(num(food.rejected))} tone="stone" />
                </div>
                <div className="grid gap-6 lg:grid-cols-2">
                  <div>
                    <h4 className="mb-3 text-sm font-bold text-stone-700">الوجبات حسب نوع الطعام</h4>
                    <DonutChart data={arr(food.by_food_type).map((x) => ({ name: labelOf(FOOD_TYPE, String(x.key)), value: num(x.meals) }))} />
                  </div>
                  <div>
                    <h4 className="mb-3 text-sm font-bold text-stone-700">أكثر مصادر الفائض عطاءً</h4>
                    <SimpleTable
                      head={['المصدر', 'مرات الاستلام', 'الوجبات']}
                      rows={arr(food.top_sources).map((x) => [String(x.name), formatInteger(num(x.receipts)), formatInteger(num(x.meals))])}
                    />
                  </div>
                </div>
              </CardBody>
            </Card>
          ) : null}

          {inis.length ? (
            <Card className="break-inside-avoid">
              <CardHeader title="المبادرات في الفترة" />
              <CardBody>
                <SimpleTable
                  head={['المبادرة', 'الحالة', 'وجبات محفوظة', 'وجبات موزعة', 'ساعات التطوع']}
                  rows={inis.map((i) => [
                    String(i.title),
                    <StatusBadge key="s" map={INITIATIVE_STATUS} value={i.status} />,
                    formatInteger(num(i.meals_saved)),
                    formatInteger(num(i.meals_distributed)),
                    formatNumber(num(i.volunteer_hours)),
                  ])}
                />
              </CardBody>
            </Card>
          ) : null}

          <div className="grid gap-6 lg:grid-cols-2">
            {ben ? (
              <Card className="break-inside-avoid">
                <CardHeader title="المستفيدون" />
                <CardBody className="space-y-5">
                  <div className="grid grid-cols-3 gap-3">
                    <Kpi label="مستفيدون جدد" value={formatInteger(num(ben.new_registered))} />
                    <Kpi label="مرات الاستفادة" value={formatInteger(num(ben.benefit_records))} tone="accent" />
                    <Kpi label="مستفيدون مخدومون" value={formatInteger(num(ben.served))} tone="stone" />
                  </div>
                  <DonutChart data={arr(ben.by_type).map((x) => ({ name: labelOf(BENEFIT_TYPE, String(x.key)), value: num(x.count) }))} height={180} />
                  <h4 className="text-sm font-bold text-stone-700">الملفات النشطة حسب الفئة</h4>
                  <SimpleTable head={['الفئة', 'العدد']} rows={arr(ben.by_category).map((x) => [labelOf(BENEFICIARY_CATEGORY, String(x.key)), formatInteger(num(x.count))])} />
                </CardBody>
              </Card>
            ) : null}

            {vol ? (
              <Card className="break-inside-avoid">
                <CardHeader title="التطوع" />
                <CardBody className="space-y-5">
                  <div className="grid grid-cols-2 gap-3">
                    <Kpi label="ساعات التطوع" value={formatNumber(num(vol.hours))} />
                    <Kpi label="متطوعون مشاركون" value={formatInteger(num(vol.participants))} tone="accent" />
                    <Kpi label="المشاركات" value={formatInteger(num(vol.participations))} tone="stone" />
                    <Kpi label="متطوعون جدد" value={formatInteger(num(vol.new_volunteers))} tone="stone" />
                  </div>
                  <h4 className="text-sm font-bold text-stone-700">الأكثر عطاءً</h4>
                  <SimpleTable head={['المتطوع', 'الساعات']} rows={arr(vol.top_volunteers).map((x) => [String(x.name), formatNumber(num(x.hours))])} />
                </CardBody>
              </Card>
            ) : null}
          </div>

          {fin ? (
            <Card className="break-inside-avoid">
              <CardHeader title="المالية" description="المصروفات المعتمدة فقط" />
              <CardBody className="space-y-5">
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                  <Kpi label="الإيرادات" value={formatMoney(num(fin.total_revenue))} />
                  <Kpi label="المصروفات" value={formatMoney(num(fin.total_expense))} tone="accent" />
                  <Kpi label="الصافي" value={formatMoney(num(fin.total_revenue) - num(fin.total_expense))} tone="stone" />
                  <Kpi label="بانتظار الاعتماد" value={formatMoney(num(fin.pending_expense))} tone="stone" />
                </div>
                <div className="grid gap-6 lg:grid-cols-2">
                  <div>
                    <h4 className="mb-3 text-sm font-bold text-stone-700">الإيرادات حسب التصنيف</h4>
                    <DonutChart data={arr(fin.revenue_by_category).map((x) => ({ name: String(x.name), value: num(x.amount) }))} format={(v) => formatMoney(v)} />
                  </div>
                  <div>
                    <h4 className="mb-3 text-sm font-bold text-stone-700">المصروفات حسب التصنيف</h4>
                    <DonutChart data={arr(fin.expense_by_category).map((x) => ({ name: String(x.name), value: num(x.amount) }))} format={(v) => formatMoney(v)} />
                  </div>
                </div>
                <h4 className="text-sm font-bold text-stone-700">الإيرادات حسب نوع المتبرع</h4>
                <SimpleTable
                  head={['نوع المتبرع', 'المبلغ']}
                  rows={arr(fin.revenue_by_donor_type).map((x) => [labelOf(DONOR_TYPE, String(x.key)), formatMoney(num(x.amount))])}
                />
              </CardBody>
            </Card>
          ) : null}

          <div className="grid gap-6 lg:grid-cols-3">
            {par ? (
              <Card className="break-inside-avoid">
                <CardHeader title="الشراكات" />
                <CardBody className="grid grid-cols-2 gap-3">
                  <Kpi label="شركاء جدد" value={formatInteger(num(par.new_partners))} />
                  <Kpi label="اتفاقيات بدأت" value={formatInteger(num(par.agreements_started))} tone="accent" />
                  <Kpi label="مراسلات" value={formatInteger(num(par.correspondence))} tone="stone" />
                  <Kpi label="طلبات شراكة" value={formatInteger(num(par.requests))} tone="stone" />
                </CardBody>
              </Card>
            ) : null}
            {gov ? (
              <Card className="break-inside-avoid">
                <CardHeader title="الحوكمة" />
                <CardBody className="grid grid-cols-2 gap-3">
                  <Kpi label="اجتماعات منعقدة" value={formatInteger(num(gov.meetings_held))} />
                  <Kpi label="قرارات" value={formatInteger(num(gov.decisions))} tone="accent" />
                  <Kpi label="مواعيد مسلّمة" value={`${formatInteger(num(gov.deadlines_submitted))} / ${formatInteger(num(gov.deadlines_due))}`} tone="stone" />
                  <Kpi label="مواعيد متأخرة" value={formatInteger(num(gov.deadlines_late))} tone="stone" />
                </CardBody>
              </Card>
            ) : null}
            {adm ? (
              <Card className="break-inside-avoid">
                <CardHeader title="الشؤون الإدارية" />
                <CardBody className="grid grid-cols-2 gap-3">
                  <Kpi label="مهام منجزة" value={`${formatInteger(num(adm.tasks_done))} / ${formatInteger(num(adm.tasks_created))}`} />
                  <Kpi label="رسائل التواصل" value={formatInteger(num(adm.contact_messages))} tone="accent" />
                  <Kpi label="خطابات واردة" value={formatInteger(num(adm.letters_incoming))} tone="stone" />
                  <Kpi label="خطابات صادرة" value={formatInteger(num(adm.letters_outgoing))} tone="stone" />
                </CardBody>
              </Card>
            ) : null}
          </div>

          <p className="text-center text-xs text-stone-400">
            أُنشئ التقرير {formatDate(new Date())} من نظام جمعية البركة لحفظ النعمة
          </p>
        </div>
      )}
    </div>
  );
}
