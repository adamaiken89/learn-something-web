// Supabase Edge Function: Proxy Gemini API request
// Deploy: supabase functions deploy gemini-ask

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const GEMINI_API =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent";

serve(async (req) => {
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing Authorization header" }), { status: 401 });
    }

    if (req.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405 });
    }

    const apiKey = Deno.env.get("GEMINI_API_KEY");
    if (!apiKey) {
      return new Response(JSON.stringify({ error: "Gemini API key not configured" }), { status: 400 });
    }

    const { question, context } = await req.json();
    if (!question || !context) {
      return new Response(JSON.stringify({ error: "Missing question or context" }), { status: 400 });
    }

    const prompt = [
      "You are a tutor helping understand course material.",
      "",
      "Context from the course:",
      context,
      "",
      "Question from the student:",
      question,
      "",
      "Provide a clear, concise explanation. Use examples where helpful.",
    ].join("\n");

    const response = await fetch(`${GEMINI_API}?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return new Response(
        JSON.stringify({ error: `Gemini API error (${response.status}): ${errText}` }),
        { status: response.status, headers: { "Content-Type": "application/json" } },
      );
    }

    const result = await response.json();
    const text = result.candidates?.[0]?.content?.parts?.[0]?.text;

    return new Response(
      JSON.stringify({ response: text || "" }),
      { headers: { "Content-Type": "application/json" } },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
});
