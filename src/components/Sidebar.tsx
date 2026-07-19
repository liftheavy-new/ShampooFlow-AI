import { useState } from 'react';
import { NAV_ITEMS } from '@/lib/nav';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/utils';
import { Droplets, ChevronLeft, LogOut, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface SidebarProps {
  active: string;
  onNavigate: (id: string) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ active, onNavigate, collapsed, onToggleCollapse, mobileOpen, onCloseMobile }: SidebarProps) {
  const { user, signOut } = useAuth();

  return (
    <>
      {mobileOpen && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={onCloseMobile} />}

      <aside
        className={cn(
          'fixed lg:sticky top-0 z-40 h-screen bg-white border-r border-border/70 flex flex-col transition-[width,transform] duration-300 ease-in-out',
          collapsed ? 'lg:w-[72px]' : 'lg:w-[248px]',
          'w-[248px]',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Brand */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-border/70 shrink-0">
          <div className={cn('flex items-center gap-2.5 overflow-hidden', collapsed && 'lg:justify-center lg:w-full')}>
            <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-primary to-[hsl(200,89%,35%)] flex items-center justify-center shrink-0">
              <Droplets className="h-5 w-5 text-white" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="text-sm font-bold text-foreground leading-tight tracking-tight">ShampooFlow AI</div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Control Tower</div>
              </div>
            )}
          </div>
          <button className="lg:hidden text-muted-foreground" onClick={onCloseMobile}>
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto scrollbar-thin py-3 px-2">
          <div className={cn('px-2 mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground', collapsed && 'lg:hidden')}>
            Operations
          </div>
          <ul className="space-y-0.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = active === item.id;
              return (
                <li key={item.id}>
                  <button
                    onClick={() => onNavigate(item.id)}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      'w-full flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors group',
                      collapsed && 'lg:justify-center',
                      isActive
                        ? 'bg-primary/10 text-primary'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    )}
                  >
                    <Icon className={cn('h-[18px] w-[18px] shrink-0', isActive && 'text-primary')} />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                    {isActive && !collapsed && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Footer */}
        <div className="border-t border-border/70 p-3 shrink-0">
          <div className={cn('flex items-center', collapsed ? 'lg:flex-col lg:gap-2' : 'gap-2.5')}>
            <div className="h-9 w-9 rounded-full bg-primary/15 text-primary flex items-center justify-center text-xs font-bold shrink-0">
              {user?.email?.[0]?.toUpperCase() ?? 'O'}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium text-foreground truncate">{user?.email ?? 'operator@shampooflow.ai'}</div>
                <div className="text-[10px] text-muted-foreground">Operations Lead</div>
              </div>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-destructive shrink-0"
              onClick={signOut}
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Collapse toggle (desktop) */}
        <button
          onClick={onToggleCollapse}
          className="hidden lg:flex absolute -right-3 top-20 h-6 w-6 items-center justify-center rounded-full bg-white border border-border shadow-sm text-muted-foreground hover:text-primary transition-colors"
          title={collapsed ? 'Expand' : 'Collapse'}
        >
          <ChevronLeft className={cn('h-3.5 w-3.5 transition-transform', collapsed && 'rotate-180')} />
        </button>
      </aside>
    </>
  );
}
