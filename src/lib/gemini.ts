const STORAGE_KEY = "coursereader-gemini-key";

const BASE_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent";

export function getKey(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setKey(key: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, key);
  } catch {
    // storage full or disabled
  }
}

export function clearKey(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // noop
  }
}

export function hasKey(): boolean {
  return getKey() !== null;
}

export async function ask(question: string, context: string): Promise<string> {
  const apiKey = getKey();
  if (!apiKey) {
    throw new Error("No API key set. Set your Gemini API key in Settings.");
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

  const response = await fetch(`${BASE_URL}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`API error (${response.status}): ${errText}`);
  }

  const result = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = result.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error("Invalid response from API.");
  }

  return text;
}
