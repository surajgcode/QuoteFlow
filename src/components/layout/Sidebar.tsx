import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { QuoteFlowLogo } from '../ui/Logo';
import { useAuth } from '../../contexts/AuthContext';

interface NavItem {
  to: string;
  icon: string;
  label: string;
  matchPrefix?: string[];
  showCount?: boolean;
}

const navItems: NavItem[] = [
  { to: '/dashboard', icon: 'dashboard', label: 'Dashboard' },
  {
    to: '/quotations',
    icon: 'description',
    label: 'Quotations',
    showCount: true,
  },
  {
    to: '/quotations/new',
    icon: 'add_circle',
    label: 'Create Quotation',
    matchPrefix: ['/quotations/new'],
  },
  { to: '/templates', icon: 'style', label: 'Templates' },
  { to: '/clients', icon: 'group', label: 'Clients' },
  { to: '/products', icon: 'inventory_2', label: 'Products & Services' },
  { to: '/invoices', icon: 'receipt_long', label: 'Invoices' },
];

const bottomItems: NavItem[] = [
  { to: '/settings/business', icon: 'settings', label: 'Business Settings' },
  { to: '/settings/profile', icon: 'account_circle', label: 'User Profile' },
];

interface SidebarProps {
  openMobile?: boolean;
  onCloseMobile?: () => void;
}

export function Sidebar({ openMobile = false, onCloseMobile }: SidebarProps) {
  const { quotationCount, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    onCloseMobile?.();
    navigate('/login');
  };

  const isRouteActive = (item: NavItem) => {
    const p = location.pathname;
    if (item.to === '/quotations') {
      // Active for /quotations, /quotations/:id, /quotations/:id/edit, etc., EXCEPT /quotations/new
      return p === '/quotations' || (p.startsWith('/quotations/') && p !== '/quotations/new');
    }
    if (item.to === '/quotations/new') {
      return p === '/quotations/new';
    }
    return p === item.to || p.startsWith(item.to + '/');
  };

  const sidebarContent = (
    <aside className="w-64 h-full bg-light-primary-container text-light-on-primary-container flex flex-col justify-between">
      <div>
        {/* Brand Header */}
        <div className="h-16 px-gutter-lg flex items-center justify-between border-b border-light-on-primary-container/15">
          <NavLink
            to="/dashboard"
            onClick={onCloseMobile}
            className="flex items-center gap-gutter-sm"
          >
            <QuoteFlowLogo size={36} variant="light-box" />
            <span className="font-headline text-headline-sm text-light-on-primary-container tracking-tight">
              QuoteFlow
            </span>
          </NavLink>
          <span className="px-2 py-0.5 rounded-full bg-accent text-on-accent font-body text-label-sm">
            PRO
          </span>
        </div>

        {/* Primary Navigation */}
        <nav aria-label="Main navigation" className="p-gutter-md flex flex-col gap-gutter-xs">
          {navItems.map(item => {
            const active = isRouteActive(item);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onCloseMobile}
                className={
                  active
                    ? 'flex items-center justify-between px-3 py-2.5 rounded bg-light-surface-container-lowest text-light-primary font-body text-label-lg shadow-sm'
                    : 'flex items-center justify-between px-3 py-2.5 rounded text-light-on-primary-container hover:bg-light-primary transition-colors duration-state-change font-body text-label-lg'
                }
              >
                <span className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </span>
                {item.showCount && (
                  <span
                    className={`px-2 py-0.5 rounded-full font-body text-label-sm tabular-nums ${
                      active
                        ? 'bg-light-primary text-light-on-primary'
                        : 'bg-light-surface-container-lowest text-light-primary'
                    }`}
                  >
                    {quotationCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Bottom Utility Navigation */}
      <div className="p-gutter-md border-t border-light-on-primary-container/15 flex flex-col gap-gutter-xs">
        {bottomItems.map(item => {
          const active = isRouteActive(item);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onCloseMobile}
              className={
                active
                  ? 'flex items-center gap-3 px-3 py-2 rounded bg-light-surface-container-lowest text-light-primary font-body text-label-lg shadow-sm'
                  : 'flex items-center gap-3 px-3 py-2 rounded text-light-on-primary-container hover:bg-light-primary transition-colors duration-state-change font-body text-label-lg'
              }
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                {item.icon}
              </span>
              <span>{item.label}</span>
            </NavLink>
          );
        })}
        <button
          type="button"
          onClick={handleSignOut}
          className="flex items-center gap-3 px-3 py-2 rounded text-light-on-primary-container/90 hover:bg-light-primary transition-colors duration-state-change font-body text-label-lg text-left w-full"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            logout
          </span>
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <div className="hidden lg:flex shrink-0 min-h-screen sticky top-0 h-screen">
        {sidebarContent}
      </div>

      {/* Mobile slide-over drawer */}
      {openMobile && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full overflow-y-auto shadow-modal">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
