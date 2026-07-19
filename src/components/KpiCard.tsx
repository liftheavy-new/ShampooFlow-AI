import { Card, CardContent } from '@/components/ui/card';
import { type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

type Trend = 'up' | 'down' | 'neutral';

interface KpiCardProps {
  title: string;
  value: string | number;
  unit?: string;
  delta?: string;
  trend?: Trend;
  icon: LucideIcon;
  accent?: 'primary' | 'accent' | 'warning' | 'info' | 'destructive';
  subtitle?: string;
}

const accentMap: Record<NonNullable<KpiCardProps['accent']>, string> = {
  primary: 'bg-primary/10 text-primary',
  accent: 'bg-accent/10 text-accent',
  warning: 'bg-warning/10 text-warning',
  info: 'bg-info/10 text-info',
  destructive: 'bg-destructive/10 text-destructive',
};

const trendMap: Record<Trend, string> = {
  up: 'text-accent',
  down: 'text-destructive',
  neutral: 'text-muted-foreground',
};

export function KpiCard({ title, value, unit, delta, trend = 'neutral', icon: Icon, accent = 'primary', subtitle }: KpiCardProps) {
  return (
    <Card className="overflow-hidden border-border/70 hover:shadow-md hover:shadow-black/[0.03] transition-all duration-200">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-1 min-w-0">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider truncate">{title}</p>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-bold tracking-tight text-foreground tabular-nums">{value}</span>
              {unit && <span className="text-sm text-muted-foreground font-medium">{unit}</span>}
            </div>
            {subtitle && <p className="text-xs text-muted-foreground truncate">{subtitle}</p>}
          </div>
          <div className={cn('h-10 w-10 rounded-lg flex items-center justify-center shrink-0', accentMap[accent])}>
            <Icon className="h-5 w-5" />
          </div>
        </div>
        {delta && (
          <div className="mt-3 flex items-center gap-1.5">
            <span className={cn('text-xs font-semibold tabular-nums', trendMap[trend])}>
              {trend === 'up' && '▲'}
              {trend === 'down' && '▼'}
              {trend === 'neutral' && '–'}
              {' '}
              {delta}
            </span>
            <span className="text-xs text-muted-foreground">vs last period</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
