import { useMemo, useState } from 'react';
import { useMultiQuery } from '@/hooks/use-query';
import { PageHeader } from '@/components/PageHeader';
import { ChartCard } from '@/components/ChartCard';
import { KpiCard } from '@/components/KpiCard';
import { StatusBadge, variantForStatus } from '@/components/StatusBadge';
import { SkeletonGrid, SkeletonBlock } from '@/components/Loaders';
import { Progress } from '@/components/ui/progress';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, BarChart, Bar, Cell, RadialBarChart, RadialBar,
} from 'recharts';
import {
  Leaf, Gauge, MapPin, Brain, Zap, Route as RouteIcon,
  TrendingDown, Factory,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const fmt = (n: number) => new Intl.NumberFormat('en-US').format(Math.round(n));
const fmtK = (n: number) => Math.abs(n) >= 1000 ? `${(n / 1000).toFixed(1)}K` : fmt(n);

// City coordinates [lat, lon]
const cityCoords: Record<string, [number, number]> = {
  Liverpool: [53.4, -3.0], Northampton: [52.2, -0.9], Coventry: [52.4, -1.5],
  Rotterdam: [51.9, 4.5], Tilburg: [51.6, 5.1], Hamburg: [53.5, 10.0],
  Bangalore: [12.9, 77.6], Mumbai: [19.1, 72.9], Delhi: [28.6, 77.2],
  Suzhou: [31.3, 120.6], Shanghai: [31.2, 121.5],
  SaoPaulo: [-23.6, -46.6], RioDeJaneiro: [-22.9, -43.2],
  Chicago: [41.9, -87.7], Minneapolis: [45.0, -93.3],
  Johannesburg: [-26.2, 28.0], Durban: [-29.9, 31.0],
  NewYork: [40.7, -74.0],
};

const normalizeCity = (name: string): string => name.replace(/[^a-zA-Z]/g, '');

function getCoords(name: string): [number, number] {
  const key = normalizeCity(name);
  return cityCoords[key] ?? [0, 0];
}

interface InsightCard {
  icon: typeof Brain;
  title: string;
  body: string;
  accent: 'primary' | 'accent' | 'warning' | 'info';
}

export default function CarbonPage() {
  const { data, loading } = useMultiQuery<{ carbon: any[]; factories: any[]; suppliers: any[] }>({
    carbon: { table: 'carbon_metrics', builder: (q) => q.select('*, factories(name)').order('period', { ascending: true }) },
    factories: { table: 'factories' },
    suppliers: { table: 'suppliers' },
  });

  const carbon = data.carbon ?? [];
  const factories = data.factories ?? [];
  const suppliers = data.suppliers ?? [];

  // KPIs
  const latestPeriod = carbon.map((c) => c.period).sort().reverse()[0];
  const latestCarbon = carbon.filter((c) => c.period === latestPeriod);
  const totalEmissions = latestCarbon.reduce((s, c) => s + c.scope1_tons + c.scope2_tons + c.scope3_tons, 0);

  // Sustainability score: weighted composite
  const avgRenewable = carbon.length ? carbon.reduce((s, c) => s + Number(c.renewable_pct), 0) / carbon.length : 0;
  const lowRiskSuppliers = suppliers.filter((x) => Number(x.risk_score) < 20).length;
  const supplierSustainScore = suppliers.length ? (lowRiskSuppliers / suppliers.length) * 100 : 0;
  const sustainabilityScore = Math.round(avgRenewable * 0.6 + supplierSustainScore * 0.4);

  // Emissions trend (from carbon_metrics, last 6 months)
  const byPeriod = carbon.reduce((acc: Record<string, any>, c) => {
    if (!acc[c.period]) acc[c.period] = { period: c.period, scope1: 0, scope2: 0, scope3: 0 };
    acc[c.period].scope1 += Number(c.scope1_tons);
    acc[c.period].scope2 += Number(c.scope2_tons);
    acc[c.period].scope3 += Number(c.scope3_tons);
    return acc;
  }, {});
  const trendData = Object.values(byPeriod).map((p: any) => ({
    period: p.period,
    Scope1: Math.round(p.scope1),
    Scope2: Math.round(p.scope2),
    Scope3: Math.round(p.scope3),
    Total: Math.round(p.scope1 + p.scope2 + p.scope3),
  }));

  // AI recommendations
  const insights: InsightCard[] = [
    { icon: RouteIcon, title: 'Route Consolidation', body: 'Combine Route RTE-EU-01 (Liverpool → Northampton) and RTE-EU-02 (Rotterdam → Tilburg) into a single multi-stop run. Estimated emissions reduction: 15% (saves ~120 kg CO₂/day).', accent: 'primary' },
    { icon: MapPin, title: 'Nearby Supplier Sourcing', body: 'Use nearby supplier Solvay (Belgium) instead of BASF (Germany) for Rotterdam Hub deliveries. Reduces transport distance by 480 km and cuts 85 kg CO₂ per shipment.', accent: 'accent' },
    { icon: TrendingDown, title: 'Mode Shift Opportunity', body: 'Shift RTE-INT-02 (Liverpool → New York) from Air to Sea freight. Reduces CO₂ by 88% (from 0.602 to 0.016 kg/unit) at the cost of 7 days transit time.', accent: 'warning' },
    { icon: Zap, title: 'Fleet Electrification', body: 'Electrify 3 short-haul road routes (Suzhou→Shanghai, Rotterdam→Tilburg, Liverpool→Northampton). Projected 42% reduction in scope 3 transport emissions.', accent: 'info' },
  ];

  const accentBg: Record<string, string> = {
    primary: 'bg-primary/5 border-primary/15', accent: 'bg-accent/5 border-accent/15',
    warning: 'bg-warning/5 border-warning/15', info: 'bg-info/5 border-info/15',
  };
  const accentIcon: Record<string, string> = {
    primary: 'bg-primary/10 text-primary', accent: 'bg-accent/10 text-accent',
    warning: 'bg-warning/10 text-warning', info: 'bg-info/10 text-info',
  };

  if (loading) {
    return (
      <div>
        <PageHeader title="Carbon Smart Logistics" description="Route optimization and emissions tracking across the supply chain" icon={<Leaf className="h-5 w-5" />} />
        <SkeletonGrid count={4} />
        <div className="grid gap-4 lg:grid-cols-3 mt-6">
          <SkeletonBlock className="h-96 lg:col-span-2" />
          <SkeletonBlock className="h-96" />
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Carbon Smart Logistics"
        description="Route optimization and emissions tracking across the supply chain"
        icon={<Leaf className="h-5 w-5" />}
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge status={`Sustainability ${sustainabilityScore}/100`} variant={sustainabilityScore >= 70 ? 'success' : sustainabilityScore >= 50 ? 'warning' : 'danger'} />
          </div>
        }
      />

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <KpiCard title="Total Emissions" value={fmt(totalEmissions)} unit="t CO₂e" delta="3.4%" trend="down" icon={Leaf} accent="accent" subtitle={latestPeriod} />
        <KpiCard title="Avg. Renewable Energy" value={avgRenewable.toFixed(1)} unit="%" delta="2.1%" trend="up" icon={Gauge} accent="success" subtitle="All factories" />
        <KpiCard title="Low-Risk Suppliers" value={lowRiskSuppliers.toString()} unit={`/ ${suppliers.length}`} delta="1" trend="up" icon={Factory} accent="primary" subtitle="Sustainability metric" />
        <KpiCard title="Sustainability Score" value={sustainabilityScore.toString()} unit="/100" delta="4.2%" trend="up" icon={Zap} accent="primary" subtitle="Composite index" />
      </div>

      {/* Map + Sustainability gauge */}
      <div className="grid gap-4 lg:grid-cols-1 mb-6">
        <ChartCard title="Sustainability Score" description="Supply chain composite index" bodyClassName="h-[420px]">
          <div className="flex flex-col h-full">
            <ResponsiveContainer width="100%" height="55%">
              <RadialBarChart innerRadius="60%" outerRadius="100%" data={[{ name: 'Score', value: sustainabilityScore, fill: sustainabilityScore >= 70 ? 'hsl(142,71%,38%)' : sustainabilityScore >= 50 ? 'hsl(38,92%,50%)' : 'hsl(0,72%,51%)' }]} startAngle={90} endAngle={-270}>
                <RadialBar background dataKey="value" cornerRadius={10} />
                <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle" className="fill-foreground" style={{ fontSize: 28, fontWeight: 700 }}>{sustainabilityScore}</text>
              </RadialBarChart>
            </ResponsiveContainer>
            <div className="space-y-2.5 flex-1">
              {[
                { label: 'Renewable Energy', value: avgRenewable, weight: '60%' },
                { label: 'Supplier Sustainability', value: supplierSustainScore, weight: '40%' },
              ].map((m) => (
                <div key={m.label}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-muted-foreground">{m.label}</span>
                    <span className="font-medium tabular-nums">{m.value.toFixed(0)}% <span className="text-muted-foreground font-normal">({m.weight})</span></span>
                  </div>
                  <Progress value={m.value} className="h-1.5" />
                </div>
              ))}
            </div>
          </div>
        </ChartCard>
      </div>

      {/* AI Recommendations */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-3">
          <Brain className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">AI Recommendations</h3>
          <span className="text-xs text-muted-foreground">Route optimization & emissions reduction</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {insights.map((ins) => {
            const Icon = ins.icon;
            return (
              <div key={ins.title} className={cn('rounded-xl border p-4 transition-all hover:shadow-sm', accentBg[ins.accent])}>
                <div className="flex items-center gap-2.5 mb-2">
                  <div className={cn('h-8 w-8 rounded-lg flex items-center justify-center', accentIcon[ins.accent])}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="text-sm font-semibold text-foreground">{ins.title}</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{ins.body}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Emissions by mode + Emissions trend */}
      <div className="grid gap-4 lg:grid-cols-1 mb-6">
        <ChartCard title="Emissions Trend" description="Monthly CO₂e (tons) by scope" bodyClassName="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="s1g" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="hsl(217,91%,38%)" stopOpacity={0.3} /><stop offset="95%" stopColor="hsl(217,91%,38%)" stopOpacity={0} /></linearGradient>
                <linearGradient id="s2g" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="hsl(199,89%,48%)" stopOpacity={0.3} /><stop offset="95%" stopColor="hsl(199,89%,48%)" stopOpacity={0} /></linearGradient>
                <linearGradient id="s3g" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="hsl(38,92%,50%)" stopOpacity={0.3} /><stop offset="95%" stopColor="hsl(38,92%,50%)" stopOpacity={0} /></linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(214,20%,90%)" vertical={false} />
              <XAxis dataKey="period" tick={{ fontSize: 10, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} tickFormatter={fmt} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} formatter={(v: any) => `${fmt(v)} t`} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Area type="monotone" dataKey="Scope1" stackId="1" stroke="hsl(217,91%,38%)" fill="url(#s1g)" strokeWidth={1.5} />
              <Area type="monotone" dataKey="Scope2" stackId="1" stroke="hsl(199,89%,48%)" fill="url(#s2g)" strokeWidth={1.5} />
              <Area type="monotone" dataKey="Scope3" stackId="1" stroke="hsl(38,92%,50%)" fill="url(#s3g)" strokeWidth={1.5} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
}
