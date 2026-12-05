import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';

interface TopBarProps {
  onOpenMobileMenu: () => void;
}

interface NotificationItem {
  id: string;
  label: string;
  sub: string;
  to: string;
}

export function TopBar({ onOpenMobileMenu }: TopBarProps) {
  const { user, profile, business } = useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [showNotifs, setShowNotifs] = useState(false);
  const [notifs, setNotifs] = useState<NotificationItem[]>([]);
  const notifRef = useRef<HTMLDivElement>(null);

  const displayName = profile?.name || (user?.user_metadata?.name as string) || user?.email?.split('@')[0] || 'Account';
  const businessName = business?.name || (user?.user_metadata?.business_name as string) || 'Workspace';

  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .map(w => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || 'QF';

  useEffect(() => {
    if (!isSupabaseConfigured || !user || !business?.id) return;
    supabase
      .from('quotations')
      .select('id, quote_number, status, valid_until')
      .eq('business_id', business.id)
      .in('status', ['Sent', 'Draft', 'Expired'])
      .order('updated_at', { ascending: false })
      .limit(5)
      .then(({ data }) => {
        if (data) {
          setNotifs(
            data.map(q => ({
              id: q.id,
              label: `${q.quote_number} — ${q.status}`,
              sub: q.valid_until ? `Valid until ${new Date(q.valid_until).toLocaleDateString('en-IN')}` : 'Requires follow-up',
              to: `/quotations/${q.id}`,
            }))
          );
        }
      });
  }, [business?.id, user]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifs(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = search.trim();
    navigate(trimmed ? `/quotations?q=${encodeURIComponent(trimmed)}` : '/quotations');
  };

  return (
    <header className="h-16 bg-light-surface-container-lowest border-b border-light-outline-variant/60 px-4 sm:px-gutter-lg flex items-center justify-between gap-gutter-md sticky top-0 z-20 print:hidden">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        {/* Mobile hamburger menu button */}
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden w-9 h-9 rounded border border-light-outline-variant/60 flex items-center justify-center text-light-on-surface hover:bg-light-primary-tint shrink-0"
        >
          <span className="material-symbols-outlined text-title-md">menu</span>
        </button>

        {/* Global Search */}
        <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
          <span
            aria-hidden="true"
            className="material-symbols-outlined text-light-outline absolute left-3 top-1/2 -translate-y-1/2 text-title-md pointer-events-none"
          >
            search
          </span>
          <input
            type="search"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search quotations, clients, or HSN codes..."
            aria-label="Search quotations, clients, or HSN codes"
            className="w-full rounded border border-light-outline-variant bg-light-surface pl-10 pr-3 py-1.5 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 focus:outline-none"
          />
        </form>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-gutter-md shrink-0">
        <Link
          to="/quotations/new"
          className="inline-flex items-center justify-center gap-gutter-sm px-3 sm:px-4 py-2 rounded bg-light-primary text-light-on-primary font-body text-label-lg shadow-sm hover:bg-light-secondary transition-colors duration-state-change"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            add
          </span>
          <span className="hidden sm:inline whitespace-nowrap">Create Quotation</span>
        </Link>

        {/* Notifications popover */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setShowNotifs(v => !v)}
            aria-label={`Notifications (${notifs.length} items)`}
            className="relative w-9 h-9 rounded border border-light-outline-variant/60 flex items-center justify-center text-light-on-surface-variant hover:bg-light-primary-tint hover:text-light-primary transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              notifications
            </span>
            {notifs.length > 0 && (
              <span className="absolute -top-1.5 -right-1.5 inline-flex items-center justify-center min-w-5 h-5 px-1 rounded-full bg-accent text-on-accent font-body text-label-sm tabular-nums">
                {notifs.length}
              </span>
            )}
          </button>

          {showNotifs && (
            <div className="absolute right-0 mt-2 w-72 bg-light-surface-container-lowest rounded-md border border-light-outline-variant/60 shadow-dropdown z-40 overflow-hidden">
              <div className="px-4 py-2.5 border-b border-light-outline-variant/60 bg-light-surface-container-low flex items-center justify-between">
                <span className="font-headline text-label-lg text-light-on-surface">Notifications</span>
                <span className="text-label-sm text-light-on-surface-variant">{notifs.length} active</span>
              </div>
              {notifs.length === 0 ? (
                <div className="p-4 text-center text-body-sm text-light-on-surface-variant">
                  No pending quote alerts.
                </div>
              ) : (
                <ul className="divide-y divide-light-outline-variant/40 max-h-64 overflow-y-auto">
                  {notifs.map(n => (
                    <li key={n.id}>
                      <Link
                        to={n.to}
                        onClick={() => setShowNotifs(false)}
                        className="block px-4 py-2.5 hover:bg-light-surface-container-low/60 transition-colors"
                      >
                        <p className="text-label-md text-light-on-surface">{n.label}</p>
                        <p className="text-body-sm text-light-on-surface-variant">{n.sub}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* User Profile Pill */}
        <Link
          to="/settings/profile"
          className="flex items-center gap-gutter-sm pl-gutter-sm border-l border-light-outline-variant/60"
        >
          <span className="w-9 h-9 rounded-full bg-light-primary-tint text-light-primary flex items-center justify-center font-headline text-label-lg shrink-0">
            {initials}
          </span>
          <div className="hidden md:flex flex-col text-left">
            <span className="font-body text-label-md text-light-on-surface leading-tight">
              {displayName}
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant leading-tight">
              {businessName}
            </span>
          </div>
        </Link>
      </div>
    </header>
  );
}
