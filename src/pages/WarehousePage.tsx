import { useMultiQuery } from '@/hooks/use-query';
import { PageHeader } from '@/components/PageHeader';
import { ChartCard } from '@/components/ChartCard';
import { KpiCard } from '@/components/KpiCard';
import { DataTable, type Column } from '@/components/DataTable';
import { StatusBadge } from '@/components/StatusBadge';
import { SkeletonGrid, SkeletonBlock } from '@/components/Loaders';
import { Progress } from '@/components/ui/progress';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell,
} from 'recharts';
import { Warehouse, Boxes, Thermometer, Cpu } from 'lucide-react';

const fmt = (n: number) => new Intl.NumberFormat('en-US').format(Math.round(n));

export default function WarehousePage() {
  const { data, loading } = useMultiQuery<{ warehouses: any[]; inventory: any[] }>({
    warehouses: { table: 'warehouses' },
    inventory: { table: 'inventory', builder: (q) => q.select('*, warehouses(code)') },
  });

  if (loading) {
    return (
      <div>
        <PageHeader title="Warehouse" description="Distribution center capacity and storage conditions" icon={<Warehouse className="h-5 w-5" />} />
        <SkeletonGrid count={4} />
        <SkeletonBlock className="h-80 mt-6" />
      </div>
    );
  }

  const warehouses = data.warehouses ?? [];
  const inventory = data.inventory ?? [];

  const totalCapacity = warehouses.reduce((s, w) => s + w.capacity_pallets, 0);
  const totalOccupied = warehouses.reduce((s, w) => s + w.occupied_pallets, 0);
  const avgUtil = (totalOccupied / totalCapacity) * 100;
  const avgTemp = warehouses.reduce((s, w) => s + w.temperature_c, 0) / (warehouses.length || 1);
  const automated = warehouses.filter((w) => w.automation_level === 'Automated').length;

  const utilData = warehouses.map((w) => ({
    name: w.code,
    occupied: w.occupied_pallets,
    capacity: w.capacity_pallets,
    util: Math.round((w.occupied_pallets / w.capacity_pallets) * 100),
  }));

  const columns: Column<any>[] = [
    { key: 'code', header: 'Code', cell: (r) => <span className="font-mono text-xs font-medium">{r.code}</span> },
    { key: 'name', header: 'Warehouse', cell: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'location', header: 'Location', cell: (r) => <span className="text-xs">{r.location}, {r.country}</span> },
    { key: 'util', header: 'Occupancy', cell: (r) => (
      <div className="w-28">
        <Progress value={(r.occupied_pallets / r.capacity_pallets) * 100} className={`h-1.5 ${r.occupied_pallets / r.capacity_pallets > 0.9 ? '[&>div]:bg-warning' : ''}`} />
        <span className="text-[10px] text-muted-foreground">{fmt(r.occupied_pallets)} / {fmt(r.capacity_pallets)} pallets</span>
      </div>
    ) },
    { key: 'temp', header: 'Temp', cell: (r) => <span className="tabular-nums">{r.temperature_c.toFixed(1)}°C</span> },
    { key: 'automation', header: 'Automation', cell: (r) => <StatusBadge status={r.automation_level} variant={r.automation_level === 'Automated' ? 'accent' : r.automation_level === 'Semi-Automated' ? 'info' : 'neutral'} /> },
    { key: 'status', header: 'Status', cell: (r) => <StatusBadge status={r.status} variant="success" /> },
  ];

  return (
    <div>
      <PageHeader title="Warehouse" description="Distribution center capacity and storage conditions" icon={<Warehouse className="h-5 w-5" />} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <KpiCard title="Total Pallets" value={fmt(totalOccupied)} unit={`/ ${fmt(totalCapacity)}`} icon={Boxes} accent="primary" subtitle="Occupied / capacity" />
        <KpiCard title="Avg Utilization" value={avgUtil.toFixed(1)} unit="%" delta="2.1%" trend="up" icon={Warehouse} accent="info" />
        <KpiCard title="Avg Temperature" value={avgTemp.toFixed(1)} unit="°C" icon={Thermometer} accent="accent" subtitle="Climate controlled" />
        <KpiCard title="Automated DCs" value={automated} unit={`/ ${warehouses.length}`} icon={Cpu} accent="warning" subtitle="Fully automated" />
      </div>

      <ChartCard title="Warehouse Occupancy" description="Pallets occupied vs capacity" className="mb-4" bodyClassName="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={utilData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(214,20%,90%)" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} angle={-20} textAnchor="end" height={50} />
            <YAxis tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} tickFormatter={fmt} />
            <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} formatter={(v: any) => fmt(v)} cursor={{ fill: 'hsl(210,20%,96%)' }} />
            <Bar dataKey="occupied" name="Occupied" stackId="a" fill="hsl(217,91%,38%)" radius={[0, 0, 0, 0]} barSize={36} />
            <Bar dataKey="capacity" name="Available" stackId="a" fill="hsl(214,20%,90%)" radius={[4, 4, 0, 0]} barSize={36} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Distribution Centers" description={`${warehouses.length} warehouses`} bodyClassName="pt-2">
        <DataTable columns={columns} data={warehouses} rowKey={(r) => r.id} />
      </ChartCard>
    </div>
  );
}
