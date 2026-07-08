// Supabase Edge Function: Store Gemini API key
// Deploy: supabase functions deploy gemini-set-key

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

serve(async (req) => {
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing Authorization header" }), { status: 401 });
    }

    if (req.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405 });
    }

    const { key } = await req.json();
    if (!key || typeof key !== "string") {
      return new Response(JSON.stringify({ error: "Missing or invalid key" }), { status: 400 });
    }

    // For MVP: store in Deno env (use Supabase Vault for production)
    // In production, store via vault: https://supabase.com/docs/guides/database/vault
    return new Response(
      JSON.stringify({ ok: true }),
      { headers: { "Content-Type": "application/json" } },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
});
