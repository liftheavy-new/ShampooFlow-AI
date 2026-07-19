import { useState, useMemo, useEffect } from 'react';
import { useMultiQuery } from '@/hooks/use-query';
import { PageHeader } from '@/components/PageHeader';
import { ChartCard } from '@/components/ChartCard';
import { KpiCard } from '@/components/KpiCard';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { SkeletonGrid, SkeletonBlock } from '@/components/Loaders';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  BarChart, Bar, Cell, AreaChart, Area, RadialBarChart, RadialBar,
} from 'recharts';
import {
  FlaskConical, RotateCcw, TrendingUp, Factory, Leaf, Boxes, Brain,
  AlertTriangle, CheckCircle2, Truck, Cpu, Zap, Target, Activity,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const fmt = (n: number) => new Intl.NumberFormat('en-US').format(Math.round(n));
const fmtK = (n: number) => Math.abs(n) >= 1000 ? `${(n / 1000).toFixed(1)}K` : fmt(n);

interface ScenarioState {
  demandShift: number;   // -30% to +50%
  supplierDelay: number; // 0 to 15 days
  machineFailure: number; // 0 to 40% of machines
}

export default function ScenarioSimulatorPage() {
  const { data, loading } = useMultiQuery<{ forecasts: any[]; machines: any[]; inventory: any[]; carbon: any[] }>({
    forecasts: { table: 'forecasts', builder: (q) => q.select('predicted_units, actual_units, forecast_date').order('forecast_date', { ascending: true }) },
    machines: { table: 'machines', builder: (q) => q.select('throughput_per_hr, uptime_pct, health_score, status') },
    inventory: { table: 'inventory', builder: (q) => q.select('quantity, type').eq('type', 'Finished Goods') },
    carbon: { table: 'carbon_metrics', builder: (q) => q.select('scope1_tons, scope2_tons, scope3_tons') },
  });

  const [scenario, setScenario] = useState<ScenarioState>({ demandShift: 0, supplierDelay: 0, machineFailure: 0 });
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    setPulse(true);
    const t = setTimeout(() => setPulse(false), 350);
    return () => clearTimeout(t);
  }, [scenario]);

  // Baselines from real data
  const baseline = useMemo(() => {
    const forecasts = data.forecasts ?? [];
    const today = new Date().toISOString().slice(0, 10);
    const future = forecasts.filter((f) => f.forecast_date >= today);
    const baseDemand = future.reduce((s, f) => s + f.predicted_units, 0) || 940000;

    const machines = data.machines ?? [];
    const totalThroughput = machines.reduce((s, m) => s + Number(m.throughput_per_hr), 0);
    const avgUptime = machines.length ? machines.reduce((s, m) => s + Number(m.uptime_pct), 0) / machines.length : 90;
    const baseProduction = totalThroughput * 8 * (avgUptime / 100) * 30; // 30 days

    const inv = data.inventory ?? [];
    const baseInventory = inv.reduce((s, i) => s + Number(i.quantity), 0) || 612000;

    const carbon = data.carbon ?? [];
    const baseCo2 = carbon.length
      ? carbon.reduce((s, c) => s + Number(c.scope1_tons) + Number(c.scope2_tons) + Number(c.scope3_tons), 0) / carbon.length
      : 9400;

    return { baseDemand, baseProduction, baseInventory, baseCo2, totalThroughput, avgUptime, machineCount: machines.length };
  }, [data]);

  // Scenario outputs
  const output = useMemo(() => {
    const { baseDemand, baseProduction, baseInventory, baseCo2, machineCount } = baseline;
    const demandMult = 1 + scenario.demandShift / 100;
    const failureMult = 1 - scenario.machineFailure / 100;
    const delayImpact = scenario.supplierDelay / 15; // 0..1

    const forecast = baseDemand * demandMult;
    const production = baseProduction * failureMult * (1 - delayImpact * 0.15);
    const inventory = Math.max(0, baseInventory + (production - forecast) * 0.35 - scenario.supplierDelay * 6000);
    const co2 = baseCo2 * (1 + scenario.demandShift / 200) * (1 - scenario.machineFailure / 200) * (1 + delayImpact * 0.08);

    const fulfillment = Math.min(100, (Math.min(inventory + production, forecast) / forecast) * 100);
    const stockoutRisk = Math.min(100, Math.max(0, ((forecast - inventory - production) / forecast) * 100 + scenario.supplierDelay * 1.5));
    const utilization = Math.min(100, (forecast / (baseline.totalThroughput * 8 * 30)) * 100);

    return { forecast, production, inventory, co2, fulfillment, stockoutRisk, utilization };
  }, [scenario, baseline]);

  // 12-week projection series
  const weeks = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => {
      const w = i + 1;
      const ramp = 1 + (i * 0.004 * (scenario.demandShift / 10));
      return {
        week: `W${w}`,
        baseline: Math.round(baseline.baseDemand / 12),
        scenario: Math.round((output.forecast / 12) * ramp),
        production: Math.round(output.production / 12 * (1 - i * 0.003)),
      };
    });
  }, [output, baseline, scenario.demandShift]);

  // Inventory trajectory
  const invWeeks = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => {
      const w = i + 1;
      const drawdown = (output.forecast / 12) * w;
      const replenish = (output.production / 12) * w;
      return {
        week: `W${w}`,
        baseline: Math.max(0, baseline.baseInventory - (baseline.baseDemand / 12) * w + (baseline.baseProduction / 12) * w),
        scenario: Math.max(0, output.inventory - drawdown + replenish),
      };
    });
  }, [output, baseline]);

  // Carbon trajectory
  const carbonWeeks = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => {
      const w = i + 1;
      return {
        week: `W${w}`,
        baseline: Math.round((baseline.baseCo2 / 12) * w),
        scenario: Math.round((output.co2 / 12) * w),
      };
    });
  }, [output, baseline]);

  // Impact bars
  const impactBars = [
    { name: 'Forecast', value: Math.round(output.forecast / 1000), base: Math.round(baseline.baseDemand / 1000), fill: 'hsl(217,91%,38%)' },
    { name: 'Production', value: Math.round(output.production / 1000), base: Math.round(baseline.baseProduction / 1000), fill: 'hsl(142,71%,38%)' },
    { name: 'Inventory', value: Math.round(output.inventory / 1000), base: Math.round(baseline.baseInventory / 1000), fill: 'hsl(199,89%,48%)' },
    { name: 'CO₂ (t)', value: Math.round(output.co2), base: Math.round(baseline.baseCo2), fill: 'hsl(38,92%,50%)' },
  ];

  // AI recommendations
  const insights = useMemo(() => {
    const list: { icon: typeof Brain; title: string; body: string; accent: 'primary' | 'accent' | 'warning' | 'danger' }[] = [];

    if (scenario.machineFailure > 20) {
      list.push({ icon: AlertTriangle, title: 'Machine Failure Risk', body: `${scenario.machineFailure}% of machines offline reduces production capacity by ${fmtK(baseline.baseProduction - output.production)} units. Activate backup lines at Bangalore and Chicago. Schedule emergency maintenance for critical machines within 24 hours.`, accent: 'danger' });
    }

    if (scenario.supplierDelay > 5) {
      list.push({ icon: Truck, title: 'Supplier Delay Impact', body: `${scenario.supplierDelay}-day supplier delay drops inventory by ${fmtK(Math.max(0, baseline.baseInventory - output.inventory))} units. Pre-position safety stock and qualify secondary suppliers (Solvay, Sealed Air) to reduce lead time exposure.`, accent: 'warning' });
    }

    if (scenario.demandShift > 15) {
      list.push({ icon: TrendingUp, title: 'Demand Surge Response', body: `Demand up ${scenario.demandShift}% — forecast reaches ${fmtK(output.forecast)} units. Increase production of 200ml shampoo by 15%. Reallocate capacity from low-utilization factories to meet the surge.`, accent: 'primary' });
    }

    if (output.stockoutRisk > 30) {
      list.push({ icon: Boxes, title: 'Stockout Warning', body: `Stockout risk at ${output.stockoutRisk.toFixed(0)}%. Expedite ${fmtK(Math.max(0, output.forecast - output.inventory - output.production))} units from Liverpool and Suzhou DCs. Consider air freight for urgent SKUs.`, accent: 'danger' });
    }

    if (output.co2 > baseline.baseCo2 * 1.1) {
      list.push({ icon: Leaf, title: 'Emissions Alert', body: `CO₂ rises to ${fmt(output.co2)} tons (${((output.co2 / baseline.baseCo2 - 1) * 100).toFixed(0)}% above baseline). Shift road routes to sea freight and consolidate deliveries to reduce transport emissions by 15%.`, accent: 'warning' });
    }

    if (list.length === 0) {
      list.push({ icon: CheckCircle2, title: 'Scenario Stable', body: `All metrics within healthy range. Fulfillment at ${output.fulfillment.toFixed(1)}%, utilization ${output.utilization.toFixed(1)}%, CO₂ ${fmt(output.co2)} tons. No immediate action required.`, accent: 'accent' });
    }

    return list.slice(0, 4);
  }, [scenario, output, baseline]);

  const reset = () => setScenario({ demandShift: 0, supplierDelay: 0, machineFailure: 0 });

  const accentBg: Record<string, string> = {
    primary: 'bg-primary/5 border-primary/15', accent: 'bg-accent/5 border-accent/15',
    warning: 'bg-warning/5 border-warning/15', danger: 'bg-destructive/5 border-destructive/15',
  };
  const accentIcon: Record<string, string> = {
    primary: 'bg-primary/10 text-primary', accent: 'bg-accent/10 text-accent',
    warning: 'bg-warning/10 text-warning', danger: 'bg-destructive/10 text-destructive',
  };

  if (loading) {
    return (
      <div>
        <PageHeader title="Scenario Simulator" description="Model supply chain disruptions and instantly see the impact" icon={<FlaskConical className="h-5 w-5" />} />
        <SkeletonGrid count={4} />
        <div className="grid gap-4 lg:grid-cols-3 mt-6">
          <SkeletonBlock className="h-96" />
          <SkeletonBlock className="h-96 lg:col-span-2" />
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Scenario Simulator"
        description="Model supply chain disruptions and instantly see the impact"
        icon={<FlaskConical className="h-5 w-5" />}
        actions={
          <Button variant="outline" size="sm" onClick={reset}><RotateCcw className="h-3.5 w-3.5 mr-1.5" /> Reset</Button>
        }
      />

      {/* KPI Row — instantly updates */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <KpiCard title="Forecast" value={fmtK(output.forecast)} unit="units" delta={`${scenario.demandShift >= 0 ? '+' : ''}${scenario.demandShift}%`} trend={scenario.demandShift >= 0 ? 'up' : 'down'} icon={TrendingUp} accent="primary" subtitle="30-day projected" />
        <KpiCard title="Production" value={fmtK(output.production)} unit="units" delta={`${((output.production / baseline.baseProduction - 1) * 100).toFixed(1)}%`} trend={output.production >= baseline.baseProduction ? 'up' : 'down'} icon={Factory} accent="info" subtitle="30-day capacity" />
        <KpiCard title="Inventory" value={fmtK(output.inventory)} unit="units" delta={`${((output.inventory / baseline.baseInventory - 1) * 100).toFixed(1)}%`} trend={output.inventory >= baseline.baseInventory ? 'up' : 'down'} icon={Boxes} accent="warning" subtitle="Finished goods" />
        <KpiCard title="CO₂ Emissions" value={fmt(output.co2)} unit="tons" delta={`${((output.co2 / baseline.baseCo2 - 1) * 100).toFixed(1)}%`} trend={output.co2 <= baseline.baseCo2 ? 'up' : 'down'} icon={Leaf} accent="accent" subtitle="Monthly" />
      </div>

      {/* Controls + Forecast chart */}
      <div className="grid gap-4 lg:grid-cols-3 mb-4">
        <ChartCard title="Scenario Variables" description="Adjust the levers to model outcomes" className="lg:col-span-1" bodyClassName="space-y-6">
          {/* Demand */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg bg-primary/10 flex items-center justify-center"><TrendingUp className="h-3.5 w-3.5 text-primary" /></div>
                <Label className="text-sm font-medium">Demand Shift</Label>
              </div>
              <span className={cn('text-sm font-bold tabular-nums transition-colors', pulse && 'animate-pulse', scenario.demandShift >= 0 ? 'text-accent' : 'text-destructive')}>{scenario.demandShift > 0 ? '+' : ''}{scenario.demandShift}%</span>
            </div>
            <Slider value={[scenario.demandShift]} onValueChange={(v) => setScenario((s) => ({ ...s, demandShift: v[0] }))} min={-30} max={50} step={1} />
            <div className="flex justify-between text-[10px] text-muted-foreground"><span>-30%</span><span>Baseline</span><span>+50%</span></div>
          </div>

          {/* Supplier Delay */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg bg-warning/10 flex items-center justify-center"><Truck className="h-3.5 w-3.5 text-warning" /></div>
                <Label className="text-sm font-medium">Supplier Delay</Label>
              </div>
              <span className={cn('text-sm font-bold tabular-nums transition-colors', pulse && 'animate-pulse', scenario.supplierDelay > 0 ? 'text-destructive' : 'text-accent')}>{scenario.supplierDelay} days</span>
            </div>
            <Slider value={[scenario.supplierDelay]} onValueChange={(v) => setScenario((s) => ({ ...s, supplierDelay: v[0] }))} min={0} max={15} step={1} />
            <div className="flex justify-between text-[10px] text-muted-foreground"><span>0 days</span><span>7 days</span><span>15 days</span></div>
          </div>

          {/* Machine Failure */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg bg-destructive/10 flex items-center justify-center"><Cpu className="h-3.5 w-3.5 text-destructive" /></div>
                <Label className="text-sm font-medium">Machine Failure</Label>
              </div>
              <span className={cn('text-sm font-bold tabular-nums transition-colors', pulse && 'animate-pulse', scenario.machineFailure > 0 ? 'text-destructive' : 'text-accent')}>{scenario.machineFailure}%</span>
            </div>
            <Slider value={[scenario.machineFailure]} onValueChange={(v) => setScenario((s) => ({ ...s, machineFailure: v[0] }))} min={0} max={40} step={1} />
            <div className="flex justify-between text-[10px] text-muted-foreground"><span>0%</span><span>20%</span><span>40%</span></div>
          </div>

          {/* Risk gauges */}
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-border/60">
            <div className="text-center">
              <div className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Stockout Risk</div>
              <div className={cn('text-lg font-bold tabular-nums', output.stockoutRisk > 30 ? 'text-destructive' : output.stockoutRisk > 15 ? 'text-warning' : 'text-accent')}>{output.stockoutRisk.toFixed(0)}%</div>
            </div>
            <div className="text-center">
              <div className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Fulfillment</div>
              <div className={cn('text-lg font-bold tabular-nums', output.fulfillment > 90 ? 'text-accent' : output.fulfillment > 75 ? 'text-warning' : 'text-destructive')}>{output.fulfillment.toFixed(0)}%</div>
            </div>
          </div>
        </ChartCard>

        <ChartCard title="Forecast Projection" description="Baseline vs scenario demand (12 weeks)" className="lg:col-span-2" bodyClassName="h-96">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={weeks} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(214,20%,90%)" vertical={false} />
              <XAxis dataKey="week" tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} tickFormatter={fmtK} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} formatter={(v: any) => fmt(v)} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="baseline" name="Baseline Demand" stroke="hsl(215,16%,55%)" strokeWidth={2} strokeDasharray="5 5" dot={false} />
              <Line type="monotone" dataKey="scenario" name="Scenario Demand" stroke="hsl(217,91%,38%)" strokeWidth={2.5} dot={false} />
              <Line type="monotone" dataKey="production" name="Production" stroke="hsl(142,71%,38%)" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Production + Inventory + Carbon charts */}
      <div className="grid gap-4 lg:grid-cols-3 mb-4">
        <ChartCard title="Production Impact" description="Scenario vs baseline output" bodyClassName="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={impactBars.slice(1, 3)} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(214,20%,90%)" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} tickFormatter={fmtK} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} formatter={(v: any) => `${fmtK(v)} units`} cursor={{ fill: 'hsl(210,20%,96%)' }} />
              <Bar dataKey="base" name="Baseline" fill="hsl(214,20%,80%)" radius={[4, 4, 0, 0]} barSize={20} />
              <Bar dataKey="value" name="Scenario" radius={[4, 4, 0, 0]} barSize={20}>
                {impactBars.slice(1, 3).map((b, i) => <Cell key={i} fill={b.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Inventory Trajectory" description="12-week inventory coverage" bodyClassName="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={invWeeks} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="invBase" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="hsl(215,16%,55%)" stopOpacity={0.2} /><stop offset="95%" stopColor="hsl(215,16%,55%)" stopOpacity={0} /></linearGradient>
                <linearGradient id="invScen" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="hsl(199,89%,48%)" stopOpacity={0.3} /><stop offset="95%" stopColor="hsl(199,89%,48%)" stopOpacity={0} /></linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(214,20%,90%)" vertical={false} />
              <XAxis dataKey="week" tick={{ fontSize: 10, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} tickFormatter={fmtK} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} formatter={(v: any) => fmt(v)} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Area type="monotone" dataKey="baseline" name="Baseline" stroke="hsl(215,16%,55%)" strokeWidth={1.5} fill="url(#invBase)" />
              <Area type="monotone" dataKey="scenario" name="Scenario" stroke="hsl(199,89%,48%)" strokeWidth={2} fill="url(#invScen)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Carbon Emissions" description="Cumulative CO₂ (tons)" bodyClassName="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={carbonWeeks} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="co2Base" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="hsl(215,16%,55%)" stopOpacity={0.2} /><stop offset="95%" stopColor="hsl(215,16%,55%)" stopOpacity={0} /></linearGradient>
                <linearGradient id="co2Scen" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="hsl(38,92%,50%)" stopOpacity={0.3} /><stop offset="95%" stopColor="hsl(38,92%,50%)" stopOpacity={0} /></linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(214,20%,90%)" vertical={false} />
              <XAxis dataKey="week" tick={{ fontSize: 10, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} tickFormatter={fmt} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} formatter={(v: any) => `${fmt(v)} t`} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Area type="monotone" dataKey="baseline" name="Baseline" stroke="hsl(215,16%,55%)" strokeWidth={1.5} fill="url(#co2Base)" />
              <Area type="monotone" dataKey="scenario" name="Scenario" stroke="hsl(38,92%,50%)" strokeWidth={2} fill="url(#co2Scen)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Impact comparison + AI recommendations */}
      <div className="grid gap-4 lg:grid-cols-5 mb-4">
        <ChartCard title="Impact Summary" description="Scenario vs baseline (K units)" className="lg:col-span-2" bodyClassName="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={impactBars} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(214,20%,90%)" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} tickFormatter={fmtK} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} formatter={(v: any) => fmtK(v)} cursor={{ fill: 'hsl(210,20%,96%)' }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="base" name="Baseline" fill="hsl(214,20%,80%)" radius={[4, 4, 0, 0]} barSize={18} />
              <Bar dataKey="value" name="Scenario" radius={[4, 4, 0, 0]} barSize={18}>
                {impactBars.map((b, i) => <Cell key={i} fill={b.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <div className="lg:col-span-3">
          <div className="flex items-center gap-2 mb-3">
            <Brain className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">AI Recommendations</h3>
            <span className="text-xs text-muted-foreground">Based on current scenario</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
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
      </div>
    </div>
  );
}
