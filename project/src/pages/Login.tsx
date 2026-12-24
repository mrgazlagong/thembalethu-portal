import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, Phone } from 'lucide-react';
import { supabase, COMPANY } from '@/lib/supabase';

type Mode = 'login' | 'forgot';

export default function Login() {
  const [mode, setMode] = useState<Mode>('login');
  const [tab, setTab] = useState<'admin' | 'staff'>('admin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;

      const user = data.user;
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user!.id)
        .maybeSingle();
      const role = profile?.role ?? 'staff';

      if (role === 'staff' && tab === 'admin') {
        await supabase.auth.signOut();
        setError('This is Admin Login. Please use Staff Login.');
      } else if (role === 'admin' && tab === 'staff') {
        await supabase.auth.signOut();
        setError('Please use Admin Login.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin + '/reset-password',
      });
      if (error) throw error;
      setInfo('Reset link sent. Check your email inbox.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send reset link.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-night">
      <div className="absolute inset-0 opacity-[0.06] bg-[radial-gradient(circle_at_30%_20%,#D4AF37_0%,transparent_50%)]" />

      <div className="relative flex-1 flex flex-col items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full border-2 border-gold bg-night-700 mb-5">
              <svg viewBox="0 0 24 24" className="w-8 h-8 text-gold" fill="currentColor">
                <path d="M13.5 2h-3v7H3v3h7.5v10h3V12H21V9h-7.5V2z" />
              </svg>
            </div>
            <h1 className="font-display text-3xl font-semibold text-white leading-tight">
              Thembalethu Funerals
            </h1>
            <p className="mt-2 text-sm uppercase tracking-[0.25em] text-gold">
              Staff Login
            </p>
          </div>

          <div className="gold-card p-6 sm:p-8">
            {mode === 'login' ? (
              <>
                <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-night-800 border border-gold/20 mb-6">
                  {(['admin', 'staff'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setTab(t);
                        setError('');
                        setInfo('');
                      }}
                      className={`py-2.5 text-sm font-medium uppercase tracking-wider rounded-md transition-colors ${
                        tab === t
                          ? 'bg-gold text-night-900'
                          : 'text-gray-400 hover:text-gold'
                      }`}
                    >
                      {t} Login
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSignIn} className="space-y-4">
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gold/60" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email"
                      className="input-dark pl-11"
                    />
                  </div>

                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gold/60" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Password"
                      className="input-dark pl-11 pr-11"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gold"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {error && (
                    <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3">
                      {error}
                    </p>
                  )}

                  <button type="submit" disabled={busy} className="btn-gold w-full">
                    {busy ? 'Signing in...' : 'Sign In'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setError('');
                      setInfo('');
                    }}
                    className="block mx-auto text-sm text-gray-400 hover:text-gold transition-colors"
                  >
                    Forgot Password?
                  </button>
                </form>
              </>
            ) : (
              <form onSubmit={handleForgot} className="space-y-4">
                <h2 className="text-lg font-medium text-white">Reset Password</h2>
                <p className="text-sm text-gray-400">
                  Enter your email and we will send you a link to set a new password.
                </p>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gold/60" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email"
                    className="input-dark pl-11"
                  />
                </div>

                {error && (
                  <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3">
                    {error}
                  </p>
                )}
                {info && (
                  <p className="text-sm text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-4 py-3">
                    {info}
                  </p>
                )}

                <button type="submit" disabled={busy} className="btn-gold w-full">
                  {busy ? 'Sending...' : 'Send Reset Link'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                    setInfo('');
                  }}
                  className="flex items-center gap-2 mx-auto text-sm text-gray-400 hover:text-gold transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" /> Back to login
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      <footer className="relative border-t border-gold/15 py-5 text-center text-xs text-gray-500 space-y-1">
        <p>
          {COMPANY.name} — {COMPANY.tagline} · Reg {COMPANY.registration}
        </p>
        <p className="flex items-center justify-center gap-2">
          <Phone className="w-3 h-3 text-gold/70" /> {COMPANY.phone} · {COMPANY.email}
        </p>
      </footer>
    </div>
  );
}
