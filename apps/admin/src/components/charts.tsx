import { formatCompact, formatMonthKey, formatNumber } from '@albaraka/shared';
import type { ReactNode } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export const CHART_COLORS = ['#105c33', '#e8932f', '#4fae7c', '#a85816', '#84cca3', '#f8c06e', '#0d4a2a', '#d3c39f'];

const axis = { fontSize: 11, fill: '#78716c', fontFamily: 'inherit' };

function TooltipBox({ title, rows }: { title: ReactNode; rows: { label: string; value: string; color: string }[] }) {
  return (
    <div className="rounded-xl border border-sand-200 bg-white px-3 py-2 text-xs shadow-lift" dir="rtl">
      <p className="mb-1 font-bold text-stone-800">{title}</p>
      {rows.map((r) => (
        <p key={r.label} className="flex items-center gap-2 text-stone-600">
          <span className="size-2 rounded-full" style={{ background: r.color }} />
          {r.label}: <b className="text-stone-900 tabular-nums">{r.value}</b>
        </p>
      ))}
    </div>
  );
}

export interface SeriesDef {
  key: string;
  label: string;
  color: string;
  format?: (v: number) => string;
}

/** منحنى شهري (مساحات) */
export function MonthlyAreaChart({ data, series, height = 260 }: { data: Record<string, unknown>[]; series: SeriesDef[]; height?: number }) {
  return (
    <div dir="ltr" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            {series.map((s) => (
              <linearGradient key={s.key} id={`fill-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity={0.28} />
                <stop offset="100%" stopColor={s.color} stopOpacity={0.02} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid stroke="#efe7d4" vertical={false} />
          <XAxis dataKey="month" tickFormatter={(m: string) => formatMonthKey(m)} tick={axis} axisLine={false} tickLine={false} reversed />
          <YAxis tickFormatter={(v: number) => formatCompact(v)} tick={axis} axisLine={false} tickLine={false} width={44} orientation="right" />
          <Tooltip
            content={({ active, payload, label }) =>
              active && payload?.length ? (
                <TooltipBox
                  title={formatMonthKey(String(label), true)}
                  rows={series.map((s) => {
                    const p = payload.find((x) => x.dataKey === s.key);
                    const v = Number(p?.value ?? 0);
                    return { label: s.label, value: s.format ? s.format(v) : formatNumber(v), color: s.color };
                  })}
                />
              ) : null
            }
          />
          {series.map((s) => (
            <Area key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={2.5} fill={`url(#fill-${s.key})`} />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** أعمدة شهرية متجاورة */
export function MonthlyBarChart({ data, series, height = 260 }: { data: Record<string, unknown>[]; series: SeriesDef[]; height?: number }) {
  return (
    <div dir="ltr" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={4}>
          <CartesianGrid stroke="#efe7d4" vertical={false} />
          <XAxis dataKey="month" tickFormatter={(m: string) => formatMonthKey(m)} tick={axis} axisLine={false} tickLine={false} reversed />
          <YAxis tickFormatter={(v: number) => formatCompact(v)} tick={axis} axisLine={false} tickLine={false} width={44} orientation="right" />
          <Tooltip
            cursor={{ fill: '#f8f4ea' }}
            content={({ active, payload, label }) =>
              active && payload?.length ? (
                <TooltipBox
                  title={formatMonthKey(String(label), true)}
                  rows={series.map((s) => {
                    const p = payload.find((x) => x.dataKey === s.key);
                    const v = Number(p?.value ?? 0);
                    return { label: s.label, value: s.format ? s.format(v) : formatNumber(v), color: s.color };
                  })}
                />
              ) : null
            }
          />
          <Legend formatter={(value: string) => <span className="text-xs text-stone-600">{value}</span>} iconType="circle" iconSize={8} />
          {series.map((s) => (
            <Bar key={s.key} dataKey={s.key} name={s.label} fill={s.color} radius={[6, 6, 0, 0]} maxBarSize={28} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** حلقة توزيع نسبي */
export function DonutChart({
  data,
  height = 220,
  format = (v: number) => formatNumber(v),
}: {
  data: { name: string; value: number }[];
  height?: number;
  format?: (v: number) => string;
}) {
  const total = data.reduce((a, b) => a + b.value, 0);
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div dir="ltr" style={{ height, width: height }} className="shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="95%" paddingAngle={2} stroke="none">
              {data.map((_, i) => (
                <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              content={({ active, payload }) =>
                active && payload?.[0] ? (
                  <TooltipBox
                    title={String(payload[0].name)}
                    rows={[{ label: 'القيمة', value: format(Number(payload[0].value)), color: String(payload[0].payload?.fill ?? '#105c33') }]}
                  />
                ) : null
              }
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="w-full space-y-2 text-sm">
        {data.map((d, i) => (
          <li key={d.name} className="flex items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
            <span className="flex-1 truncate text-stone-600">{d.name}</span>
            <span className="font-semibold tabular-nums text-stone-900">{format(d.value)}</span>
            <span className="w-10 text-end text-xs text-stone-400">{total ? Math.round((d.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
