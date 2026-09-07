import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const MODEL = "gemini-2.0-flash";

const SKILL_PROMPTS: Record<string, string> = {
  feynman: "Explain the following course section as if teaching it to a curious 12-year-old. Use one concrete analogy. Be concise (max 200 words).",
  reframe: "Reframe the key idea of this course section from a different angle than the text uses — a metaphor, a contrast, or a surprising connection. Max 150 words.",
  drill: "Ask the user 3 Socratic questions that test deep understanding of this course section, one at a time, hardest last. Number them.",
};

// naive in-memory rate limit per user (per server instance; fine for a study tool)
const RATE = { windowMs: 60_000, max: 10 } as const;
const hits = new Map<string, number[]>();

function rateLimited(userId: string): boolean {
  const now = Date.now();
  const recent = (hits.get(userId) ?? []).filter((t) => now - t < RATE.windowMs);
  if (recent.length >= RATE.max) return true;
  recent.push(now);
  hits.set(userId, recent);
  return false;
}

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "AI tutor is not configured" }, { status: 503 });

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Sign in with GitHub to use the AI tutor" }, { status: 401 });
  if (rateLimited(auth.user.id)) return NextResponse.json({ error: "Slow down a moment — try again in a minute" }, { status: 429 });

  let body: { skill?: string; question?: string; context?: { courseId?: string; sectionTitle?: string; sectionText?: string } };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const skill = body.skill ?? "ask";
  const instruction = skill === "ask" ? (body.question ?? "").slice(0, 1000) : SKILL_PROMPTS[skill] ?? SKILL_PROMPTS.feynman;
  const context = (body.context?.sectionText ?? "").slice(0, 6000);
  if (!context) return NextResponse.json({ error: "No section content to reason about" }, { status: 400 });

  const prompt = `${instruction}\n\nCourse: ${body.context?.courseId ?? ""}\nSection: ${body.context?.sectionTitle ?? ""}\n\nSection content:\n${context}`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 800 },
      }),
    },
  );

  if (!res.ok) {
    console.error("gemini error", res.status, await res.text());
    return NextResponse.json({ error: "AI request failed" }, { status: 502 });
  }
  const data = await res.json();
  const answer: string | undefined = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("");
  return NextResponse.json({ answer: answer ?? "No response" });
}
