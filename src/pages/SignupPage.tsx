import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { QuoteFlowLogo } from '../components/ui/Logo';
import { SupabaseConfigBanner } from '../components/ui/SupabaseConfigBanner';
import { useAuth } from '../contexts/AuthContext';

export function SignupPage() {
  const { session, signUp, signInWithGoogle } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    business: '',
    email: '',
    country: 'India',
    phone: '',
    password: '',
  });
  const [agreed, setAgreed] = useState(true);
  const [loading, setLoading] = useState(false);

  if (session) return <Navigate to="/dashboard" replace />;

  const setField = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(prev => ({ ...prev, [key]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreed) {
      toast.error('Please accept the Terms of Service and Privacy Policy');
      return;
    }
    if (form.password.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    setLoading(true);
    const { error, needsEmailConfirmation } = await signUp(form.email, form.password, {
      name: form.name,
      business_name: form.business,
      phone: form.phone,
      country: form.country,
    });
    setLoading(false);
    if (error) {
      toast.error(error.message || 'Sign up failed');
    } else if (needsEmailConfirmation) {
      toast.success('Account created! Please check your email to verify before signing in.');
      navigate('/login');
    } else {
      toast.success('Account created and signed in!');
      navigate('/dashboard');
    }
  };

  const handleGoogle = async () => {
    const { error } = await signInWithGoogle();
    if (error) toast.error(error.message);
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
          <span className="px-2.5 py-0.5 rounded-full bg-accent text-on-accent font-body text-label-sm">
            14-DAY FREE TRIAL
          </span>
        </div>

        <div className="my-auto py-8 lg:py-gutter-xl flex flex-col gap-gutter-lg max-w-md">
          <h1 className="font-headline text-display-lg-mobile sm:text-display-lg text-light-on-primary-container text-balance">
            Launch your branded quotation hub in 2 minutes.
          </h1>
          <ul className="flex flex-col gap-gutter-md">
            <li className="flex items-start gap-3">
              <span className="material-symbols-outlined text-light-on-primary-container shrink-0" aria-hidden="true">
                check_circle
              </span>
              <span className="font-body text-body-lg text-light-on-primary-container/95">
                Unlimited GST-compliant quotations &amp; PDF exports
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="material-symbols-outlined text-light-on-primary-container shrink-0" aria-hidden="true">
                check_circle
              </span>
              <span className="font-body text-body-lg text-light-on-primary-container/95">
                4+ designer templates with custom letterhead &amp; fonts
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="material-symbols-outlined text-light-on-primary-container shrink-0" aria-hidden="true">
                check_circle
              </span>
              <span className="font-body text-body-lg text-light-on-primary-container/95">
                1-click conversion from accepted quote to invoice
              </span>
            </li>
          </ul>
        </div>

        <p className="font-body text-body-sm text-light-on-primary-container/80">
          No credit card required • Cancel anytime
        </p>
      </aside>

      {/* Right Signup Form */}
      <main className="lg:col-span-7 flex items-center justify-center p-4 sm:p-gutter-lg lg:p-gutter-xl">
        <div className="w-full max-w-lg bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/60 shadow-sm p-6 sm:p-gutter-xl flex flex-col gap-gutter-lg">
          <SupabaseConfigBanner />

          <div>
            <h2 className="font-headline text-headline-lg text-light-on-surface">
              Create your QuoteFlow account
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant mt-1">
              Set up your business workspace and send your first quote today.
            </p>
          </div>

          <form className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md" onSubmit={handleSubmit}>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-md text-light-on-surface">Full Name</span>
              <input
                type="text"
                value={form.name}
                onChange={setField('name')}
                placeholder="Priya Nair"
                required
                className="input-field"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-md text-light-on-surface">Business / Agency Name</span>
              <input
                type="text"
                value={form.business}
                onChange={setField('business')}
                placeholder="Verve Studio Pvt Ltd"
                required
                className="input-field"
              />
            </label>

            <label className="sm:col-span-2 flex flex-col gap-gutter-xs">
              <span className="font-body text-label-md text-light-on-surface">Work Email</span>
              <input
                type="email"
                value={form.email}
                onChange={setField('email')}
                placeholder="priya@vervestudio.in"
                required
                className="input-field"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-md text-light-on-surface">Country</span>
              <select value={form.country} onChange={setField('country')} className="select-field">
                <option value="India">India (INR ₹)</option>
                <option value="United States">United States (USD $)</option>
                <option value="United Kingdom">United Kingdom (GBP £)</option>
                <option value="UAE">UAE (AED)</option>
              </select>
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-md text-light-on-surface">Phone Number</span>
              <input
                type="tel"
                value={form.phone}
                onChange={setField('phone')}
                placeholder="+91 98450 22190"
                className="input-field"
              />
            </label>

            <label className="sm:col-span-2 flex flex-col gap-gutter-xs">
              <span className="font-body text-label-md text-light-on-surface">Create Password</span>
              <input
                type="password"
                value={form.password}
                onChange={setField('password')}
                placeholder="Minimum 8 characters"
                minLength={8}
                required
                className="input-field"
              />
            </label>

            <label className="sm:col-span-2 flex items-start gap-gutter-sm cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={agreed}
                onChange={e => setAgreed(e.target.checked)}
                className="mt-0.5 rounded border-light-outline-variant text-light-primary focus:ring-brand-primary"
              />
              <span className="font-body text-body-sm text-light-on-surface-variant">
                I agree to QuoteFlow&apos;s Terms of Service and Privacy Policy.
              </span>
            </label>

            <div className="sm:col-span-2 pt-2 flex flex-col gap-3">
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-5 py-3 rounded bg-light-primary text-light-on-primary font-body text-label-lg shadow-sm hover:bg-light-secondary transition-colors duration-state-change disabled:opacity-50"
              >
                <span>{loading ? 'Creating Workspace…' : 'Create Free Workspace'}</span>
              </button>

              <button
                type="button"
                onClick={handleGoogle}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-4 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low font-body text-label-lg text-light-on-surface transition-colors"
              >
                <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                  account_circle
                </span>
                <span>Continue with Google</span>
              </button>
            </div>
          </form>

          <p className="font-body text-body-md text-light-on-surface-variant text-center">
            Already have an account?{' '}
            <Link to="/login" className="font-body text-label-lg text-light-primary hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
