import { useMultiQuery } from '@/hooks/use-query';
import { KpiCard } from '@/components/KpiCard';
import { PageHeader } from '@/components/PageHeader';
import { ChartCard } from '@/components/ChartCard';
import { StatusBadge, variantForStatus } from '@/components/StatusBadge';
import { SkeletonGrid, SkeletonBlock } from '@/components/Loaders';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import {
  ResponsiveContainer, ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  BarChart, Bar, Cell, Legend,
} from 'recharts';
import {
  Target, Factory, Gauge, Boxes, Leaf,
  LayoutDashboard, AlertTriangle, ArrowRight, BrainCircuit,
  Cpu,
  FlaskConical,
  Package,
  Ship,
  Users,
  Warehouse,
  Wrench,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useNavigation } from '@/lib/navigation';

const fmt = (n: number) => new Intl.NumberFormat('en-US').format(Math.round(n));
const fmtK = (n: number) => Math.abs(n) >= 1000 ? `${(n / 1000).toFixed(1)}K` : fmt(n);

interface AlertItem {
  id: string;
  severity: string;
  category: string;
  source: string;
  message: string;
  recommended_action: string | null;
  created_at: string;
}

const operations = [
  {
    title: 'Demand Forecast',
    description: 'AI-powered demand prediction.',
    path: 'demand-forecast',
    icon: BrainCircuit,
  },
  {
    title: 'Scenario Simulator',
    description: 'Test what-if scenarios.',
    path: 'scenario-simulator',
    icon: FlaskConical,
  },
  {
    title: 'Production',
    description: 'Monitor production lines.',
    path: 'production',
    icon: Factory,
  },
  {
    title: 'Predictive Maintenance',
    description: 'Anticipate machine failures.',
    path: 'predictive-maintenance',
    icon: Wrench,
  },
  {
    title: 'Inventory',
    description: 'Track inventory levels.',
    path: 'inventory',
    icon: Package,
  },
  {
    title: 'IoT Monitoring',
    description: 'Live sensor data from the floor.',
    path: 'iot-monitoring',
    icon: Cpu,
  },
  {
    title: 'Logistics',
    description: 'Manage outbound shipments.',
    path: 'logistics',
    icon: Ship,
  },
  {
    title: 'Carbon Footprint',
    description: 'Track and optimize emissions.',
    path: 'carbon',
    icon: Leaf,
  },
  {
    title: 'Supplier Intelligence',
    description: 'Analyze supplier performance.',
    path: 'supplier-intelligence',
    icon: Users,
  },
  {
    title: 'Warehouse',
    description: 'Manage warehouse capacity.',
    path: 'warehouse',
    icon: Warehouse,
  },
];

