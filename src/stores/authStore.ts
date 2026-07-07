import { create } from 'zustand';
import type { User } from '@supabase/supabase-js';
import { supabase, signInWithGoogle, signInWithGithub, signOut } from '../lib/supabase';

export interface AuthState {
  user: User | null;
  loading: boolean;
  initialized: boolean;
  initialize: () => Promise<void>;
  loginGoogle: () => Promise<void>;
  loginGithub: () => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: true,
  initialized: false,

  initialize: async () => {
    const { data } = await supabase.auth.getSession();
    set({ user: data.session?.user ?? null, loading: false, initialized: true });

    supabase.auth.onAuthStateChange((_event, session) => {
      set({ user: session?.user ?? null, loading: false });
    });
  },

  loginGoogle: async () => {
    await signInWithGoogle();
  },

  loginGithub: async () => {
    await signInWithGithub();
  },

  logout: async () => {
    await signOut();
    set({ user: null });
  },
}));
