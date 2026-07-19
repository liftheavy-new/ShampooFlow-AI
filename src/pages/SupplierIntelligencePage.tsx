import { useQuery } from '@/hooks/use-query';
import { PageHeader } from '@/components/PageHeader';
import { ChartCard } from '@/components/ChartCard';
import { KpiCard } from '@/components/KpiCard';
import { DataTable, type Column } from '@/components/DataTable';
import { StatusBadge } from '@/components/StatusBadge';
import { SkeletonGrid, SkeletonBlock } from '@/components/Loaders';
import { Progress } from '@/components/ui/progress';
import {
  ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, ZAxis, CartesianGrid, Tooltip, Cell, BarChart, Bar,
} from 'recharts';
import { Truck, Star, Clock, DollarSign, ShieldAlert } from 'lucide-react';

const fmt = (n: number) => new Intl.NumberFormat('en-US').format(Math.round(n));
const fmtM = (n: number) => `$${(n / 1e6).toFixed(2)}M`;

export default function SupplierIntelligencePage() {
  const { data: suppliers, loading } = useQuery<any[]>('suppliers', (q) => q.select('*').order('annual_spend', { ascending: false }));

  if (loading) {
    return (
      <div>
        <PageHeader title="Supplier Intelligence" description="Performance, risk and spend analysis across the supplier base" icon={<Truck className="h-5 w-5" />} />
        <SkeletonGrid count={4} />
        <div className="grid gap-4 lg:grid-cols-2 mt-6"><SkeletonBlock className="h-80" /><SkeletonBlock className="h-80" /></div>
      </div>
    );
  }

  const list = suppliers ?? [];
  const avgOnTime = list.reduce((s, x) => s + x.on_time_rate, 0) / (list.length || 1);
  const avgQuality = list.reduce((s, x) => s + x.quality_score, 0) / (list.length || 1);
  const avgRisk = list.reduce((s, x) => s + x.risk_score, 0) / (list.length || 1);
  const totalSpend = list.reduce((s, x) => s + x.annual_spend, 0);

  const riskScatter = list.map((s) => ({
    name: s.name,
    quality: s.quality_score,
    onTime: s.on_time_rate,
    risk: s.risk_score,
    z: s.annual_spend / 100000,
  }));

  const byCategory = ['Chemicals', 'Packaging', 'Fragrance', 'Bio-based'].map((c) => ({
    name: c,
    spend: list.filter((s) => s.category === c).reduce((sum, s) => sum + s.annual_spend, 0),
  }));
  const catColors = ['hsl(217,91%,38%)', 'hsl(142,71%,38%)', 'hsl(199,89%,48%)', 'hsl(38,92%,50%)'];

  const columns: Column<any>[] = [
    { key: 'name', header: 'Supplier', cell: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'country', header: 'Country', cell: (r) => <span className="text-xs">{r.country}</span> },
    { key: 'material', header: 'Material', cell: (r) => <span className="text-xs">{r.material}</span> },
    { key: 'onTime', header: 'On-Time', cell: (r) => (
      <div className="w-24">
        <Progress value={r.on_time_rate} className={`h-1.5 ${r.on_time_rate < 90 ? '[&>div]:bg-warning' : ''}`} />
        <span className="text-[10px] text-muted-foreground">{r.on_time_rate.toFixed(1)}%</span>
      </div>
    ) },
    { key: 'quality', header: 'Quality', cell: (r) => <span className="tabular-nums">{r.quality_score.toFixed(1)}</span> },
    { key: 'risk', header: 'Risk', cell: (r) => (
      <span className={`font-semibold tabular-nums ${r.risk_score > 25 ? 'text-destructive' : r.risk_score > 18 ? 'text-warning' : 'text-accent'}`}>
        {r.risk_score.toFixed(1)}
      </span>
    ) },
    { key: 'lead', header: 'Lead Time', cell: (r) => <span className="tabular-nums">{r.lead_time_days}d</span> },
    { key: 'spend', header: 'Annual Spend', cell: (r) => <span className="font-semibold tabular-nums">{fmtM(r.annual_spend)}</span> },
  ];

  return (
    <div>
      <PageHeader title="Supplier Intelligence" description="Performance, risk and spend analysis across the supplier base" icon={<Truck className="h-5 w-5" />} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <KpiCard title="Avg On-Time Delivery" value={avgOnTime.toFixed(1)} unit="%" delta="1.2%" trend="up" icon={Clock} accent="accent" subtitle={`${list.length} suppliers`} />
        <KpiCard title="Avg Quality Score" value={avgQuality.toFixed(1)} delta="0.8" trend="up" icon={Star} accent="primary" />
        <KpiCard title="Avg Risk Score" value={avgRisk.toFixed(1)} delta="0.5" trend="down" icon={ShieldAlert} accent="warning" subtitle="Lower is better" />
        <KpiCard title="Total Annual Spend" value={fmtM(totalSpend)} delta="4.1%" trend="up" icon={DollarSign} accent="info" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2 mb-4">
        <ChartCard title="Quality vs On-Time" description="Bubble size = annual spend" bodyClassName="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 10, right: 20, left: -10, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(214,20%,90%)" />
              <XAxis type="number" dataKey="quality" name="Quality" domain={[80, 100]} tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} label={{ value: 'Quality Score', position: 'insideBottom', offset: -5, fontSize: 11, fill: 'hsl(215,16%,47%)' }} />
              <YAxis type="number" dataKey="onTime" name="On-Time" unit="%" domain={[80, 100]} tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} />
              <ZAxis type="number" dataKey="z" range={[80, 600]} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} cursor={{ strokeDasharray: '3 3' }} />
              <Scatter data={riskScatter} fill="hsl(217,91%,38%)" fillOpacity={0.6}>
                {riskScatter.map((entry, i) => (
                  <Cell key={i} fill={entry.risk > 25 ? 'hsl(0,72%,51%)' : entry.risk > 18 ? 'hsl(38,92%,50%)' : 'hsl(142,71%,38%)'} />
                ))}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Spend by Category" description="Annual procurement spend" bodyClassName="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byCategory} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(214,20%,90%)" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v / 1e6).toFixed(1)}M`} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} formatter={(v: any) => fmtM(v)} cursor={{ fill: 'hsl(210,20%,96%)' }} />
              <Bar dataKey="spend" name="Spend" radius={[4, 4, 0, 0]} barSize={48}>
                {byCategory.map((_, i) => <Cell key={i} fill={catColors[i]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard title="Supplier Directory" description={`${list.length} suppliers`} bodyClassName="pt-2">
        <DataTable columns={columns} data={list} rowKey={(r) => r.id} />
      </ChartCard>
    </div>
  );
}
