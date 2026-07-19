import {
  LayoutDashboard, TrendingUp, Boxes, Factory, Cpu, Wrench,
  Truck, Warehouse, Leaf, Bot, FlaskConical, Settings,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'demand-forecast', label: 'Demand Forecast', icon: TrendingUp },
  { id: 'inventory', label: 'Inventory', icon: Boxes },
  { id: 'production', label: 'Production', icon: Factory },
  { id: 'iot-monitoring', label: 'IoT Monitoring', icon: Cpu },
  { id: 'predictive-maintenance', label: 'Predictive Maintenance', icon: Wrench },
  { id: 'warehouse', label: 'Warehouse', icon: Warehouse },
  { id: 'carbon', label: 'Carbon Smart Solutions', icon: Leaf },
  { id: 'scenario-simulator', label: 'Scenario Simulator', icon: FlaskConical },
];
