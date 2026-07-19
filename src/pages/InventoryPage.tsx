import { useState } from 'react';
import { useMultiQuery } from '@/hooks/use-query';
import { PageHeader } from '@/components/PageHeader';
import { ChartCard } from '@/components/ChartCard';
import { KpiCard } from '@/components/KpiCard';
import { DataTable, type Column } from '@/components/DataTable';
import { StatusBadge, variantForStatus } from '@/components/StatusBadge';
import { SkeletonGrid, SkeletonBlock } from '@/components/Loaders';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, PieChart, Pie, Legend,
} from 'recharts';
import { Boxes, Package, AlertTriangle, DollarSign, Search } from 'lucide-react';

const fmt = (n: number) => new Intl.NumberFormat('en-US').format(Math.round(n));
const fmtK = (n: number) => n >= 1000 ? `${(n / 1000).toFixed(1)}K` : fmt(n);

export default function InventoryPage() {
  const { data, loading } = useMultiQuery<{ inventory: any[]; warehouses: any[] }>({
    inventory: { table: 'inventory', builder: (q) => q.select('*, warehouses(code, name)').order('quantity', { ascending: false }) },
    warehouses: { table: 'warehouses' },
  });
  const [typeFilter, setTypeFilter] = useState('all');
  const [search, setSearch] = useState('');

  if (loading) {
    return (
      <div>
        <PageHeader title="Inventory" description="Raw materials, packaging and finished goods across the network" icon={<Boxes className="h-5 w-5" />} />
        <SkeletonGrid count={4} />
        <SkeletonBlock className="h-80 mt-6" />
      </div>
    );
  }

  const inventory = data.inventory ?? [];
  const warehouses = data.warehouses ?? [];

  let filtered = inventory;
  if (typeFilter !== 'all') filtered = filtered.filter((i) => i.type === typeFilter);
  if (search) filtered = filtered.filter((i) => i.item_code.toLowerCase().includes(search.toLowerCase()) || i.description.toLowerCase().includes(search.toLowerCase()));

  const totalValue = inventory.reduce((s, i) => s + (i.quantity || 0) * (i.unit_cost || 0), 0);
  const lowStock = inventory.filter((i) => i.status === 'Low Stock' || i.status === 'Critical').length;
  const totalUnits = inventory.reduce((s, i) => s + (i.quantity || 0), 0);
  const avgFill = inventory.length ? inventory.filter((i) => i.quantity > i.reorder_point).length / inventory.length * 100 : 0;

  const byType = ['Raw Material', 'Packaging', 'Finished Goods'].map((t) => ({
    name: t,
    value: inventory.filter((i) => i.type === t).reduce((s, i) => s + i.quantity, 0),
  }));
  const typeColors = ['hsl(217,91%,38%)', 'hsl(199,89%,48%)', 'hsl(142,71%,38%)'];

  const byWarehouse = warehouses.map((w) => ({
    name: w.code,
    items: inventory.filter((i) => i.warehouses?.code === w.code).length,
  }));

  const statusVariant = (s: string) => variantForStatus(s === 'Critical' ? 'critical' : s === 'Low Stock' ? 'warning' : 'success');

  const columns: Column<any>[] = [
    { key: 'item_code', header: 'Item Code', cell: (r) => <span className="font-mono text-xs font-medium">{r.item_code}</span> },
    { key: 'description', header: 'Description', cell: (r) => <span className="text-foreground">{r.description}</span> },
    { key: 'type', header: 'Type', cell: (r) => <StatusBadge status={r.type} variant={r.type === 'Finished Goods' ? 'accent' : r.type === 'Packaging' ? 'info' : 'primary'} /> },
    { key: 'warehouse', header: 'Warehouse', cell: (r) => <span className="text-xs">{r.warehouses?.code ?? '—'}</span> },
    { key: 'quantity', header: 'Quantity', cell: (r) => <span className="font-semibold tabular-nums">{fmt(r.quantity)} <span className="text-xs text-muted-foreground font-normal">{r.unit}</span></span> },
    { key: 'reorder', header: 'Reorder Level', cell: (r) => (
      <div className="w-28">
        <Progress value={Math.min(100, (r.quantity / (r.reorder_point * 2)) * 100)} className="h-1.5" />
        <span className="text-[10px] text-muted-foreground">{fmt(r.reorder_point)} {r.unit}</span>
      </div>
    ) },
    { key: 'status', header: 'Status', cell: (r) => <StatusBadge status={r.status} variant={statusVariant(r.status)} /> },
  ];

  return (
    <div>
      <PageHeader
        title="Inventory"
        description="Raw materials, packaging and finished goods across the network"
        icon={<Boxes className="h-5 w-5" />}
        actions={
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-44 h-9"><SelectValue placeholder="All types" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              <SelectItem value="Raw Material">Raw Material</SelectItem>
              <SelectItem value="Packaging">Packaging</SelectItem>
              <SelectItem value="Finished Goods">Finished Goods</SelectItem>
            </SelectContent>
          </Select>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <KpiCard title="Inventory Value" value={`$${fmtK(totalValue)}`} delta="3.2%" trend="up" icon={DollarSign} accent="primary" subtitle="Total stock value" />
        <KpiCard title="Total Units" value={fmtK(totalUnits)} delta="1.5%" trend="up" icon={Package} accent="info" subtitle="Across all items" />
        <KpiCard title="Low / Critical Stock" value={lowStock} delta="2" trend="up" icon={AlertTriangle} accent="warning" subtitle="Need reorder" />
        <KpiCard title="Stock Health" value={avgFill.toFixed(0)} unit="%" delta="1.8%" trend="up" icon={Boxes} accent="accent" subtitle="Above reorder point" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3 mb-4">
        <ChartCard title="Stock by Type" description="Units per category" className="lg:col-span-2" bodyClassName="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byType} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(214,20%,90%)" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} axisLine={false} tickLine={false} tickFormatter={fmtK} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} formatter={(v: any) => fmt(v)} cursor={{ fill: 'hsl(210,20%,96%)' }} />
              <Bar dataKey="value" name="Units" radius={[4, 4, 0, 0]} barSize={48}>
                {byType.map((_, i) => <Cell key={i} fill={typeColors[i]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Items per Warehouse" description="Distribution" bodyClassName="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={byWarehouse} dataKey="items" nameKey="name" cx="50%" cy="45%" outerRadius={80} label={({ name }) => name} labelLine={false} fontSize={10}>
                {byWarehouse.map((_, i) => <Cell key={i} fill={['hsl(217,91%,38%)', 'hsl(142,71%,38%)', 'hsl(199,89%,48%)', 'hsl(38,92%,50%)', 'hsl(0,72%,51%)', 'hsl(280,65%,55%)', 'hsl(160,60%,40%)'][i % 7]} />)}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard
        title="Inventory Items"
        description={`${filtered.length} items`}
        bodyClassName="pt-2"
        actions={
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input placeholder="Search items..." value={search} onChange={(e) => setSearch(e.target.value)} className="h-8 w-48 pl-8 text-xs" />
          </div>
        }
      >
        <DataTable columns={columns} data={filtered} rowKey={(r) => r.id} />
      </ChartCard>
    </div>
  );
}
