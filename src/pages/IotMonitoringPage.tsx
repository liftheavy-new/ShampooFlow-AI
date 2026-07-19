import { useMultiQuery } from '@/hooks/use-query';
import { PageHeader } from '@/components/PageHeader';
import { ChartCard } from '@/components/ChartCard';
import { KpiCard } from '@/components/KpiCard';
import { DataTable, type Column } from '@/components/DataTable';
import { StatusBadge } from '@/components/StatusBadge';
import { SkeletonGrid, SkeletonBlock } from '@/components/Loaders';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, PieChart, Pie, Legend,
} from 'recharts';
import { Cpu, Activity, AlertTriangle, Gauge, Thermometer, Radio } from 'lucide-react';

export default function IotMonitoringPage() {
  const { data, loading } = useMultiQuery<{ iot: any[]; machines: any[] }>({
    iot: { table: 'iot_sensors', builder: (q) => q.select('*, machines(name, type, factories(name))').order('last_reading_at', { ascending: false }) },
    machines: { table: 'machines' },
  });

  if (loading) {
    return (
      <div>
        <PageHeader title="IoT Monitoring" description="Live sensor telemetry across the manufacturing network" icon={<Cpu className="h-5 w-5" />} />
        <SkeletonGrid count={4} />
        <SkeletonBlock className="h-80 mt-6" />
      </div>
    );
  }

  const iot = data.iot ?? [];
  const machines = data.machines ?? [];

  const normal = iot.filter((s) => s.status === 'Normal').length;
  const warning = iot.filter((s) => s.status === 'Warning').length;
  const critical = iot.filter((s) => s.status === 'Critical').length;
  const offline = iot.filter((s) => s.status === 'Offline').length;

  const byMetric = iot.reduce((acc: Record<string, number>, s) => {
    acc[s.metric] = (acc[s.metric] || 0) + 1;
    return acc;
  }, {});
  const metricData = Object.entries(byMetric).map(([k, v]) => ({ name: k, value: v }));

  const statusData = [
    { name: 'Normal', value: normal, fill: 'hsl(142,71%,38%)' },
    { name: 'Warning', value: warning, fill: 'hsl(38,92%,50%)' },
    { name: 'Critical', value: critical, fill: 'hsl(0,72%,51%)' },
    { name: 'Offline', value: offline, fill: 'hsl(215,16%,55%)' },
  ].filter((s) => s.value > 0);

  const columns: Column<any>[] = [
    { key: 'sensor_code', header: 'Sensor', cell: (r) => <span className="font-mono text-xs font-medium">{r.sensor_code}</span> },
    { key: 'machine', header: 'Machine', cell: (r) => <span className="text-xs">{r.machines?.name ?? '—'}</span> },
    { key: 'factory', header: 'Factory', cell: (r) => <span className="text-xs text-muted-foreground">{r.machines?.factories?.name ?? '—'}</span> },
    { key: 'metric', header: 'Metric', cell: (r) => <span>{r.metric}</span> },
    { key: 'value', header: 'Current', cell: (r) => (
      <span className={`font-semibold tabular-nums ${r.status === 'Critical' ? 'text-destructive' : r.status === 'Warning' ? 'text-warning' : 'text-foreground'}`}>
        {r.current_value} <span className="text-xs text-muted-foreground font-normal">{r.unit}</span>
      </span>
    ) },
    { key: 'range', header: 'Threshold', cell: (r) => <span className="text-xs text-muted-foreground tabular-nums">{r.min_threshold}–{r.max_threshold} {r.unit}</span> },
    { key: 'status', header: 'Status', cell: (r) => <StatusBadge status={r.status} variant={r.status === 'Normal' ? 'success' : r.status === 'Warning' ? 'warning' : r.status === 'Critical' ? 'danger' : 'neutral'} /> },
    { key: 'last', header: 'Last Reading', cell: (r) => <span className="text-xs text-muted-foreground">{new Date(r.last_reading_at).toLocaleTimeString()}</span> },
  ];

  return (
    <div>
      <PageHeader title="IoT Monitoring" description="Live sensor telemetry across the manufacturing network" icon={<Cpu className="h-5 w-5" />} actions={<StatusBadge status="Live" variant="success" />} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <KpiCard title="Total Sensors" value={iot.length} icon={Radio} accent="primary" subtitle="Active telemetry" />
        <KpiCard title="Normal" value={normal} delta={`${((normal / iot.length) * 100).toFixed(0)}%`} trend="up" icon={Activity} accent="accent" />
        <KpiCard title="Warning / Critical" value={`${warning} / ${critical}`} delta={critical > 0 ? `${critical}` : ''} trend={critical > 0 ? 'down' : 'neutral'} icon={AlertTriangle} accent="warning" />
        <KpiCard title="Offline" value={offline} icon={Gauge} accent="destructive" subtitle="No signal" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3 mb-4">
        <ChartCard title="Sensor Status" description="Real-time distribution" className="lg:col-span-2" bodyClassName="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={statusData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(214,20%,90%)" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} cursor={{ fill: 'hsl(210,20%,96%)' }} />
              <Bar dataKey="value" name="Sensors" radius={[4, 4, 0, 0]} barSize={56}>
                {statusData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Sensors by Metric" description="Type distribution" bodyClassName="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={metricData} dataKey="value" nameKey="name" cx="50%" cy="45%" outerRadius={80} label={({ name }) => name} labelLine={false} fontSize={10}>
                {metricData.map((_, i) => <Cell key={i} fill={['hsl(217,91%,38%)', 'hsl(142,71%,38%)', 'hsl(199,89%,48%)', 'hsl(38,92%,50%)'][i % 4]} />)}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard title="Live Sensor Readings" description={`${iot.length} sensors streaming`} bodyClassName="pt-2">
        <DataTable columns={columns} data={iot} rowKey={(r) => r.id} />
      </ChartCard>
    </div>
  );
}
