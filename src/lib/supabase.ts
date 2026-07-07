import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export function signInWithGoogle() {
  return supabase.auth.signInWithOAuth({ provider: 'google' });
}

export function signInWithGithub() {
  return supabase.auth.signInWithOAuth({ provider: 'github' });
}

export function signOut() {
  return supabase.auth.signOut();
}
