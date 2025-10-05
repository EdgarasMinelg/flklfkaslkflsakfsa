import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Home, Users, Calendar, DollarSign, Settings, LogOut, Sparkles, Truck } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { role, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const isOperative = role === 'operative';

  const adminManagerNav = [
    { to: '/dashboard', icon: Home, label: 'Dashboard' },
    { to: '/jobs', icon: Calendar, label: 'Jobs' },
    { to: '/customers', icon: Users, label: 'Customers' },
    { to: '/invoicing', icon: DollarSign, label: 'Invoicing' },
    { to: '/settings', icon: Settings, label: 'Settings' },
  ];

  const operativeNav = [
    { to: '/operative', icon: Calendar, label: 'Jobs Today' },
  ];

  const navItems = isOperative ? operativeNav : adminManagerNav;

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-50">
      <div
        className="fixed inset-0 -z-20"
        style={{
          backgroundColor: '#0a0a0a',
          backgroundImage:
            'radial-gradient(ellipse 65% 90% at 12% -10%, rgba(255,255,255,0.06), transparent 62%), radial-gradient(ellipse 45% 65% at 88% -20%, rgba(80,80,80,0.04), transparent 70%)',
        }}
      />
      <div
        className="fixed inset-0 -z-10 opacity-40"
        style={{
          backgroundImage:
            'radial-gradient(circle at 25% 25%, rgba(250,250,250,0.04) 0.65px, transparent 1px), radial-gradient(circle at 75% 75%, rgba(250,250,250,0.04) 0.65px, transparent 1px)',
          backgroundSize: '12px 12px',
        }}
      />

      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-neutral-800/50 bg-neutral-950/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link to={isOperative ? '/operative' : '/dashboard'} className="flex items-center gap-2 text-xl font-semibold">
            <Sparkles className="h-6 w-6" />
            <span>Sparkles Cleaning</span>
          </Link>

          <div className="flex items-center gap-6">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all duration-300 ${
                    isActive
                      ? 'bg-neutral-50 text-neutral-950'
                      : 'text-neutral-400 hover:bg-neutral-900/50 hover:text-neutral-50'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            <button
              onClick={handleSignOut}
              className="flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-neutral-400 transition-all duration-300 hover:bg-neutral-900/50 hover:text-neutral-50"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-7xl px-6 pb-12 pt-24">{children}</main>
    </div>
  );
}
