import { useState } from 'react';
import { Sidebar } from '@/components/Sidebar';
import { Topbar } from '@/components/Topbar';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useQuery } from '@/hooks/use-query';
import { StatusBadge, variantForStatus } from '@/components/StatusBadge';
import { Bell } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

interface AppShellProps {
  active: string;
  onNavigate: (id: string) => void;
  children: React.ReactNode;
}

export function AppShell({ active, onNavigate, children }: AppShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);

  const { data: alerts } = useQuery<any[]>('alerts', (q) =>
    q.select('*').order('created_at', { ascending: false }).limit(50)
  );

  const handleNavigate = (id: string) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar
        active={active}
        onNavigate={handleNavigate}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Topbar active={active} onOpenMobile={() => setMobileOpen(true)} onOpenAlerts={() => setAlertsOpen(true)} />
        <main className="flex-1 p-4 lg:p-6 overflow-x-hidden">
          <div key={active} className="animate-in-fade max-w-[1600px] mx-auto">
            {children}
          </div>
        </main>
      </div>

      <Sheet open={alertsOpen} onOpenChange={setAlertsOpen}>
        <SheetContent className="w-full sm:max-w-md p-0">
          <SheetHeader className="px-5 py-4 border-b border-border">
            <SheetTitle className="flex items-center gap-2 text-base">
              <Bell className="h-4 w-4" />
              Active Alerts
              {alerts && <span className="text-xs font-normal text-muted-foreground">({alerts.length})</span>}
            </SheetTitle>
          </SheetHeader>
          <ScrollArea className="h-[calc(100vh-64px)]">
            <div className="p-3 space-y-2">
              {alerts?.length === 0 && (
                <div className="text-center text-sm text-muted-foreground py-8">No active alerts</div>
              )}
              {alerts?.map((a) => (
                <div key={a.id} className="rounded-lg border border-border/70 p-3 bg-card hover:bg-muted/40 transition-colors">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <StatusBadge status={a.severity} variant={variantForStatus(a.severity === 'Critical' ? 'critical' : a.severity === 'Warning' ? 'warning' : 'info')} />
                    <span className="text-[10px] text-muted-foreground">{new Date(a.created_at).toLocaleString()}</span>
                  </div>
                  <div className="text-xs font-medium text-foreground mb-1">{a.source} — {a.category}</div>
                  <div className="text-xs text-muted-foreground">{a.message}</div>
                  {a.recommended_action && (
                    <div className="mt-2 text-xs text-primary bg-primary/5 rounded px-2 py-1.5 border border-primary/10">
                      → {a.recommended_action}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </ScrollArea>
        </SheetContent>
      </Sheet>
    </div>
  );
}
