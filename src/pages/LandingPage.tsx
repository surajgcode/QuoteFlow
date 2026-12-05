import { Link } from 'react-router-dom';
import { QuoteFlowLogo } from '../components/ui/Logo';
import { useAuth } from '../contexts/AuthContext';

export function LandingPage() {
  const { session } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface font-body antialiased">
      {/* Top Marketing Navigation */}
      <header className="bg-light-surface-container-lowest border-b border-light-outline-variant/60 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-gutter-lg h-16 flex items-center justify-between gap-gutter-md">
          <Link to="/" className="flex items-center gap-gutter-sm">
            <QuoteFlowLogo size={36} variant="purple-box" />
            <span className="font-headline text-headline-sm text-light-on-surface">QuoteFlow</span>
          </Link>

          <nav aria-label="Site navigation" className="hidden md:flex items-center gap-gutter-xl">
            <a href="#features" className="font-body text-label-lg text-light-on-surface-variant hover:text-light-primary">
              Features
            </a>
            <a href="#how-it-works" className="font-body text-label-lg text-light-on-surface-variant hover:text-light-primary">
              How It Works
            </a>
            <a href="#pricing" className="font-body text-label-lg text-light-on-surface-variant hover:text-light-primary">
              Pricing
            </a>
            <Link to="/templates" className="font-body text-label-lg text-light-on-surface-variant hover:text-light-primary">
              Templates
            </Link>
          </nav>

          <div className="flex items-center gap-gutter-sm">
            {session ? (
              <Link
                to="/dashboard"
                className="px-5 py-2 rounded bg-light-primary text-light-on-primary font-body text-label-lg shadow-sm hover:bg-light-secondary transition-colors"
              >
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded font-body text-label-lg text-light-primary hover:bg-light-primary-tint transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  className="px-4 sm:px-5 py-2 rounded bg-light-primary text-light-on-primary font-body text-label-lg shadow-sm hover:bg-light-secondary transition-colors"
                >
                  Start Free Trial
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-gutter-lg py-gutter-xl lg:py-section grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
            <span className="self-start px-3 py-1 rounded-full bg-accent-container text-on-accent-container font-body text-label-md">
              GST-Compliant Quotation Software
            </span>
            <h1 className="font-headline text-display-lg-mobile sm:text-display-lg text-light-on-surface text-balance">
              Create, customize, and close B2B quotations in minutes.
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose text-pretty">
              QuoteFlow helps agencies, consultancies, and service businesses build itemized GST quotations with
              HSN/SAC codes, branded letterheads, and one-click invoice conversion.
            </p>
            <div className="flex flex-wrap items-center gap-gutter-md pt-1">
              <Link
                to={session ? '/dashboard' : '/signup'}
                className="inline-flex items-center gap-gutter-sm px-6 py-3 rounded bg-light-primary text-light-on-primary font-body text-label-lg shadow-sm hover:bg-light-secondary transition-colors"
              >
                <span>{session ? 'Go to Workspace' : 'Start Free Workspace'}</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </Link>
              <Link
                to="/quotations/new"
                className="inline-flex items-center gap-gutter-sm px-6 py-3 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-primary font-body text-label-lg hover:bg-light-primary-tint transition-colors"
              >
                <span>Create a Quotation</span>
              </Link>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              14-day free trial • No credit card required • Export to PDF &amp; Invoice
            </p>
          </div>

          {/* Product Preview Window */}
          <div className="lg:col-span-6">
            <div className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/60 shadow-md overflow-hidden">
              <div className="bg-light-primary-container text-light-on-primary-container px-gutter-lg py-gutter-md flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-headline text-label-lg">QF-2026-0148</span>
                  <span className="font-body text-body-sm opacity-90">• Meridian FinTech Pvt Ltd</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-body text-label-sm shrink-0">
                  Accepted
                </span>
              </div>

              <div className="p-gutter-lg flex flex-col gap-gutter-md">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                  <div className="rounded bg-light-surface-container-low p-3">
                    <p className="font-body text-body-sm text-light-on-surface-variant">Subtotal</p>
                    <p className="font-body text-title-md text-light-on-surface tabular-nums mt-0.5">₹ 2,41,000</p>
                  </div>
                  <div className="rounded bg-light-surface-container-low p-3">
                    <p className="font-body text-body-sm text-light-on-surface-variant">CGST + SGST</p>
                    <p className="font-body text-title-md text-light-on-surface tabular-nums mt-0.5">₹ 43,380</p>
                  </div>
                  <div className="rounded bg-light-primary-tint p-3">
                    <p className="font-body text-body-sm text-light-primary">Grand Total</p>
                    <p className="font-headline text-title-md text-light-primary tabular-nums mt-0.5">₹ 2,84,380</p>
                  </div>
                </div>
                <div className="border-t border-light-outline-variant/50 pt-gutter-md flex flex-wrap items-center justify-between gap-2">
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    HSN 998314 • SaaS UI/UX &amp; Design System
                  </span>
                  <Link to="/templates" className="font-body text-label-md text-light-primary hover:underline">
                    View Templates
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="bg-light-surface-container-lowest border-y border-light-outline-variant/60 py-section">
          <div className="max-w-7xl mx-auto px-4 sm:px-gutter-lg flex flex-col gap-gutter-xl">
            <div className="max-w-2xl">
              <h2 className="font-headline text-headline-lg text-light-on-surface">
                Built for modern billing teams
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant mt-2">
                Every tool you need from first proposal to paid GST invoice.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
              <article className="h-full rounded-md border border-light-outline-variant/60 bg-light-surface p-gutter-lg flex flex-col gap-gutter-sm">
                <span className="w-10 h-10 rounded bg-light-primary-tint text-light-primary flex items-center justify-center">
                  <span className="material-symbols-outlined" aria-hidden="true">calculate</span>
                </span>
                <h3 className="font-headline text-headline-sm text-light-on-surface">Automated GST &amp; HSN/SAC</h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Switch between intra-state CGST/SGST and inter-state IGST with instant line-item totals.
                </p>
              </article>

              <article className="h-full rounded-md border border-light-outline-variant/60 bg-light-surface p-gutter-lg flex flex-col gap-gutter-sm">
                <span className="w-10 h-10 rounded bg-accent-container text-on-accent-container flex items-center justify-center">
                  <span className="material-symbols-outlined" aria-hidden="true">palette</span>
                </span>
                <h3 className="font-headline text-headline-sm text-light-on-surface">Live Brand Customization</h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Choose from 10+ templates, upload your letterhead and footer, and pick brand colors and fonts.
                </p>
              </article>

              <article className="h-full rounded-md border border-light-outline-variant/60 bg-light-surface p-gutter-lg flex flex-col gap-gutter-sm">
                <span className="w-10 h-10 rounded bg-success-container text-on-success-container flex items-center justify-center">
                  <span className="material-symbols-outlined" aria-hidden="true">receipt_long</span>
                </span>
                <h3 className="font-headline text-headline-sm text-light-on-surface">1-Click Invoice Conversion</h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Turn approved quotations into numbered GST invoices without re-entering a single line item.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-gutter-lg py-section flex flex-col gap-gutter-xl">
          <div className="max-w-2xl">
            <h2 className="font-headline text-headline-lg text-light-on-surface">
              From draft to signed deal in three steps
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
            <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/60 p-gutter-lg flex flex-col gap-gutter-sm shadow-sm">
              <span className="font-mono text-label-md text-light-primary">STEP 1</span>
              <h3 className="font-headline text-headline-sm text-light-on-surface">Add client &amp; line items</h3>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Select a saved client GSTIN, add HSN/SAC services, and apply discounts or tax rules.
              </p>
            </div>

            <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/60 p-gutter-lg flex flex-col gap-gutter-sm shadow-sm">
              <span className="font-mono text-label-md text-light-primary">STEP 2</span>
              <h3 className="font-headline text-headline-sm text-light-on-surface">Customize your template</h3>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Pick Professional, Modern, Classic, or Business layouts with your logo and letterhead.
              </p>
            </div>

            <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/60 p-gutter-lg flex flex-col gap-gutter-sm shadow-sm">
              <span className="font-mono text-label-md text-light-primary">STEP 3</span>
              <h3 className="font-headline text-headline-sm text-light-on-surface">Share PDF &amp; convert</h3>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Download a crisp A4 PDF, track quotation status, and convert to an invoice on approval.
              </p>
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing" className="bg-light-surface-container-lowest border-t border-light-outline-variant/60 py-section">
          <div className="max-w-7xl mx-auto px-4 sm:px-gutter-lg flex flex-col gap-gutter-xl">
            <div className="text-center max-w-xl mx-auto">
              <h2 className="font-headline text-headline-lg text-light-on-surface">Simple, transparent pricing</h2>
              <p className="font-body text-body-md text-light-on-surface-variant mt-2">
                Start free, upgrade as your quotation volume grows.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
              <article className="h-full rounded-lg border border-light-outline-variant/60 bg-light-surface p-gutter-xl flex flex-col justify-between gap-gutter-lg">
                <div>
                  <h3 className="font-headline text-headline-sm text-light-on-surface">Starter</h3>
                  <p className="font-headline text-headline-lg text-light-on-surface tabular-nums mt-2">
                    ₹ 0 <span className="font-body text-body-sm text-light-on-surface-variant">/ month</span>
                  </p>
                  <p className="font-body text-body-md text-light-on-surface-variant mt-2">
                    Up to 10 quotations per month with standard templates.
                  </p>
                </div>
                <Link
                  to="/signup"
                  className="w-full text-center px-4 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-primary font-body text-label-lg hover:bg-light-primary-tint"
                >
                  Get Started Free
                </Link>
              </article>

              <article className="h-full rounded-lg border-2 border-brand-primary bg-light-surface-container-lowest p-gutter-xl shadow-md flex flex-col justify-between gap-gutter-lg">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-headline text-headline-sm text-light-primary">Pro Studio</h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-accent text-on-accent font-body text-label-sm">
                      POPULAR
                    </span>
                  </div>
                  <p className="font-headline text-headline-lg text-light-on-surface tabular-nums mt-2">
                    ₹ 999 <span className="font-body text-body-sm text-light-on-surface-variant">/ month</span>
                  </p>
                  <p className="font-body text-body-md text-light-on-surface-variant mt-2">
                    Unlimited quotations, custom letterheads, multi-currency, and invoice conversion.
                  </p>
                </div>
                <Link
                  to="/signup"
                  className="w-full text-center px-4 py-2.5 rounded bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-secondary"
                >
                  Start 14-Day Free Trial
                </Link>
              </article>

              <article className="h-full rounded-lg border border-light-outline-variant/60 bg-light-surface p-gutter-xl flex flex-col justify-between gap-gutter-lg">
                <div>
                  <h3 className="font-headline text-headline-sm text-light-on-surface">Enterprise</h3>
                  <p className="font-headline text-headline-lg text-light-on-surface tabular-nums mt-2">
                    ₹ 2,499 <span className="font-body text-body-sm text-light-on-surface-variant">/ month</span>
                  </p>
                  <p className="font-body text-body-md text-light-on-surface-variant mt-2">
                    Multi-branch GSTINs, team approvals, and dedicated account onboarding.
                  </p>
                </div>
                <Link
                  to="/signup"
                  className="w-full text-center px-4 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-primary font-body text-label-lg hover:bg-light-primary-tint"
                >
                  Contact Sales
                </Link>
              </article>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-light-primary-container text-light-on-primary-container py-gutter-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-gutter-lg flex flex-col sm:flex-row items-center justify-between gap-gutter-md">
          <span className="font-headline text-label-lg">QuoteFlow Technologies Pvt Ltd</span>
          <div className="flex items-center gap-gutter-lg">
            <Link to="/login" className="font-body text-body-sm text-light-on-primary-container hover:underline">
              Sign In
            </Link>
            <Link to="/signup" className="font-body text-body-sm text-light-on-primary-container hover:underline">
              Sign Up
            </Link>
            <Link to="/dashboard" className="font-body text-body-sm text-light-on-primary-container hover:underline">
              Dashboard
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