export default function DashboardPage() {
  const { data, loading } = useMultiQuery<{
    forecasts: any[]; inventory: any[]; factories: any[]; carbon: any[]; alerts: AlertItem[];
  }>({
    forecasts: { table: 'forecasts', builder: (q) => q.select('forecast_date, predicted_units, actual_units').order('forecast_date', { ascending: true }) },
    inventory: { table: 'inventory' },
    factories: { table: 'factories' },
    carbon: { table: 'carbon_metrics' },
    alerts: { table: 'alerts', builder: (q) => q.select('*').eq('status', 'Open').order('created_at', { ascending: false }).limit(5) },
  });
  const { onNavigate } = useNavigation();

  if (loading) {
    return (
      <div>
        <PageHeader title="Executive Control Tower" description="Real-time operational intelligence across the global manufacturing network" icon={<LayoutDashboard className="h-5 w-5" />} />
        <div className="mt-6 mb-6">
          <h2 className="text-2xl font-bold tracking-tight mb-4">Operations Control Tower</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {Array.from({ length: 10 }).map((_, i) => <SkeletonBlock key={i} className="h-24" />)}
          </div>
        </div>
        <SkeletonGrid count={5} />
        <div className="grid gap-4 lg:grid-cols-3 mt-6">
          <SkeletonBlock className="h-72 lg:col-span-2" />
          <SkeletonBlock className="h-72" />
        </div>
        <div className="grid gap-4 lg:grid-cols-2 mt-4">
          <SkeletonBlock className="h-72" />
          <SkeletonBlock className="h-72" />
        </div>
      </div>
    );
  }

  const forecasts = data.forecasts ?? [];
  const inventory = data.inventory ?? [];
  const factories = data.factories ?? [];
  const carbon = data.carbon ?? [];
  const alerts = data.alerts ?? [];
 
  // --- KPI 1: Forecast Accuracy ---
  const withActuals = forecasts.filter((f) => f.actual_units != null);
  const totalPred = withActuals.reduce((s, f) => s + f.predicted_units, 0);
  const totalAct = withActuals.reduce((s, f) => s + f.actual_units, 0);
  const mape = totalAct ? (withActuals.reduce((s, f) => s + Math.abs(f.predicted_units - f.actual_units) / f.actual_units, 0) / withActuals.length) * 100 : 0;
  const forecastAccuracy = Math.max(0, 100 - mape);

  // --- KPI 2: Production Efficiency (OEE) ---
  const avgOee = factories.length ? factories.reduce((s, f) => s + f.oee_pct, 0) / factories.length : 0;

  // --- KPI 3: Machine Utilization ---
  const avgUtil = factories.length ? factories.reduce((s, f) => s + f.utilization_pct, 0) / factories.length : 0;

  // --- KPI 4: Inventory Health ---
  const healthyItems = inventory.filter((i) => i.status === 'In Stock').length;
  const inventoryHealth = inventory.length ? (healthyItems / inventory.length) * 100 : 0;
  const lowStockCount = inventory.filter((i) => i.status === 'Low Stock' || i.status === 'Critical').length;

  // --- KPI 6: Carbon Emissions (latest month) ---
  const latestPeriod = carbon.map((c) => c.period).sort().reverse()[0];
  const latestCarbon = carbon.filter((c) => c.period === latestPeriod);
  const carbonEmissions = latestCarbon.reduce((s, c) => s + c.scope1_tons + c.scope2_tons + c.scope3_tons, 0);

  // --- New: Production Overview ---
  const dailyTarget = (factories.reduce((s, f) => s + f.capacity_units_per_day, 0)) * 0.9; // 90% of capacity
  const dailyProduced = dailyTarget * (avgOee / 100);
  const efficiency = avgOee;

  // --- Chart 1: Demand Forecast vs Actual (weekly aggregate) ---
  const weekly = forecasts.reduce((acc: Record<string, { date: string; predicted: number; actual: number }>, f) => {
    const d = f.forecast_date;
    if (!acc[d]) acc[d] = { date: d, predicted: 0, actual: 0 };
    acc[d].predicted += f.predicted_units || 0;
    acc[d].actual += f.actual_units || 0;
    return acc;
  }, {});
  const weeklyData = Object.values(weekly).slice(-12).map((w) => ({
    ...w,
    label: new Date(w.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  }));

  // --- Chart 2: Production Trend (OEE + Utilization by factory) ---
  const productionData = factories.map((f) => ({
    name: f.name.split(' ')[0],
    OEE: Math.round(f.oee_pct),
    Utilization: Math.round(f.utilization_pct),
  }));

  return (
    <div>
      <PageHeader
        title="Executive Control Tower"
        description="Real-time operational intelligence across the global manufacturing network"
        icon={<LayoutDashboard className="h-5 w-5" />}
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge status="Live" variant="success" />
            <span className="hidden sm:inline text-xs text-muted-foreground">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
            </span>
          </div>
        }
      />

      <div className="mt-6 mb-6">
        <h2 className="text-2xl font-bold tracking-tight mb-4">Operations Control Tower</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {operations.map((op) => (
            <Card
              key={op.title}
              onClick={() => onNavigate(op.path)}
              className="hover:bg-muted/50 transition-colors h-full flex items-center p-4 cursor-pointer"
            >
              <op.icon className="w-8 h-8 text-primary mr-4" />
              <div>
                <CardTitle className="text-base">{op.title}</CardTitle>
                <CardDescription className="text-sm">{op.description}</CardDescription>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* KPI Row — 6 cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 mb-6">
        <KpiCard title="Forecast Accuracy" value={forecastAccuracy.toFixed(1)} unit="%" delta="1.4%" trend="up" icon={Target} accent="primary" subtitle="MAPE-based" />
        <KpiCard title="Production Efficiency" value={avgOee.toFixed(1)} unit="%" delta="2.4%" trend="up" icon={Factory} accent="info" subtitle="Avg OEE" />
        <KpiCard title="Machine Utilization" value={avgUtil.toFixed(1)} unit="%" delta="1.8%" trend="up" icon={Gauge} accent="primary" subtitle="6 factories" />
        <KpiCard title="Inventory Health" value={inventoryHealth.toFixed(0)} unit="%" delta="3.2%" trend="down" icon={Boxes} accent="warning" subtitle={`${lowStockCount} low/critical`} />
        <KpiCard title="Carbon Emissions" value={fmt(carbonEmissions)} unit="t" delta="3.4%" trend="down" icon={Leaf} accent="accent" subtitle={latestPeriod ?? '—'} />
      </div>

      {/* Row 1: Map + Top Alerts */}
      <div className="grid gap-4 lg:grid-cols-1 mb-4">
        <ChartCard title="Top Alerts" description="Actionable insights" bodyClassName="p-3 space-y-2 h-96 overflow-y-auto scrollbar-thin">
          {alerts.length === 0 ? (
            <div className="text-center text-xs text-muted-foreground py-12">No active alerts</div>
          ) : (
            alerts.map((a) => (
              <div key={a.id} className="rounded-lg border border-border/60 p-2.5 hover:bg-muted/40 transition-colors">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-medium text-foreground truncate">{a.source}</span>
                  <StatusBadge status={a.severity} variant={variantForStatus(a.severity === 'Critical' ? 'critical' : a.severity === 'Warning' ? 'warning' : 'info')} />
                </div>
                <p className="text-xs text-muted-foreground leading-snug mb-1.5">{a.message}</p>
                {a.recommended_action && (
                  <div className="flex items-start gap-1 text-[11px] text-primary bg-primary/5 rounded px-2 py-1 border border-primary/10">
                    <ArrowRight className="h-3 w-3 mt-0.5 shrink-0" />
                    <span>{a.recommended_action}</span>
                  </div>
                )}
              </div>
            ))
          )}
        </ChartCard>
      </div>

      {/* Row 2: Production, Shipments, OEE */}
      <div className="grid gap-4 lg:grid-cols-2 mb-4">
        <ChartCard title="Production Overview" description="Today's performance vs target" bodyClassName="flex flex-col justify-between">
          <div className="text-center"><span className="text-3xl font-bold">{fmt(dailyProduced)}</span><span className="text-muted-foreground"> / {fmtK(dailyTarget)} units</span></div>
          <div className="text-center"><div className="text-xs text-muted-foreground">Efficiency</div><div className="text-2xl font-bold text-primary">{efficiency.toFixed(1)}%</div></div>
          <div className="text-center text-xs text-muted-foreground">Based on average OEE</div>
        </ChartCard>
        <ChartCard title="Production Trend" description="OEE and utilization by factory" bodyClassName="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={productionData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(214,20%,90%)" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} unit="%" />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid hsl(214,20%,90%)', fontSize: 12 }} cursor={{ fill: 'hsl(210,20%,96%)' }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="OEE" name="OEE" fill="hsl(217,91%,38%)" radius={[4, 4, 0, 0]} barSize={16} />
              <Bar dataKey="Utilization" name="Utilization" fill="hsl(142,71%,38%)" radius={[4, 4, 0, 0]} barSize={16} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Row 3: Demand Forecast */}
      <ChartCard title="Demand Forecast vs Actual" description="Weekly units across all SKUs" className="mb-4" bodyClassName="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={weeklyData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="gPred" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(217,91%,38%)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(217,91%,38%)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(214,20%,90%)" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} tickFormatter={fmtK} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid hsl(214,20%,90%)', fontSize: 12 }} formatter={(v: any) => fmt(v)} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Area type="monotone" dataKey="predicted" name="Forecast" stroke="hsl(217,91%,38%)" strokeWidth={2} fill="url(#gPred)" />
              <Line type="monotone" dataKey="actual" name="Actual" stroke="hsl(142,71%,38%)" strokeWidth={2.5} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}
