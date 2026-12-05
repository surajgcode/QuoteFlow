import { createClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const rawAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

const isPlaceholderKey = (key: string): boolean => {
  const lower = key.toLowerCase();
  return (
    !key ||
    lower.includes('your-anon-public-key') ||
    lower.includes('your_publishable_key') ||
    lower.includes('your-publishable-key') ||
    lower.includes('placeholder')
  );
};

export const isSupabaseConfigured =
  Boolean(rawUrl) &&
  !rawUrl.includes('your-project-id') &&
  /^https?:\/\/.+/.test(rawUrl) &&
  !isPlaceholderKey(rawAnonKey);

export const configuredSupabaseUrl = rawUrl;

console.info('[QuoteFlow diagnostics] Supabase configuration', {
  configured: isSupabaseConfigured,
  hasUrl: Boolean(rawUrl),
  hasPublicKey: !isPlaceholderKey(rawAnonKey),
});

if (!isSupabaseConfigured) {
  console.warn(
    '[QuoteFlow] Supabase publishable/anon key is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.'
  );
}

export function logSupabaseError(
  operation: string,
  error: { code?: string; details?: string | null; hint?: string | null; message: string }
) {
  console.error('[QuoteFlow diagnostics] Supabase request failed', {
    operation,
    code: error.code,
    message: error.message,
    details: error.details,
    hint: error.hint,
  });
}

// Fallback prevents uncaught URL parse errors before the UI renders the setup notice.
const safeUrl = /^https?:\/\/.+/.test(rawUrl) ? rawUrl : 'https://placeholder.supabase.co';
const safeKey = isSupabaseConfigured ? rawAnonKey : 'placeholder-anon-key';

export const supabase = createClient(safeUrl, safeKey);
