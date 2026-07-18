import { ReactNode, useState } from 'react';
import {
  Activity, Users, HeartPulse, Brain, ShieldPlus, Siren, Carrot,
  Pill, CalendarDays, BarChart3, UserSquare, LayoutDashboard, User,
  Moon, Sun, Menu, X, LogOut, Heart,
} from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useRouter } from '../lib/router';

interface NavItem {
  path: string;
  label: string;
  icon: ReactNode;
  adminOnly?: boolean;
}

const NAV: NavItem[] = [
  { path: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
  { path: '/assessment', label: 'Health Assessment', icon: <Activity size={20} /> },
  { path: '/family', label: 'Family', icon: <Users size={20} /> },
  { path: '/women', label: "Women's Wellness", icon: <HeartPulse size={20} /> },
  { path: '/mental', label: 'Mental Wellness', icon: <Brain size={20} /> },
  { path: '/elder', label: 'Elder Care', icon: <Heart size={20} /> },
  { path: '/emergency', label: 'Emergency', icon: <Siren size={20} /> },
  { path: '/nutrition', label: 'Nutrition', icon: <Carrot size={20} /> },
  { path: '/medicine', label: 'Medicine', icon: <Pill size={20} /> },
  { path: '/appointments', label: 'Appointments', icon: <CalendarDays size={20} /> },
  { path: '/analytics', label: 'Analytics', icon: <BarChart3 size={20} /> },
  { path: '/profile', label: 'Profile', icon: <User size={20} /> },
  { path: '/admin', label: 'Admin', icon: <UserSquare size={20} />, adminOnly: true },
];

export function Layout({ children }: { children: ReactNode }) {
  const { profile, signOut } = useAuth();
  const { path, navigate } = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => (localStorage.getItem('theme') as 'light' | 'dark') || 'light');
  const [elderMode, setElderMode] = useState<boolean>(() => localStorage.getItem('elderMode') === 'true');

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
  };

  const toggleElder = () => {
    const next = !elderMode;
    setElderMode(next);
    document.documentElement.setAttribute('data-elder-mode', String(next));
    localStorage.setItem('elderMode', String(next));
  };

  // Apply theme on mount
  if (typeof window !== 'undefined') {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-elder-mode', String(elderMode));
  }

  const items = NAV.filter((n) => !n.adminOnly || profile?.role === 'admin');

  const Sidebar = (
    <aside className="w-64 shrink-0 h-full bg-[var(--bg-card)] border-r border-[var(--border)] flex flex-col">
      <div className="px-5 py-5 flex items-center gap-2 border-b border-[var(--border)]">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[var(--c-primary-500)] to-[var(--c-secondary-600)] flex items-center justify-center text-white">
          <ShieldPlus size={20} />
        </div>
        <div>
          <p className="font-bold text-[var(--text-primary)] leading-tight">HealthGuardian</p>
          <p className="text-xs text-[var(--text-muted)]">AI Wellness Platform</p>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {items.map((item) => {
          const active = path === item.path || path.startsWith(item.path + '/');
          return (
            <button
              key={item.path}
              onClick={() => {
                navigate(item.path);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-[var(--c-primary-50)] text-[var(--c-primary-700)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--neutral-100)]'
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          );
        })}
      </nav>
      <div className="p-3 border-t border-[var(--border)] space-y-2">
        <button
          onClick={toggleElder}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-[var(--text-secondary)] hover:bg-[var(--neutral-100)]"
        >
          <Heart size={16} /> Elder Mode: {elderMode ? 'On' : 'Off'}
        </button>
        <button
          onClick={toggleTheme}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-[var(--text-secondary)] hover:bg-[var(--neutral-100)]"
        >
          {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
        </button>
        <button
          onClick={signOut}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-[var(--c-error-600)] hover:bg-[var(--c-error-50)]"
        >
          <LogOut size={16} /> Sign Out
        </button>
      </div>
    </aside>
  );

  return (
    <div className="flex h-screen overflow-hidden">
      <div className="hidden md:block">{Sidebar}</div>

      {sidebarOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setSidebarOpen(false)} />
          <div className="absolute left-0 top-0 h-full">{Sidebar}</div>
        </div>
      )}

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="md:hidden flex items-center justify-between px-4 py-3 border-b border-[var(--border)] bg-[var(--bg-card)]">
          <button onClick={() => setSidebarOpen(true)}>
            <Menu size={22} />
          </button>
          <p className="font-bold">HealthGuardian</p>
          <button onClick={() => setSidebarOpen(false)}>
            <X size={22} className={sidebarOpen ? '' : 'hidden'} />
          </button>
        </header>

        <main className="flex-1 overflow-y-auto px-4 md:px-8 py-6">
          <div className="max-w-6xl mx-auto fade-in">{children}</div>
        </main>
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between mb-6 gap-4 flex-wrap">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-[var(--text-primary)]">{title}</h1>
        {subtitle && <p className="text-[var(--text-muted)] mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
