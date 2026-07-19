import { useMultiQuery } from '@/hooks/use-query';
import { PageHeader } from '@/components/PageHeader';
import { ChartCard } from '@/components/ChartCard';
import { KpiCard } from '@/components/KpiCard';
import { MachineCard } from '@/components/MachineCard';
import { SkeletonGrid, SkeletonBlock } from '@/components/Loaders';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, RadialBarChart, RadialBar,
} from 'recharts';
import { Factory, Gauge, Activity, FlaskConical, Cpu, TrendingUp, Clock } from 'lucide-react';
import { useMemo, useState } from 'react';

const fmt = (n: number) => new Intl.NumberFormat('en-US').format(Math.round(n));

// Map machine types to the 4 production-line categories
const lineCategory = (type: string): string => {
  if (type.includes('Mixer')) return 'Mixing Tank';
  if (type.includes('Filler')) return 'Filling Machine';
  if (type.includes('Capping') || type.includes('Capper')) return 'Capping Machine';
  if (type.includes('Label') || type.includes('Palletizer')) return 'Packaging Line';
  return 'Other';
};

export default function ProductionPage() {
  const { data, loading } = useMultiQuery<{ factories: any[]; machines: any[]; sensors: any[] }>({
    factories: { table: 'factories' },
    machines: { table: 'machines', builder: (q) => q.select('*, factories(name, location)').order('health_score', { ascending: false }) },
    sensors: { table: 'iot_sensors', builder: (q) => q.select('*, machines(id, name, type)') },
  });
  const [factoryFilter, setFactoryFilter] = useState('all');

  const { machines, sensors, factories } = data;
  const loadingDone = !loading && machines && sensors && factories;

  // Build machine cards with their sensors
  const machineCards = useMemo(() => {
    if (!machines || !sensors) return [];
    let list = machines;
    if (factoryFilter !== 'all') list = list.filter((m) => m.factory_id === factoryFilter);
    return list.map((m) => {
      const mSensors = sensors
        .filter((s) => s.machine_id === m.id)
        .map((s) => ({ metric: s.metric, unit: s.unit, value: Number(s.current_value), min: Number(s.min_threshold), max: Number(s.max_threshold) }));
      return {
        id: m.id,
        name: m.name,
        type: m.type,
        category: lineCategory(m.type),
        factory: m.factories?.name ?? '—',
        icon: m.type,
        throughputPerHr: Number(m.throughput_per_hr),
        healthScore: Number(m.health_score),
        uptimePct: Number(m.uptime_pct),
        status: m.status,
        sensors: mSensors,
      };
    });
  }, [machines, sensors, factoryFilter]);

  // KPIs
  const avgOee = factories && factories.length ? factories.reduce((s, f) => s + Number(f.oee_pct), 0) / factories.length : 0;
  const avgUtil = factories && factories.length ? factories.reduce((s, f) => s + Number(f.utilization_pct), 0) / factories.length : 0;
  const runningCount = machines ? machines.filter((m) => m.status === 'Running').length : 0;
  const warningCount = machines ? machines.filter((m) => m.status === 'Warning').length : 0;
  const downCount = machines ? machines.filter((m) => m.status === 'Down').length : 0;
  const totalThroughput = machineCards.reduce((s, m) => s + m.throughputPerHr, 0);
  const hoursElapsed = new Date().getHours() + new Date().getMinutes() / 60;
  const bottlesToday = machineCards.reduce((s, m) => s + m.throughputPerHr * Math.min(hoursElapsed, 8) * (m.uptimePct / 100), 0);
  const efficiency = avgOee;

  // Production trend (simulated hourly for today)
  const trendData = Array.from({ length: 9 }, (_, i) => {
    const hour = i;
    const base = totalThroughput * 0.92;
    const noise = 1 + (Math.sin(i * 1.3) * 0.05);
    return {
      hour: `${hour}:00`,
      output: Math.round(base * noise),
      target: Math.round(totalThroughput),
    };
  });

  // Status distribution for radial chart
  const statusData = [
    { name: 'Healthy', value: runningCount, fill: 'hsl(142,71%,38%)' },
    { name: 'Warning', value: warningCount, fill: 'hsl(38,92%,50%)' },
    { name: 'Critical', value: downCount, fill: 'hsl(0,72%,51%)' },
  ].filter((s) => s.value > 0);

  if (!loadingDone) {
    return (
      <div>
        <PageHeader title="Production Efficiency" description="Live machine monitoring across shampoo production lines" icon={<Factory className="h-5 w-5" />} />
        <SkeletonGrid count={4} />
        <div className="grid gap-4 lg:grid-cols-3 mt-6">
          <SkeletonBlock className="h-72 lg:col-span-2" />
          <SkeletonBlock className="h-72" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mt-4">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonBlock key={i} className="h-80" />)}
        </div>
      </div>
    );
  }

  // Group machines by production line category
  const categories = ['Mixing Tank', 'Filling Machine', 'Capping Machine', 'Packaging Line'] as const;
  const machinesByCategory = categories.map((cat) => ({ category: cat, items: machineCards.filter((m) => m.category === cat) }));

  return (
    <div>
      <PageHeader
        title="Production Efficiency"
        description="Live machine monitoring across shampoo production lines"
        icon={<Factory className="h-5 w-5" />}
        actions={
          <Select value={factoryFilter} onValueChange={setFactoryFilter}>
            <SelectTrigger className="w-48 h-9"><SelectValue placeholder="All factories" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All factories</SelectItem>
              {factories.map((f) => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}
            </SelectContent>
          </Select>
        }
      />

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <KpiCard title="Production Efficiency" value={efficiency.toFixed(1)} unit="%" delta="2.4%" trend="up" icon={Gauge} accent="primary" subtitle="Avg OEE" />
        <KpiCard title="Bottles Produced Today" value={fmt(bottlesToday)} unit="units" delta="6.1%" trend="up" icon={FlaskConical} accent="accent" subtitle="Across all lines" />
        <KpiCard title="Capacity Utilization" value={avgUtil.toFixed(1)} unit="%" delta="1.8%" trend="up" icon={Activity} accent="info" subtitle="6 factories" />
        <KpiCard title="Machines Running" value={`${runningCount}/${machines.length}`} icon={Cpu} accent="warning" subtitle={`${warningCount} warning · ${downCount} down`} />
      </div>

      {/* Production trend + status gauge */}
      <div className="grid gap-4 lg:grid-cols-3 mb-6">
        <ChartCard title="Today's Production Output" description="Bottles produced per hour vs target" className="lg:col-span-2" bodyClassName="h-72" actions={<span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Clock className="h-3.5 w-3.5" /> Live</span>}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="outGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(217,91%,38%)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(217,91%,38%)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(214,20%,90%)" vertical={false} />
              <XAxis dataKey="hour" tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} tickFormatter={(v) => fmt(v)} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid hsl(214,20%,90%)', fontSize: 12 }} formatter={(v: any) => fmt(v)} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Area type="monotone" dataKey="output" name="Output" stroke="hsl(217,91%,38%)" strokeWidth={2.5} fill="url(#outGrad)" />
              <Area type="monotone" dataKey="target" name="Target" stroke="hsl(142,71%,38%)" strokeWidth={2} strokeDasharray="5 5" fill="none" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Machine Status" description="Network-wide health" bodyClassName="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <RadialBarChart innerRadius="35%" outerRadius="100%" data={statusData} startAngle={90} endAngle={-270}>
              <RadialBar background dataKey="value" cornerRadius={6} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
              <Legend iconSize={10} wrapperStyle={{ fontSize: 12 }} />
            </RadialBarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Production lines with machine cards */}
      {machinesByCategory.map((group) => group.items.length > 0 && (
        <div key={group.category} className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">{group.category}</h3>
            <span className="text-xs text-muted-foreground">{group.items.length} machine{group.items.length > 1 ? 's' : ''}</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {group.items.map((m) => (
              <MachineCard
                key={m.id}
                name={m.name}
                type={m.type}
                factory={m.factory}
                icon={m.icon}
                throughputPerHr={m.throughputPerHr}
                healthScore={m.healthScore}
                uptimePct={m.uptimePct}
                baseSensors={m.sensors}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
