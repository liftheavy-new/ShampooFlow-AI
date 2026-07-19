import { cn } from '@/lib/utils';

export function LoadingState({ message = 'Loading...' }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
      <div className="h-8 w-8 rounded-full border-2 border-primary/20 border-t-primary animate-spin mb-3" />
      <p className="text-sm">{message}</p>
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-destructive">
      <p className="text-sm font-medium">Failed to load data</p>
      <p className="text-xs text-muted-foreground mt-1">{message}</p>
    </div>
  );
}

export function SkeletonGrid({ count = 4, className }: { count?: number; className?: string }) {
  return (
    <div className={cn('grid gap-4 sm:grid-cols-2 lg:grid-cols-4', className)}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="h-[112px] rounded-xl bg-muted/50 animate-pulse" />
      ))}
    </div>
  );
}

export function SkeletonBlock({ className }: { className?: string }) {
  return <div className={cn('rounded-xl bg-muted/50 animate-pulse', className)} />;
}
