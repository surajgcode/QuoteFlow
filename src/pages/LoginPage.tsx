import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { QuoteFlowLogo } from '../components/ui/Logo';
import { SupabaseConfigBanner } from '../components/ui/SupabaseConfigBanner';
import { useAuth } from '../contexts/AuthContext';

export function LoginPage() {
  const { session, signIn, signInWithGoogle } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  if (session) return <Navigate to="/dashboard" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Please enter both email and password');
      return;
    }
    setLoading(true);
    const { error } = await signIn(email, password);
    setLoading(false);
    if (error) {
      toast.error(error.message || 'Sign in failed');
    } else {
      toast.success('Welcome back!');
      navigate('/dashboard');
    }
  };

  const handleGoogle = async () => {
    setGoogleLoading(true);
    const { error } = await signInWithGoogle();
    if (error) {
      toast.error(error.message);
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-light-surface text-light-on-surface">
      {/* Left Brand Panel */}
      <aside className="lg:col-span-5 bg-light-primary-container text-light-on-primary-container p-gutter-lg lg:p-gutter-xl flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-gutter-sm">
            <QuoteFlowLogo size={40} variant="light-box" />
            <span className="font-headline text-headline-md text-light-on-primary-container">QuoteFlow</span>
          </Link>
          <span className="px-2.5 py-0.5 rounded-full bg-accent text-on-accent font-body text-label-sm">SAAS</span>
        </div>

        <div className="my-auto py-8 lg:py-gutter-xl flex flex-col gap-gutter-lg max-w-md">
          <h1 className="font-headline text-display-lg-mobile sm:text-display-lg text-light-on-primary-container text-balance">
            Close deals faster with GST-ready quotations.
          </h1>
          <p className="font-body text-body-lg text-light-on-primary-container/90 text-pretty">
            Create itemized proposals with HSN/SAC codes, customize branded letterheads, and convert accepted quotes
            into invoices in one click.
          </p>

          <div className="rounded-md bg-light-primary p-gutter-lg border border-light-on-primary-container/20 flex flex-col gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-light-on-primary-container" aria-hidden="true">
                verified
              </span>
              <span className="font-body text-label-lg text-light-on-primary-container">
                Trusted by 12,400+ Indian agencies &amp; B2B teams
              </span>
            </div>
            <p className="font-body text-body-sm text-light-on-primary-container/90">
              Automatic CGST, SGST, and IGST calculations with multi-currency support.
            </p>
          </div>
        </div>

        <p className="font-body text-body-sm text-light-on-primary-container/80">
          © {new Date().getFullYear()} QuoteFlow Technologies Pvt Ltd. All rights reserved.
        </p>
      </aside>

      {/* Right Sign-In Form */}
      <main className="lg:col-span-7 flex items-center justify-center p-4 sm:p-gutter-lg lg:p-gutter-xl">
        <div className="w-full max-w-md bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/60 shadow-sm p-6 sm:p-gutter-xl flex flex-col gap-gutter-lg">
          <SupabaseConfigBanner />

          <div>
            <h2 className="font-headline text-headline-lg text-light-on-surface">Sign in to QuoteFlow</h2>
            <p className="font-body text-body-md text-light-on-surface-variant mt-1">
              Welcome back. Enter your workspace credentials below.
            </p>
          </div>

          <button
            type="button"
            onClick={handleGoogle}
            disabled={googleLoading}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-4 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low font-body text-label-lg text-light-on-surface transition-colors duration-state-change disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
              {googleLoading ? 'refresh' : 'account_circle'}
            </span>
            <span>{googleLoading ? 'Redirecting…' : 'Continue with Google'}</span>
          </button>

          <div className="flex items-center gap-gutter-md">
            <div className="h-px flex-1 bg-light-outline-variant/60" />
            <span className="font-body text-body-sm text-light-on-surface-variant">or sign in with email</span>
            <div className="h-px flex-1 bg-light-outline-variant/60" />
          </div>

          <form className="flex flex-col gap-gutter-md" onSubmit={handleSubmit}>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-md text-light-on-surface">Work Email</span>
              <div className="relative flex items-center">
                <span aria-hidden="true" className="material-symbols-outlined text-light-outline absolute left-3 text-title-md pointer-events-none">
                  mail
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="priya@vervestudio.in"
                  autoComplete="email"
                  required
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest pl-10 pr-3 py-2.5 font-body text-body-md text-light-on-surface focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 focus:outline-none"
                />
              </div>
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <span className="font-body text-label-md text-light-on-surface">Password</span>
                <Link to="/forgot-password" className="font-body text-label-md text-light-primary hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative flex items-center">
                <span aria-hidden="true" className="material-symbols-outlined text-light-outline absolute left-3 text-title-md pointer-events-none">
                  lock
                </span>
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest pl-10 pr-10 py-2.5 font-body text-body-md text-light-on-surface focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Toggle password visibility"
                  onClick={() => setShowPwd(v => !v)}
                  className="absolute right-3 text-light-outline hover:text-light-primary"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {showPwd ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </label>

            <label className="flex items-center gap-gutter-sm cursor-pointer">
              <input
                type="checkbox"
                checked={remember}
                onChange={e => setRemember(e.target.checked)}
                className="rounded border-light-outline-variant text-light-primary focus:ring-brand-primary"
              />
              <span className="font-body text-body-md text-light-on-surface-variant">
                Keep me signed in on this device
              </span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-5 py-3 rounded bg-light-primary text-light-on-primary font-body text-label-lg shadow-sm hover:bg-light-secondary transition-colors duration-state-change disabled:opacity-50"
            >
              <span>{loading ? 'Signing in…' : 'Sign In to Workspace'}</span>
            </button>
          </form>

          <p className="font-body text-body-md text-light-on-surface-variant text-center">
            New to QuoteFlow?{' '}
            <Link to="/signup" className="font-body text-label-lg text-light-primary hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
