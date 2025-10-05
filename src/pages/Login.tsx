import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/Button';
import { Sparkles } from 'lucide-react';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await signIn(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError('Invalid email or password');
    } finally {
      setLoading(false);
    }
  }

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

      <div className="flex min-h-screen items-center justify-center px-6">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center">
            <div className="mb-6 flex justify-center">
              <div className="rounded-full bg-neutral-900/50 p-4">
                <Sparkles className="h-12 w-12" />
              </div>
            </div>
            <h1 className="text-3xl font-semibold tracking-tight">Sparkles Cleaning Co Ltd</h1>
            <p className="mt-2 text-neutral-400">Sign in to your account</p>
          </div>

          <div className="rounded-2xl border border-neutral-800/50 bg-neutral-950/40 p-8 backdrop-blur-sm">
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="rounded-lg border border-red-700/50 bg-red-900/20 p-3 text-sm text-red-300">
                  {error}
                </div>
              )}

              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-medium text-neutral-300">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full rounded-lg border border-neutral-700/50 bg-neutral-900/50 px-4 py-3 text-neutral-50 placeholder-neutral-500 focus:border-neutral-500 focus:outline-none"
                  placeholder="your@email.com"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="password" className="text-sm font-medium text-neutral-300">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full rounded-lg border border-neutral-700/50 bg-neutral-900/50 px-4 py-3 text-neutral-50 placeholder-neutral-500 focus:border-neutral-500 focus:outline-none"
                  placeholder="••••••••"
                />
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>

            <div className="mt-6 rounded-lg border border-neutral-800/50 bg-neutral-900/30 p-4">
              <p className="text-xs text-neutral-400">
                Demo accounts - use these credentials to test the system:
              </p>
              <div className="mt-2 space-y-1 text-xs">
                <p className="text-neutral-300">
                  <strong>Admin:</strong> admin@sparkles.com / admin123
                </p>
                <p className="text-neutral-300">
                  <strong>Manager:</strong> manager@sparkles.com / manager123
                </p>
                <p className="text-neutral-300">
                  <strong>Operative:</strong> operative@sparkles.com / operative123
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
