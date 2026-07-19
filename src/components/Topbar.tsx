import { NAV_ITEMS } from '@/lib/nav';
import { Menu, Search, Bell, AlertTriangle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useQuery } from '@/hooks/use-query';
import { Badge } from '@/components/ui/badge';

interface TopbarProps {
  active: string;
  onOpenMobile: () => void;
  onOpenAlerts: () => void;
}

export function Topbar({ active, onOpenMobile, onOpenAlerts }: TopbarProps) {
  const item = NAV_ITEMS.find((n) => n.id === active);
  const { data: alerts } = useQuery<any[]>('alerts', (q) => q.select('*').eq('status', 'Open').order('created_at', { ascending: false }));
  const openCount = alerts?.filter((a) => a.severity === 'Critical').length ?? 0;

  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' });

  return (
    <header className="sticky top-0 z-20 h-16 bg-white/85 backdrop-blur-md border-b border-border/70 flex items-center gap-3 px-4 lg:px-6">
      <button className="lg:hidden text-muted-foreground" onClick={onOpenMobile}>
        <Menu className="h-5 w-5" />
      </button>

      <div className="min-w-0">
        <h2 className="text-sm font-semibold text-foreground truncate leading-tight">{item?.label ?? 'Dashboard'}</h2>
        <p className="text-[11px] text-muted-foreground hidden sm:block">{dateStr}</p>
      </div>

      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <div className="relative hidden md:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search SKUs, machines, shipments..."
            className="h-9 w-64 pl-9 bg-muted/50 border-transparent focus-visible:bg-background"
          />
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="relative h-9 w-9"
          onClick={onOpenAlerts}
          title="Alerts"
        >
          <Bell className="h-[18px] w-[18px] text-muted-foreground" />
          {openCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 rounded-full bg-destructive text-white text-[10px] font-bold flex items-center justify-center">
              {openCount}
            </span>
          )}
        </Button>

        <div className="hidden sm:flex items-center gap-2 pl-3 border-l border-border">
          <div className="h-9 w-9 rounded-full bg-primary/15 text-primary flex items-center justify-center text-xs font-bold">
            O
          </div>
          <div className="hidden lg:block">
            <div className="text-xs font-medium text-foreground leading-tight">Operator</div>
            <div className="text-[10px] text-muted-foreground">ShampooFlow AI</div>
          </div>
        </div>
      </div>
    </header>
  );
}

export function AlertsBadge({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <Badge variant="destructive" className="ml-2">
      <AlertTriangle className="h-3 w-3 mr-1" />
      {count}
    </Badge>
  );
}
