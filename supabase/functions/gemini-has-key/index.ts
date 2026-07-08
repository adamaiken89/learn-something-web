// Supabase Edge Function: Check if Gemini API key is configured
// Deploy: supabase functions deploy gemini-has-key

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

serve(async (req) => {
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing Authorization header" }), { status: 401 });
    }

    // Read key from Supabase Vault or env var
    const key = Deno.env.get("GEMINI_API_KEY");
    return new Response(
      JSON.stringify({ hasKey: !!key }),
      { headers: { "Content-Type": "application/json" } },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
});
