import { configuredSupabaseUrl, isSupabaseConfigured } from '../../lib/supabase';

export function SupabaseConfigBanner() {
  if (isSupabaseConfigured) return null;

  const hasProjectUrl = Boolean(configuredSupabaseUrl) && !configuredSupabaseUrl.includes('your-project-id');

  return (
    <div className="rounded-md border border-warning bg-warning-container text-on-warning-container px-4 py-3 flex items-start gap-3">
      <span className="material-symbols-outlined text-title-md shrink-0 mt-0.5" aria-hidden="true">
        warning
      </span>
      <div className="text-body-sm">
        <p className="font-body font-semibold">Supabase publishable key required</p>
        <p className="mt-0.5 opacity-90">
          {hasProjectUrl
            ? `Connected URL: ${configuredSupabaseUrl}. Replace `
            : 'Update '}
          <code className="font-mono bg-white/60 px-1 rounded">VITE_SUPABASE_ANON_KEY=YOUR_PUBLISHABLE_KEY</code> in{' '}
          <code className="font-mono bg-white/60 px-1 rounded">.env</code> with your Supabase anon/publishable key, and run migrations in{' '}
          <code className="font-mono bg-white/60 px-1 rounded">supabase/migrations/</code>.
        </p>
      </div>
    </div>
  );
}
