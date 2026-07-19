import { useState } from 'react';
import { useAuth } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Droplets, Loader2, ShieldCheck, Lock, Mail } from 'lucide-react';

export default function LoginPage() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('operator@shampooflow.ai');
  const [password, setPassword] = useState('ShampooFlow2024!');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error } = await signIn(email, password);
    if (error) setError(error);
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex bg-white">
      {/* Left brand panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gradient-to-br from-[hsl(217,91%,28%)] via-[hsl(217,91%,34%)] to-[hsl(200,89%,30%)]">
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 20% 30%, white 1px, transparent 1px), radial-gradient(circle at 70% 60%, white 1px, transparent 1px)', backgroundSize: '48px 48px' }} />
        <div className="relative z-10 flex flex-col justify-between p-12 text-white w-full">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center ring-1 ring-white/30">
              <Droplets className="h-6 w-6" />
            </div>
            <div>
              <div className="text-lg font-semibold tracking-tight">ShampooFlow AI</div>
              <div className="text-xs text-white/70">Digital Twin & Control Tower</div>
            </div>
          </div>
          <div className="space-y-5 max-w-md">
            <h1 className="text-4xl font-bold leading-tight tracking-tight">
              The intelligent supply chain for shampoo manufacturing.
            </h1>
            <p className="text-white/80 text-lg leading-relaxed">
              AI-powered demand forecasting, predictive maintenance, and carbon
              optimization across six global factories in a single control tower.
            </p>
            <div className="grid grid-cols-3 gap-4 pt-4">
              {[
                ['6', 'Factories'],
                ['11', 'SKUs'],
                ['94.2%', 'Avg OEE'],
              ].map(([v, l]) => (
                <div key={l} className="rounded-xl bg-white/10 backdrop-blur px-4 py-3 ring-1 ring-white/20">
                  <div className="text-2xl font-bold">{v}</div>
                  <div className="text-xs text-white/70">{l}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="text-xs text-white/60">
            © 2024 ShampooFlow AI — Enterprise Operations Platform
          </div>
        </div>
      </div>

      {/* Right login form */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md animate-in-fade">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center">
              <Droplets className="h-5 w-5 text-white" />
            </div>
            <div className="text-lg font-semibold text-foreground">ShampooFlow AI</div>
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Sign in to your workspace</h2>
            <p className="text-sm text-muted-foreground mt-1.5">
              Enter your operator credentials to access the control tower.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9"
                  placeholder="operator@shampooflow.ai"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            {error && (
              <div className="rounded-lg bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm text-destructive">
                {error}
              </div>
            )}

            <Button type="submit" disabled={loading} className="w-full h-11 text-sm font-medium">
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Signing in...
                </>
              ) : (
                'Sign in'
              )}
            </Button>
          </form>

          <div className="mt-8 flex items-center gap-2 text-xs text-muted-foreground justify-center">
            <ShieldCheck className="h-4 w-4 text-accent" />
            Sign-up is disabled. Contact your administrator for access.
          </div>

          <div className="mt-6 rounded-lg bg-muted/60 border border-border px-4 py-3 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">Demo credentials</span> are pre-filled.
            Click <span className="font-medium text-foreground">Sign in</span> to continue.
          </div>
        </div>
      </div>
    </div>
  );
}
