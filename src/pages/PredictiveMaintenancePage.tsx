import { useMultiQuery } from '@/hooks/use-query';
import { PageHeader } from '@/components/PageHeader';
import { ChartCard } from '@/components/ChartCard';
import { KpiCard } from '@/components/KpiCard';
import { DataTable, type Column } from '@/components/DataTable';
import { StatusBadge } from '@/components/StatusBadge';
import { SkeletonGrid, SkeletonBlock } from '@/components/Loaders';
import { Progress } from '@/components/ui/progress';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, ScatterChart, Scatter, ZAxis,
} from 'recharts';
import { Wrench, AlertTriangle, Clock, DollarSign, ShieldAlert } from 'lucide-react';

const fmt = (n: number) => new Intl.NumberFormat('en-US').format(Math.round(n));

export default function PredictiveMaintenancePage() {
  const { data, loading } = useMultiQuery<{ maintenance: any[]; machines: any[] }>({
    maintenance: { table: 'maintenance', builder: (q) => q.select('*, machines(name, type, factories(name))').order('failure_probability', { ascending: false }) },
    machines: { table: 'machines', builder: (q) => q.select('*, factories(name)').order('health_score', { ascending: true }) },
  });

  if (loading) {
    return (
      <div>
        <PageHeader title="Predictive Maintenance" description="AI-driven failure prediction and work order management" icon={<Wrench className="h-5 w-5" />} />
        <SkeletonGrid count={4} />
        <div className="grid gap-4 lg:grid-cols-2 mt-6"><SkeletonBlock className="h-80" /><SkeletonBlock className="h-80" /></div>
      </div>
    );
  }

  const maintenance = data.maintenance ?? [];
  const machines = data.machines ?? [];

  const open = maintenance.filter((m) => m.status === 'Open' || m.status === 'In Progress').length;
  const critical = maintenance.filter((m) => m.priority === 'Critical').length;
  const totalCost = maintenance.reduce((s, m) => s + m.cost, 0);
  const avgFail = maintenance.length ? maintenance.reduce((s, m) => s + m.failure_probability, 0) / maintenance.length : 0;

  const byType = ['Predictive', 'Preventive', 'Corrective'].map((t) => ({
    name: t,
    value: maintenance.filter((m) => m.type === t).length,
  }));
  const typeColors: Record<string, string> = { Predictive: 'hsl(217,91%,38%)', Preventive: 'hsl(142,71%,38%)', Corrective: 'hsl(0,72%,51%)' };

  const scatterData = machines.map((m) => ({
    name: m.name,
    health: m.health_score,
    uptime: m.uptime_pct,
    z: m.throughput_per_hr / 100,
  }));

  const columns: Column<any>[] = [
    { key: 'work_order', header: 'Work Order', cell: (r) => <span className="font-mono text-xs font-medium">{r.work_order}</span> },
    { key: 'machine', header: 'Machine', cell: (r) => <span className="text-xs">{r.machines?.name ?? '—'}</span> },
    { key: 'type', header: 'Type', cell: (r) => <StatusBadge status={r.type} variant={r.type === 'Predictive' ? 'primary' : r.type === 'Preventive' ? 'accent' : 'danger'} /> },
    { key: 'priority', header: 'Priority', cell: (r) => <StatusBadge status={r.priority} variant={r.priority === 'Critical' ? 'danger' : r.priority === 'High' ? 'warning' : 'info'} /> },
    { key: 'fail', header: 'Failure Probability', cell: (r) => (
      <div className="w-24">
        <Progress value={r.failure_probability} className={`h-1.5 ${r.failure_probability > 70 ? '[&>div]:bg-destructive' : r.failure_probability > 40 ? '[&>div]:bg-warning' : ''}`} />
        <span className="text-[10px] text-muted-foreground">{r.failure_probability.toFixed(0)}%</span>
      </div>
    ) },
    { key: 'hours', header: 'Est. Hours', cell: (r) => <span className="tabular-nums">{r.estimated_hours}h</span> },
    { key: 'cost', header: 'Cost', cell: (r) => <span className="tabular-nums">${fmt(r.cost)}</span> },
    { key: 'status', header: 'Status', cell: (r) => <StatusBadge status={r.status} variant={r.status === 'Open' ? 'warning' : r.status === 'In Progress' ? 'info' : r.status === 'Completed' ? 'success' : 'neutral'} /> },
  ];

  return (
    <div>
      <PageHeader title="Predictive Maintenance" description="AI-driven failure prediction and work order management" icon={<Wrench className="h-5 w-5" />} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <KpiCard title="Open Work Orders" value={open} delta="2" trend="up" icon={Wrench} accent="primary" subtitle="Active maintenance" />
        <KpiCard title="Critical Priority" value={critical} delta="1" trend="down" icon={ShieldAlert} accent="destructive" subtitle="Need immediate action" />
        <KpiCard title="Total Maintenance Cost" value={`$${fmt(totalCost)}`} delta="5.2%" trend="up" icon={DollarSign} accent="warning" />
        <KpiCard title="Avg Failure Probability" value={avgFail.toFixed(0)} unit="%" delta="3.1%" trend="down" icon={AlertTriangle} accent="info" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2 mb-4">
        <ChartCard title="Work Orders by Type" description="Maintenance strategy mix" bodyClassName="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byType} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(214,20%,90%)" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} cursor={{ fill: 'hsl(210,20%,96%)' }} />
              <Bar dataKey="value" name="Work Orders" radius={[4, 4, 0, 0]} barSize={48}>
                {byType.map((b, i) => <Cell key={i} fill={typeColors[b.name]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Machine Health vs Uptime" description="Bubble size = throughput" bodyClassName="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(214,20%,90%)" />
              <XAxis type="number" dataKey="health" name="Health" unit="" tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} domain={[0, 100]} label={{ value: 'Health Score', position: 'insideBottom', offset: -5, fontSize: 11, fill: 'hsl(215,16%,47%)' }} />
              <YAxis type="number" dataKey="uptime" name="Uptime" unit="%" tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} domain={[80, 100]} />
              <ZAxis type="number" dataKey="z" range={[60, 400]} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} cursor={{ strokeDasharray: '3 3' }} />
              <Scatter data={scatterData} fill="hsl(217,91%,38%)" fillOpacity={0.6} />
            </ScatterChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard title="Maintenance Work Orders" description={`${maintenance.length} work orders`} bodyClassName="pt-2">
        <DataTable columns={columns} data={maintenance} rowKey={(r) => r.id} />
      </ChartCard>
    </div>
  );
}
