import { createClient } from '@supabase/supabase-js';
// Database types available in ./database.types (supabase gen types)
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

function createSupabaseClient() {
  if (!supabaseUrl || !supabaseAnonKey) {
    if (typeof window !== 'undefined') {
      console.warn('Supabase env vars missing. Auth features disabled.');
    }
    return null;
  }
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
}

let _supabase: ReturnType<typeof createSupabaseClient> | null = null;

export function getSupabase() {
  if (!_supabase) _supabase = createSupabaseClient();
  return _supabase;
}

export function signInWithGoogle() {
  const sb = getSupabase();
  if (!sb) return Promise.resolve({ error: new Error('Supabase not configured') });
  return sb.auth.signInWithOAuth({ provider: 'google' });
}

export function signInWithGithub() {
  const sb = getSupabase();
  if (!sb) return Promise.resolve({ error: new Error('Supabase not configured') });
  return sb.auth.signInWithOAuth({ provider: 'github' });
}

export function signOut() {
  const sb = getSupabase();
  if (!sb) return Promise.resolve({ error: new Error('Supabase not configured') });
  return sb.auth.signOut();
}
