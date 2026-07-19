import { useState, useMemo } from 'react';
import { useMultiQuery } from '@/hooks/use-query';
import { PageHeader } from '@/components/PageHeader';
import { ChartCard } from '@/components/ChartCard';
import { KpiCard } from '@/components/KpiCard';
import { StatusBadge, variantForStatus } from '@/components/StatusBadge';
import { SkeletonGrid, SkeletonBlock } from '@/components/Loaders';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import {
  ResponsiveContainer, ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, BarChart, Bar, Cell, RadialBarChart, RadialBar, PieChart, Pie,
} from 'recharts';
import {
  TrendingUp, Target, Sparkles, Package, MapPin, Crown,
  Calendar, ArrowUpRight, Brain, Lightbulb, Factory, Zap,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const fmt = (n: number) => new Intl.NumberFormat('en-US').format(Math.round(n));
const fmtK = (n: number) => Math.abs(n) >= 1000 ? `${(n / 1000).toFixed(1)}K` : fmt(n);

interface InsightCard {
  icon: typeof Brain;
  title: string;
  body: string;
  accent: 'primary' | 'accent' | 'warning' | 'info';
}

export default function DemandForecastPage() {
  const { data, loading } = useMultiQuery<{
    forecasts: any[]; skus: any[]; regions: any[];
  }>({
    forecasts: { table: 'forecasts', builder: (q) => q.select('*, skus(sku_code, variant, size_ml)').order('forecast_date', { ascending: true }) },
    skus: { table: 'skus' },
    regions: { table: 'demand_regions', builder: (q) => q.select('*').order('demand_units', { ascending: false }) },
  });
  const [skuFilter, setSkuFilter] = useState('all');

  const filtered = useMemo(() => {
    const all = data.forecasts ?? [];
    return skuFilter === 'all' ? all : all.filter((f) => f.sku_id === skuFilter);
  }, [data.forecasts, skuFilter]);

  if (loading) {
    return (
      <div>
        <PageHeader title="AI Demand Forecast" description="30-day demand prediction with historical actuals and regional breakdown" icon={<TrendingUp className="h-5 w-5" />} />
        <SkeletonGrid count={4} />
        <div className="grid gap-4 lg:grid-cols-3 mt-6">
          <SkeletonBlock className="h-80 lg:col-span-2" />
          <SkeletonBlock className="h-80" />
        </div>
      </div>
    );
  }

  const forecasts = filtered;
  const skus = data.skus ?? [];
  const regions = data.regions ?? [];

  // Daily series: history (actual) + future (predicted)
  const dailyMap = forecasts.reduce((acc: Record<string, any>, f) => {
    const d = f.forecast_date;
    if (!acc[d]) acc[d] = { date: d, label: new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), predicted: 0, actual: 0, isFuture: f.actual_units == null };
    acc[d].predicted += f.predicted_units || 0;
    acc[d].actual += f.actual_units || 0;
    return acc;
  }, {});
  const dailySeries = Object.values(dailyMap).sort((a: any, b: any) => a.date.localeCompare(b.date));
  const today = new Date().toISOString().slice(0, 10);

  // KPI: Forecast Accuracy (MAPE on history)
  const withActuals = forecasts.filter((f) => f.actual_units != null);
  const mape = withActuals.length ? withActuals.reduce((s, f) => s + Math.abs(f.predicted_units - f.actual_units) / f.actual_units, 0) / withActuals.length * 100 : 0;
  const accuracy = Math.max(0, 100 - mape);

  // KPI: 30-day forecast total
  const futureForecast = forecasts.filter((f) => f.forecast_date >= today).reduce((s, f) => s + f.predicted_units, 0);

  // KPI: avg confidence
  const futureRecs = forecasts.filter((f) => f.forecast_date >= today);
  const avgConf = futureRecs.length ? futureRecs.reduce((s, f) => s + f.confidence_pct, 0) / futureRecs.length : 0;

  // Top selling SKU (by predicted demand next 30 days)
  const skuDemand = skus.map((sku) => {
    const f = forecasts.filter((x) => x.sku_id === sku.id && x.forecast_date >= today);
    const predicted = f.reduce((s, x) => s + x.predicted_units, 0);
    const hist = forecasts.filter((x) => x.sku_id === sku.id && x.actual_units != null);
    const actual = hist.reduce((s, x) => s + x.actual_units, 0);
    const trend = f[0]?.trend ?? 'Stable';
    const conf = f.length ? f.reduce((s, x) => s + x.confidence_pct, 0) / f.length : 0;
    return { ...sku, predicted, actual, trend, conf };
  }).sort((a, b) => b.predicted - a.predicted);
  const topSku = skuDemand[0];

  // Demand by region
  const totalRegionDemand = regions.reduce((s, r) => s + r.demand_units, 0);
  const regionColors: Record<string, string> = {
    APAC: 'hsl(217,91%,38%)',
    AMER: 'hsl(142,71%,38%)',
    EMEA: 'hsl(199,89%,48%)',
  };

  // AI Insight cards
  const insights: InsightCard[] = [
    { icon: Sparkles, title: 'Festival Season Surge', body: 'Increased demand expected due to festival season. APAC region projecting 18.5% growth driven by Diwali and year-end promotions.', accent: 'primary' },
    { icon: Factory, title: 'Production Recommendation', body: 'Increase production of 200ml shampoo by 15%. Dove Daily Moisture 200ml is the top-selling SKU with stockout risk in week 3.', accent: 'warning' },
    { icon: MapPin, title: 'Regional Shift', body: 'APAC share rising to 57% of total demand. Consider reallocating capacity from Bangalore to meet the 486K unit India forecast.', accent: 'info' },
    { icon: Zap, title: 'Model Confidence', body: `Forecast confidence averages ${avgConf.toFixed(1)}% for the next 30 days. Confidence declines beyond day 14 — review weekly.`, accent: 'accent' },
  ];

  const accentBg: Record<string, string> = {
    primary: 'bg-primary/5 border-primary/15',
    accent: 'bg-accent/5 border-accent/15',
    warning: 'bg-warning/5 border-warning/15',
    info: 'bg-info/5 border-info/15',
  };
  const accentIcon: Record<string, string> = {
    primary: 'bg-primary/10 text-primary',
    accent: 'bg-accent/10 text-accent',
    warning: 'bg-warning/10 text-warning',
    info: 'bg-info/10 text-info',
  };

  return (
    <div>
      <PageHeader
        title="AI Demand Forecast"
        description="30-day demand prediction with historical actuals and regional breakdown"
        icon={<TrendingUp className="h-5 w-5" />}
        actions={
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Calendar className="h-3.5 w-3.5" /> 60-day window
            </span>
            <Select value={skuFilter} onValueChange={setSkuFilter}>
              <SelectTrigger className="w-44 h-9"><SelectValue placeholder="All SKUs" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All SKUs</SelectItem>
                {skus.map((s) => <SelectItem key={s.id} value={s.id}>{s.sku_code}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        }
      />

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <KpiCard title="30-Day Forecast" value={fmtK(futureForecast)} unit="units" delta="12.4%" trend="up" icon={TrendingUp} accent="primary" subtitle="All SKUs combined" />
        <KpiCard title="Forecast Accuracy" value={accuracy.toFixed(1)} unit="%" delta="1.4%" trend="up" icon={Target} accent="accent" subtitle="MAPE-based" />
        <KpiCard title="Avg Confidence" value={avgConf.toFixed(1)} unit="%" delta="0.8%" trend="up" icon={Sparkles} accent="info" subtitle="SFAI-v2.3 model" />
        <KpiCard title="Top SKU" value={topSku ? fmtK(topSku.predicted) : '—'} unit="units" delta={topSku?.trend === 'Up' ? '18%' : '—'} trend={topSku?.trend === 'Up' ? 'up' : 'neutral'} icon={Crown} accent="warning" subtitle={topSku?.sku_code ?? '—'} />
      </div>

      {/* AI Insight cards */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-3">
          <Brain className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">AI Insights</h3>
          <span className="text-xs text-muted-foreground">Generated by SFAI-v2.3</span>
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

      {/* Forecast vs Actual chart (full width) */}
      <ChartCard
        title="Forecast vs Actual"
        description="Historical sales (30 days) and AI forecast (next 30 days)"
        className="mb-4"
        bodyClassName="h-96"
        actions={
          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[hsl(142,71%,38%)]" /> Actual</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[hsl(217,91%,38%)]" /> Forecast</span>
          </div>
        }
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={dailySeries} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="predGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(217,91%,38%)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="hsl(217,91%,38%)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="actGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(142,71%,38%)" stopOpacity={0.25} />
                <stop offset="95%" stopColor="hsl(142,71%,38%)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(214,20%,90%)" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 10, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} interval={5} />
            <YAxis tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} tickFormatter={fmtK} />
            <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid hsl(214,20%,90%)', fontSize: 12 }} formatter={(v: any) => fmt(v)} />
            <Area type="monotone" dataKey="actual" name="Actual" stroke="hsl(142,71%,38%)" strokeWidth={2} fill="url(#actGrad)" />
            <Area type="monotone" dataKey="predicted" name="Forecast" stroke="hsl(217,91%,38%)" strokeWidth={2.5} fill="url(#predGrad)" />
          </ComposedChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* Top Selling SKU + Demand by Region */}
      <div className="grid gap-4 lg:grid-cols-2 mb-4">
        <ChartCard title="Top Selling SKUs" description="Predicted demand next 30 days" bodyClassName="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={skuDemand.slice(0, 8)} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(214,20%,90%)" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 10, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} tickFormatter={fmtK} />
              <YAxis type="category" dataKey="sku_code" tick={{ fontSize: 10, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} width={88} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} formatter={(v: any) => fmt(v)} />
              <Bar dataKey="predicted" name="Predicted" radius={[0, 4, 4, 0]} barSize={14}>
                {skuDemand.slice(0, 8).map((s, i) => (
                  <Cell key={i} fill={s.trend === 'Up' ? 'hsl(142,71%,38%)' : s.trend === 'Down' ? 'hsl(0,72%,51%)' : 'hsl(199,89%,48%)'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Demand by Region" description="Regional demand distribution" bodyClassName="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={regions} dataKey="demand_units" nameKey="region" cx="50%" cy="45%" outerRadius={90} innerRadius={45} paddingAngle={2} label={({ region, percent }) => `${region} ${(percent * 100).toFixed(0)}%`} labelLine={false} fontSize={10}>
                {regions.map((r, i) => <Cell key={i} fill={regionColors[r.region] ?? 'hsl(280,65%,55%)'} />)}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} formatter={(v: any, _name, props) => [`${fmt(v)} units`, props.payload.country]} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Forecast Accuracy gauge + SKU detail table */}
      <div className="grid gap-4 lg:grid-cols-3 mb-4">
        <ChartCard title="Forecast Accuracy" description="Model performance" bodyClassName="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <RadialBarChart innerRadius="55%" outerRadius="90%" data={[{ name: 'Accuracy', value: Math.round(accuracy), fill: 'hsl(142,71%,38%)' }]} startAngle={90} endAngle={-270}>
              <RadialBar background dataKey="value" cornerRadius={10} />
              <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle" className="fill-foreground" style={{ fontSize: 24, fontWeight: 700 }}>
                {accuracy.toFixed(1)}%
              </text>
            </RadialBarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Regional Demand Breakdown" description="Units and growth by country" className="lg:col-span-2" bodyClassName="space-y-2 pt-3">
          {regions.map((r) => (
            <div key={r.id} className="flex items-center gap-3">
              <div className="flex items-center gap-2 w-32 shrink-0">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: regionColors[r.region] ?? 'hsl(280,65%,55%)' }} />
                <span className="text-xs font-medium text-foreground">{r.country}</span>
              </div>
              <div className="flex-1">
                <Progress value={r.share_pct} className="h-2" />
              </div>
              <span className="text-xs tabular-nums text-muted-foreground w-16 text-right">{fmtK(r.demand_units)}</span>
              <span className={cn('text-xs font-semibold tabular-nums w-14 text-right', r.growth_pct > 10 ? 'text-accent' : r.growth_pct > 5 ? 'text-info' : 'text-muted-foreground')}>
                +{r.growth_pct.toFixed(1)}%
              </span>
            </div>
          ))}
        </ChartCard>
      </div>

      {/* SKU detail table */}
      <ChartCard title="SKU Forecast Detail" description="Per-SKU 30-day predictions, trends and confidence" bodyClassName="pt-2">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border/70">
                {['SKU', 'Variant', 'Size', 'Predicted (30d)', 'Historical (30d)', 'Confidence', 'Trend'].map((h) => (
                  <th key={h} className="text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground px-3 py-2.5">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {skuDemand.map((s) => (
                <tr key={s.id} className="border-b border-border/40 hover:bg-muted/30 transition-colors">
                  <td className="px-3 py-2.5"><span className="font-mono text-xs font-medium">{s.sku_code}</span></td>
                  <td className="px-3 py-2.5 text-sm">{s.variant}</td>
                  <td className="px-3 py-2.5 text-sm text-muted-foreground">{s.size_ml}ml</td>
                  <td className="px-3 py-2.5"><span className="font-semibold tabular-nums">{fmt(s.predicted)}</span></td>
                  <td className="px-3 py-2.5 tabular-nums text-sm">{fmt(s.actual)}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <Progress value={s.conf} className="h-1.5 w-16" />
                      <span className="text-xs tabular-nums text-muted-foreground">{s.conf.toFixed(0)}%</span>
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <StatusBadge status={s.trend} variant={s.trend === 'Up' ? 'success' : s.trend === 'Down' ? 'danger' : 'info'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>
    </div>
  );
}
