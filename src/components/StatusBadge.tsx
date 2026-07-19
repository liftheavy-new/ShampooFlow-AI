import { cn } from '@/lib/utils';

type Variant = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'primary' | 'accent';

interface StatusBadgeProps {
  status: string;
  variant?: Variant;
  className?: string;
  dot?: boolean;
}

const variantMap: Record<Variant, string> = {
  success: 'bg-accent/10 text-accent border-accent/20',
  warning: 'bg-warning/10 text-warning border-warning/20',
  danger: 'bg-destructive/10 text-destructive border-destructive/20',
  info: 'bg-info/10 text-info border-info/20',
  neutral: 'bg-muted text-muted-foreground border-border',
  primary: 'bg-primary/10 text-primary border-primary/20',
  accent: 'bg-accent/10 text-accent border-accent/20',
};

const dotMap: Record<Variant, string> = {
  success: 'bg-accent',
  warning: 'bg-warning',
  danger: 'bg-destructive',
  info: 'bg-info',
  neutral: 'bg-muted-foreground',
  primary: 'bg-primary',
  accent: 'bg-accent',
};

export function StatusBadge({ status, variant = 'neutral', className, dot = true }: StatusBadgeProps) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap', variantMap[variant], className)}>
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', dotMap[variant])} />}
      {status}
    </span>
  );
}

export function variantForStatus(status: string): Variant {
  const s = status.toLowerCase();
  if (['active', 'operational', 'running', 'normal', 'in stock', 'completed', 'delivered', 'resolved', 'success', 'up'].includes(s)) return 'success';
  if (['warning', 'low stock', 'scheduled', 'in progress', 'in transit', 'pending', 'open'].includes(s)) return 'warning';
  if (['critical', 'down', 'offline', 'error', 'failed', 'overdue'].includes(s)) return 'danger';
  if (['info'].includes(s)) return 'info';
  if (['stable'].includes(s)) return 'neutral';
  return 'neutral';
}
