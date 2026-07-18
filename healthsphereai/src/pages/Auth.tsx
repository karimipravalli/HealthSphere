import { useState } from 'react';
import { ShieldPlus, Mail, Lock, User as UserIcon, AlertCircle } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useRouter } from '../lib/router';
import { Button, Input, Label } from '../components/ui';

export function AuthPage() {
  const { signIn, signUp } = useAuth();
  const { navigate } = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    if (mode === 'register' && password.length < 6) {
      setError('Password must be at least 6 characters.');
      setBusy(false);
      return;
    }
    const res = mode === 'login'
      ? await signIn(email, password)
      : await signUp(email, password, name);
    setBusy(false);
    if (res.error) {
      setError(res.error);
    } else {
      navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-[var(--c-primary-50)] via-[var(--bg-app)] to-[var(--c-secondary-50)]">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center gap-2 mb-8">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[var(--c-primary-500)] to-[var(--c-secondary-600)] flex items-center justify-center text-white">
            <ShieldPlus size={24} />
          </div>
          <div>
            <p className="font-bold text-xl">HealthGuardian</p>
            <p className="text-xs text-[var(--text-muted)]">AI-Powered Wellness Platform</p>
          </div>
        </div>

        <div className="card p-7">
          <div className="flex bg-[var(--neutral-100)] rounded-lg p-1 mb-6">
            <button
              onClick={() => setMode('login')}
              className={`flex-1 py-2 text-sm font-semibold rounded-md transition-colors ${mode === 'login' ? 'bg-[var(--bg-card)] text-[var(--c-primary-700)] shadow-sm' : 'text-[var(--text-muted)]'}`}
            >
              Sign In
            </button>
            <button
              onClick={() => setMode('register')}
              className={`flex-1 py-2 text-sm font-semibold rounded-md transition-colors ${mode === 'register' ? 'bg-[var(--bg-card)] text-[var(--c-primary-700)] shadow-sm' : 'text-[var(--text-muted)]'}`}
            >
              Register
            </button>
          </div>

          <form onSubmit={submit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <Label htmlFor="name">Full Name</Label>
                <div className="relative">
                  <UserIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                  <Input id="name" type="text" value={name} onChange={(e) => setName(e.target.value)} required placeholder="Jane Doe" className="pl-9" />
                </div>
              </div>
            )}
            <div>
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" className="pl-9" />
              </div>
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="••••••••" className="pl-9" minLength={6} />
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 text-sm text-[var(--c-error-600)] bg-[var(--c-error-50)] px-3 py-2 rounded-lg">
                <AlertCircle size={16} /> {error}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </Button>
          </form>

          <p className="text-xs text-[var(--text-muted)] mt-4 text-center">
            By continuing you agree to keep your health data private. This is a demo platform — not medical advice.
          </p>
        </div>
      </div>
    </div>
  );
}
