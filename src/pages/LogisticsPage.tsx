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
import { Truck, Package, MapPin, Leaf, Clock } from 'lucide-react';

const fmt = (n: number) => new Intl.NumberFormat('en-US').format(Math.round(n));

export default function LogisticsPage() {
  const { data, loading } = useMultiQuery<{ shipments: any[]; routes: any[] }>({
    shipments: { table: 'shipments', builder: (q) => q.select('*, warehouses(code, name)').order('created_at', { ascending: false }) },
    routes: { table: 'routes', builder: (q) => q.order('distance_km', { ascending: false }) },
  });

  if (loading) {
    return (
      <div>
        <PageHeader title="Logistics" description="Outbound shipments, carrier performance and route optimization" icon={<Truck className="h-5 w-5" />} />
        <SkeletonGrid count={4} />
        <div className="grid gap-4 lg:grid-cols-2 mt-6"><SkeletonBlock className="h-80" /><SkeletonBlock className="h-80" /></div>
      </div>
    );
  }

  const shipments = data.shipments ?? [];
  const routes = data.routes ?? [];

  const inTransit = shipments.filter((s) => s.status === 'In Transit').length;
  const delivered = shipments.filter((s) => s.status === 'Delivered').length;
  const totalUnits = shipments.reduce((s, x) => s + x.units, 0);
  const totalCO2 = shipments.reduce((s, x) => s + x.co2_kg, 0);
  const totalCost = shipments.reduce((s, x) => s + x.cost, 0);

  const byMode = ['Road', 'Sea', 'Air'].map((m) => ({
    name: m,
    value: shipments.filter((s) => s.mode === m).length,
  })).filter((x) => x.value > 0);
  const modeColors: Record<string, string> = { Road: 'hsl(217,91%,38%)', Sea: 'hsl(199,89%,48%)', Air: 'hsl(38,92%,50%)' };

  const routeBars = routes.slice(0, 8).map((r) => ({
    name: r.route_code,
    distance: Math.round(r.distance_km),
    reliability: Math.round(r.reliability_pct),
  }));

  const shipColumns: Column<any>[] = [
    { key: 'code', header: 'Shipment', cell: (r) => <span className="font-mono text-xs font-medium">{r.shipment_code}</span> },
    { key: 'origin', header: 'Origin', cell: (r) => <span className="text-xs">{r.warehouses?.code ?? '—'}</span> },
    { key: 'dest', header: 'Destination', cell: (r) => <span className="text-xs">{r.destination}</span> },
    { key: 'carrier', header: 'Carrier', cell: (r) => <span className="text-xs">{r.carrier}</span> },
    { key: 'mode', header: 'Mode', cell: (r) => <StatusBadge status={r.mode} variant={r.mode === 'Road' ? 'primary' : r.mode === 'Sea' ? 'info' : 'warning'} /> },
    { key: 'units', header: 'Units', cell: (r) => <span className="tabular-nums">{fmt(r.units)}</span> },
    { key: 'co2', header: 'CO₂', cell: (r) => <span className="tabular-nums text-xs">{fmt(r.co2_kg)} kg</span> },
    { key: 'cost', header: 'Cost', cell: (r) => <span className="tabular-nums">${fmt(r.cost)}</span> },
    { key: 'status', header: 'Status', cell: (r) => <StatusBadge status={r.status} variant={r.status === 'Delivered' ? 'success' : r.status === 'In Transit' ? 'warning' : 'info'} /> },
  ];

  const routeColumns: Column<any>[] = [
    { key: 'code', header: 'Route', cell: (r) => <span className="font-mono text-xs font-medium">{r.route_code}</span> },
    { key: 'origin', header: 'Origin', cell: (r) => <span className="text-xs">{r.origin}</span> },
    { key: 'dest', header: 'Destination', cell: (r) => <span className="text-xs">{r.destination}</span> },
    { key: 'distance', header: 'Distance', cell: (r) => <span className="tabular-nums">{fmt(r.distance_km)} km</span> },
    { key: 'duration', header: 'Duration', cell: (r) => <span className="tabular-nums">{r.duration_hrs}h</span> },
    { key: 'mode', header: 'Mode', cell: (r) => <StatusBadge status={r.mode} variant={r.mode === 'Road' ? 'primary' : r.mode === 'Sea' ? 'info' : 'warning'} /> },
    { key: 'co2', header: 'CO₂/unit', cell: (r) => <span className="tabular-nums text-xs">{r.co2_per_unit_kg} kg</span> },
    { key: 'reliability', header: 'Reliability', cell: (r) => <span className="tabular-nums">{r.reliability_pct.toFixed(1)}%</span> },
  ];

  return (
    <div>
      <PageHeader title="Logistics" description="Outbound shipments, carrier performance and route optimization" icon={<Truck className="h-5 w-5" />} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <KpiCard title="In Transit" value={inTransit} delta="2" trend="up" icon={Truck} accent="warning" subtitle="Active shipments" />
        <KpiCard title="Delivered" value={delivered} delta="3" trend="up" icon={Package} accent="accent" subtitle="This period" />
        <KpiCard title="Total Units Shipped" value={fmt(totalUnits)} delta="6.4%" trend="up" icon={MapPin} accent="primary" />
        <KpiCard title="Logistics CO₂" value={fmt(totalCO2)} unit="kg" delta="2.1%" trend="down" icon={Leaf} accent="info" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3 mb-4">
        <ChartCard title="Shipments by Mode" description="Transport mode mix" bodyClassName="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={byMode} dataKey="value" nameKey="name" cx="50%" cy="45%" outerRadius={80} label={({ name }) => name} labelLine={false} fontSize={11}>
                {byMode.map((entry, i) => <Cell key={i} fill={modeColors[entry.name]} />)}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Route Distance & Reliability" description="Top routes" className="lg:col-span-2" bodyClassName="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={routeBars} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(214,20%,90%)" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} angle={-20} textAnchor="end" height={50} />
              <YAxis yAxisId="left" tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} unit="%" />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} cursor={{ fill: 'hsl(210,20%,96%)' }} />
              <Bar yAxisId="left" dataKey="distance" name="Distance (km)" fill="hsl(217,91%,38%)" radius={[4, 4, 0, 0]} barSize={20} />
              <Bar yAxisId="right" dataKey="reliability" name="Reliability" fill="hsl(142,71%,38%)" radius={[4, 4, 0, 0]} barSize={20} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard title="Active Shipments" description={`${shipments.length} shipments`} className="mb-4" bodyClassName="pt-2">
        <DataTable columns={shipColumns} data={shipments} rowKey={(r) => r.id} />
      </ChartCard>

      <ChartCard title="Optimized Routes" description={`${routes.length} routes`} bodyClassName="pt-2">
        <DataTable columns={routeColumns} data={routes} rowKey={(r) => r.id} />
      </ChartCard>
    </div>
  );
}
