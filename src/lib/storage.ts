import { isSupabaseConfigured, supabase } from './supabase';

const BUCKET = 'quoteflow-assets';
const MAX_SIZE_BYTES = 2 * 1024 * 1024; // 2MB

export async function uploadBrandAsset(
  userId: string,
  folder: 'logos' | 'letterheads' | 'footers' | 'signatures',
  file: File
): Promise<{ url: string | null; error: string | null }> {
  if (!isSupabaseConfigured) {
    return { url: null, error: 'Supabase is not configured. Add credentials to .env first.' };
  }
  if (file.size > MAX_SIZE_BYTES) {
    return { url: null, error: 'File must be smaller than 2MB.' };
  }

  const ext = file.name.split('.').pop()?.toLowerCase() ?? 'png';
  const filePath = `${userId}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(filePath, file, { cacheControl: '3600', upsert: true });

  if (uploadError) {
    return { url: null, error: uploadError.message };
  }

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(filePath);
  return { url: data.publicUrl, error: null };
}
