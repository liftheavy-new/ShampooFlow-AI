import {
  BrainCircuit,
  Cpu,
  Factory,
  FlaskConical,
  Leaf,
  Package,
  Ship,
  Users,
  Warehouse,
  Wrench,
} from 'lucide-react';
import { useNavigation } from '@/lib/navigation';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';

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

export function OperationsGrid() {
  const { onNavigate } = useNavigation();

  return (
    <div className="mt-6">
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
  );
}