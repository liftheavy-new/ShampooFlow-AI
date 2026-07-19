import { useLiveSensors, computeStatus } from '@/hooks/use-live-sensors';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import {
  Thermometer, Activity, Gauge, Beaker, Droplet, Package, Box,
  Brain, AlertTriangle, CheckCircle2, XCircle, Cpu,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface MachineCardProps {
  name: string;
  type: string;
  factory: string;
  icon: string;
  throughputPerHr: number;
  healthScore: number;
  uptimePct: number;
  baseSensors: { metric: string; unit: string; value: number; min: number; max: number }[];
}

const machineIconMap: Record<string, LucideIcon> = {
  'High-Shear Mixer': Beaker,
  'Rotary Filler': Droplet,
  'Capping Machine': Package,
  'Labeling Machine': Box,
  'Palletizer': Cpu,
};

const sensorIconMap: Record<string, LucideIcon> = {
  Temperature: Thermometer,
  Vibration: Activity,
  Speed: Gauge,
  Pressure: Gauge,
};

const statusConfig = {
  Healthy: { label: 'Healthy', variant: 'success', icon: CheckCircle2, color: 'text-accent', bg: 'bg-accent/10', border: 'border-accent/20', ring: 'ring-accent/20' },
  Warning: { label: 'Warning', variant: 'warning', icon: AlertTriangle, color: 'text-warning', bg: 'bg-warning/10', border: 'border-warning/20', ring: 'ring-warning/20' },
  Critical: { label: 'Critical', variant: 'danger', icon: XCircle, color: 'text-destructive', bg: 'bg-destructive/10', border: 'border-destructive/20', ring: 'ring-destructive/20' },
};

function generateRecommendation(sensors: any[], machineName: string, status: string): string | null {
  if (status === 'Healthy') return null;
  const temp = sensors.find((s) => s.metric === 'Temperature');
  const vib = sensors.find((s) => s.metric === 'Vibration');
  const issues: string[] = [];
  if (temp && temp.max > 0 && temp.value >= temp.max) issues.push(`temperature at ${temp.value}°C (limit ${temp.max}°C)`);
  else if (temp && temp.max > 0 && temp.value >= temp.max * 0.9) issues.push(`temperature trending high at ${temp.value}°C`);
  if (vib && vib.max > 0 && vib.value >= vib.max) issues.push(`vibration at ${vib.value} mm/s (limit ${vib.max} mm/s)`);
  else if (vib && vib.max > 0 && vib.value >= vib.max * 0.9) issues.push(`vibration trending high at ${vib.value} mm/s`);

  if (status === 'Critical') {
    if (issues.length) return `Critical: ${machineName} ${issues.join(' and ')}. Initiate emergency inspection and schedule preventive maintenance within 24 hours.`;
    return `Critical alert on ${machineName}. Initiate emergency inspection immediately.`;
  }
  if (status === 'Warning') {
    if (issues.length) return `${machineName} showing elevated ${issues.join(' and ')}. Schedule preventive maintenance within 48 hours to avoid failure.`;
    return `${machineName} requires attention. Schedule preventive maintenance within 48 hours.`;
  }
  return null;
}

export function MachineCard({ name, type, factory, icon, throughputPerHr, healthScore, uptimePct, baseSensors }: MachineCardProps) {
  const { sensors, status, fluctuating } = useLiveSensors(baseSensors);
  const cfg = statusConfig[status];
  const StatusIcon = cfg.icon;
  const MachineIcon = machineIconMap[icon] ?? machineIconMap[type] ?? Cpu;
  const recommendation = generateRecommendation(sensors, name, status);

  // Today's bottles produced (simulated based on throughput and hours elapsed)
  const hoursElapsed = new Date().getHours() + new Date().getMinutes() / 60;
  const bottlesToday = Math.round(throughputPerHr * Math.min(hoursElapsed, 8) * (uptimePct / 100));

  return (
    <div className={cn('rounded-xl border bg-card overflow-hidden transition-all duration-300', cfg.border, fluctuating && 'ring-2', cfg.ring)}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border/60">
        <div className="flex items-center gap-3 min-w-0">
          <div className={cn('h-10 w-10 rounded-lg flex items-center justify-center shrink-0', cfg.bg)}>
            <MachineIcon className={cn('h-5 w-5', cfg.color)} />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-foreground truncate">{name}</div>
            <div className="text-[11px] text-muted-foreground truncate">{type} · {factory}</div>
          </div>
        </div>
        <div className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium shrink-0', cfg.bg, cfg.border, cfg.color)}>
          <StatusIcon className="h-3.5 w-3.5" />
          {cfg.label}
        </div>
      </div>

      {/* Sensor readings */}
      <div className="p-4 space-y-3">
        {sensors.map((s) => {
          const SensorIcon = sensorIconMap[s.metric] ?? Gauge;
          const sStatus = computeStatus(s.value, s.max);
          const pct = s.max > 0 ? Math.min(100, (s.value / s.max) * 100) : 0;
          const barColor = sStatus === 'critical' ? '[&>div]:bg-destructive' : sStatus === 'warning' ? '[&>div]:bg-warning' : '[&>div]:bg-primary';
          const valueColor = sStatus === 'critical' ? 'text-destructive' : sStatus === 'warning' ? 'text-warning' : 'text-foreground';
          return (
            <div key={s.metric}>
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-1.5">
                  <SensorIcon className={cn('h-3.5 w-3.5', sStatus === 'critical' ? 'text-destructive' : sStatus === 'warning' ? 'text-warning' : 'text-muted-foreground')} />
                  <span className="text-xs font-medium text-foreground">{s.metric}</span>
                </div>
                <span className={cn('text-sm font-bold tabular-nums transition-colors', valueColor, fluctuating && 'animate-pulse')}>
                  {s.value.toFixed(1)}<span className="text-xs text-muted-foreground font-normal ml-0.5">{s.unit}</span>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Progress value={pct} className={cn('h-1.5 flex-1', barColor)} />
                <span className="text-[10px] text-muted-foreground tabular-nums w-20 text-right">limit {s.max}{s.unit}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Stats footer */}
      <div className="grid grid-cols-3 gap-px bg-border/40 border-t border-border/60">
        <div className="bg-card p-3 text-center">
          <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Throughput</div>
          <div className="text-sm font-bold tabular-nums text-foreground">{Math.round(throughputPerHr).toLocaleString()}/hr</div>
        </div>
        <div className="bg-card p-3 text-center">
          <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Bottles Today</div>
          <div className="text-sm font-bold tabular-nums text-primary">{bottlesToday.toLocaleString()}</div>
        </div>
        <div className="bg-card p-3 text-center">
          <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Health</div>
          <div className={cn('text-sm font-bold tabular-nums', healthScore < 60 ? 'text-destructive' : healthScore < 80 ? 'text-warning' : 'text-accent')}>{healthScore.toFixed(0)}/100</div>
        </div>
      </div>

      {/* AI recommendation */}
      {recommendation && (
        <div className={cn('flex items-start gap-2.5 p-3 border-t', cfg.bg, cfg.border)}>
          <Brain className={cn('h-4 w-4 shrink-0 mt-0.5', cfg.color)} />
          <div>
            <div className={cn('text-[10px] font-semibold uppercase tracking-wider mb-0.5', cfg.color)}>AI Recommendation</div>
            <p className="text-xs text-foreground leading-snug">{recommendation}</p>
          </div>
        </div>
      )}
    </div>
  );
}
