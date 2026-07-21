import { useState } from 'react';
import { AuthProvider, useAuth } from '@/lib/auth';
import LoginPage from '@/pages/LoginPage';
import { AppShell } from '@/components/AppShell';
import { LoadingState } from '@/components/Loaders';
import { Droplets } from 'lucide-react';
import { NavigationContext } from '@/lib/navigation';

import DashboardPage from '@/pages/DashboardPage';
import DemandForecastPage from '@/pages/DemandForecastPage';
import InventoryPage from '@/pages/InventoryPage';
import ProductionPage from '@/pages/ProductionPage';
import IotMonitoringPage from '@/pages/IotMonitoringPage';
import PredictiveMaintenancePage from '@/pages/PredictiveMaintenancePage';
import WarehousePage from '@/pages/WarehousePage';
import CarbonPage from '@/pages/CarbonPage';
import ScenarioSimulatorPage from '@/pages/ScenarioSimulatorPage';

const PAGES: Record<string, () => JSX.Element> = {
  'dashboard': DashboardPage,
  'demand-forecast': DemandForecastPage,
  'inventory': InventoryPage,
  'production': ProductionPage,
  'iot-monitoring': IotMonitoringPage,
  'predictive-maintenance': PredictiveMaintenancePage,
  'warehouse': WarehousePage,
  'carbon': CarbonPage,
  'scenario-simulator': ScenarioSimulatorPage,
};

function Shell() {
  const { session, loading } = useAuth();
  const [active, setActive] = useState('dashboard');

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white gap-3">
        <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary to-[hsl(200,89%,35%)] flex items-center justify-center">
          <Droplets className="h-6 w-6 text-white" />
        </div>
        <div className="text-sm text-muted-foreground">Loading ShampooFlow AI...</div>
      </div>
    );
  }

  if (!session) return <LoginPage />;

  const Page = PAGES[active] ?? DashboardPage;

  return (
    <NavigationContext.Provider value={{ onNavigate: setActive }}>
      <AppShell active={active} onNavigate={setActive}>
        <Page />
      </AppShell>
    </NavigationContext.Provider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}
