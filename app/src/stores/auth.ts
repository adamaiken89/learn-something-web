"use client";

import { create } from "zustand";
import type { User } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase/client";
import { maybeSync } from "@/lib/sync";

interface AuthState {
  user: User | null;
  ready: boolean;
  authAvailable: boolean;
  init: () => void;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

export const useAuth = create<AuthState>((set) => ({
  user: null,
  ready: false,
  authAvailable: true,
  init: () => {
    const sb = getSupabase();
    if (!sb) {
      set({ ready: true, authAvailable: false });
      return;
    }
    sb.auth.getUser().then(({ data }) => {
      set({ user: data.user, ready: true });
      if (data.user) maybeSync(true);
    });
    sb.auth.onAuthStateChange((event, session) => {
      set({ user: session?.user ?? null });
      if (event === "SIGNED_IN" && session?.user) maybeSync(true);
    });
  },
  signIn: async () => {
    const sb = getSupabase();
    if (!sb) return;
    await sb.auth.signInWithOAuth({
      provider: "github",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
  },
  signOut: async () => {
    const sb = getSupabase();
    if (!sb) return;
    await sb.auth.signOut();
    set({ user: null });
  },
}));
