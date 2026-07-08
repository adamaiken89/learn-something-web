import type { AuthChangeEvent, Session, User } from "@supabase/supabase-js";
import { create } from "zustand";

import { getSupabase, signInWithGithub, signOut } from "../lib/supabase";
import { useSettingsStore } from "./settingsStore";

export interface AuthState {
  user: User | null;
  loading: boolean;
  initialized: boolean;
  initialize: () => Promise<void>;
  login: () => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: true,
  initialized: false,

  initialize: async () => {
    const sb = getSupabase();
    if (!sb) {
      set({ user: null, loading: false, initialized: true });
      return;
    }
    const { data } = await sb.auth.getSession();
    set({
      user: data.session?.user ?? null,
      loading: false,
      initialized: true,
    });

    sb.auth.onAuthStateChange(
      (_event: AuthChangeEvent, session: Session | null) => {
        set({ user: session?.user ?? null, loading: false });
        if (session?.user) {
          void useSettingsStore.getState().loadFromSupabase();
        }
      },
    );
  },

  login: async () => {
    await signInWithGithub();
  },

  logout: async () => {
    await signOut();
    set({ user: null });
  },
}));
