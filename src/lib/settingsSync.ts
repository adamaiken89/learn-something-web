import { getSupabase } from "./supabase";

type PrefValue = string | number | boolean;

export async function syncPreference(
  key: string,
  value: PrefValue,
): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return;

  // Optimistic: read current prefs, merge, upsert
  const current = await loadPreferencesRaw(sb, user.id);
  current[key] = value;

  await sb.from("user_preferences").upsert(
    {
      user_id: user.id,
      preferences: current,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
}

export async function loadPreferences(): Promise<Record<
  string,
  PrefValue
> | null> {
  const sb = getSupabase();
  if (!sb) return null;
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return null;
  return loadPreferencesRaw(sb, user.id);
}

async function loadPreferencesRaw(
  sb: NonNullable<ReturnType<typeof getSupabase>>,
  userId: string,
): Promise<Record<string, PrefValue>> {
  const { data } = await sb
    .from("user_preferences")
    .select("preferences")
    .eq("user_id", userId)
    .single();
  return (data?.preferences as Record<string, PrefValue>) ?? {};
}
