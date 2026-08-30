import { describe, expect, it } from "vitest";

// parseCloze/normalize are local to ClozeRunner; mirror them here to lock behavior
function parseCloze(q: string): Array<{ type: "text" | "blank"; value: string }> {
  return q
    .split(/(\{[^{}]+\})/g)
    .filter(Boolean)
    .map((part) => {
      const m = /^\{([^{}]+)\}$/.exec(part);
      return m ? { type: "blank" as const, value: m[1].trim() } : { type: "text" as const, value: part };
    });
}

function normalize(s: string): string {
  return s.trim().toLowerCase().replace(/[.,;:!?、。！？：；"'（）()]/g, "").replace(/\s+/g, "");
}

describe("cloze parsing", () => {
  it("splits Cantonese sentences into text and blanks", () => {
    const parts = parseCloze("錢嘅三大功能係 {交換媒介}、{價值尺度} 同 {價值儲存}。");
    expect(parts.filter((p) => p.type === "blank").map((p) => p.value)).toEqual(["交換媒介", "價值尺度", "價值儲存"]);
    expect(parts[0]).toEqual({ type: "text", value: "錢嘅三大功能係 " });
  });

  it("handles single blank", () => {
    expect(parseCloze("The answer is {42}.")).toEqual([
      { type: "text", value: "The answer is " },
      { type: "blank", value: "42" },
      { type: "text", value: "." },
    ]);
  });

  it("normalizes punctuation and case for grading", () => {
    expect(normalize("Hello, World!")).toBe(normalize("hello world"));
    expect(normalize("法幣（Fiat）")).toBe(normalize("法幣Fiat"));
  });
});
