import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { QuoteFlowLogo } from '../components/ui/Logo';
import { SupabaseConfigBanner } from '../components/ui/SupabaseConfigBanner';
import { useAuth } from '../contexts/AuthContext';

export function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast.error('Please enter your work email');
      return;
    }
    setLoading(true);
    const { error } = await resetPassword(email);
    setLoading(false);
    if (error) {
      toast.error(error.message || 'Could not send reset link');
    } else {
      setSent(true);
      toast.success('Reset instructions sent!');
    }
  };

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface flex flex-col items-center justify-center p-gutter-lg">
      <Link to="/login" className="flex items-center gap-gutter-sm mb-gutter-xl">
        <QuoteFlowLogo size={40} variant="purple-box" />
        <span className="font-headline text-headline-md text-light-on-surface">QuoteFlow</span>
      </Link>

      <main className="w-full max-w-md bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/60 shadow-sm p-gutter-xl flex flex-col gap-gutter-lg">
        <SupabaseConfigBanner />

        <div className="w-12 h-12 rounded-md bg-light-primary-tint text-light-primary flex items-center justify-center">
          <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
            lock_reset
          </span>
        </div>

        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">Forgot your password?</h1>
          <p className="font-body text-body-md text-light-on-surface-variant mt-1">
            Enter your registered work email and we will send a secure reset link.
          </p>
        </div>

        <form className="flex flex-col gap-gutter-md" onSubmit={handleSubmit}>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-body text-label-md text-light-on-surface">Work Email</span>
            <div className="relative flex items-center">
              <span
                aria-hidden="true"
                className="material-symbols-outlined text-light-outline absolute left-3 text-title-md pointer-events-none"
              >
                mail
              </span>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="priya@vervestudio.in"
                required
                className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest pl-10 pr-3 py-2.5 font-body text-body-md text-light-on-surface focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 focus:outline-none"
              />
            </div>
          </label>

          {sent && (
            <div className="rounded border border-success bg-success-container text-on-success-container px-3 py-2.5 font-body text-body-sm">
              Reset instructions sent to <strong>{email}</strong>. Check your inbox.
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-5 py-3 rounded bg-light-primary text-light-on-primary font-body text-label-lg shadow-sm hover:bg-light-secondary transition-colors duration-state-change disabled:opacity-50"
          >
            <span>{loading ? 'Sending…' : 'Send Reset Link'}</span>
          </button>
        </form>

        <Link
          to="/login"
          className="inline-flex items-center justify-center gap-gutter-xs font-body text-label-md text-light-primary hover:underline"
        >
          <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
            arrow_back
          </span>
          <span>Back to Sign In</span>
        </Link>
      </main>
    </div>
  );
}
