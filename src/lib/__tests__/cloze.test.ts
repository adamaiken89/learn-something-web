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

describe("cloze", () => {
  describe("#parseCloze", () => {
    describe("given a Cantonese sentence with multiple blanks", () => {
      it("splits into text and blank parts", () => {
        expect(parseCloze("錢嘅三大功能係 {交換媒介}、{價值尺度} 同 {價值儲存}。")).toEqual([
          { type: "text", value: "錢嘅三大功能係 " },
          { type: "blank", value: "交換媒介" },
          { type: "text", value: "、" },
          { type: "blank", value: "價值尺度" },
          { type: "text", value: " 同 " },
          { type: "blank", value: "價值儲存" },
          { type: "text", value: "。" },
        ]);
      });
    });

    describe("given a sentence with a single blank", () => {
      it("returns text-blank-text parts", () => {
        expect(parseCloze("The answer is {42}.")).toEqual([
          { type: "text", value: "The answer is " },
          { type: "blank", value: "42" },
          { type: "text", value: "." },
        ]);
      });
    });

    describe("given an empty string", () => {
      it("returns empty array", () => {
        expect(parseCloze("")).toEqual([]);
      });
    });

    describe("given a string with no blanks", () => {
      it("returns a single text part", () => {
        expect(parseCloze("No blanks here.")).toEqual([{ type: "text", value: "No blanks here." }]);
      });
    });

    describe("given adjacent blanks", () => {
      it("parses both blanks", () => {
        expect(parseCloze("{A}{B}")).toEqual([
          { type: "blank", value: "A" },
          { type: "blank", value: "B" },
        ]);
      });
    });

    describe("given a blank with whitespace", () => {
      it("trims the value", () => {
        expect(parseCloze("{  answer  }")).toEqual([{ type: "blank", value: "answer" }]);
      });
    });
  });

  describe("#normalize", () => {
    describe("given punctuation and mixed case", () => {
      it("strips punctuation and lowercases", () => {
        expect(normalize("Hello, World!")).toBe("helloworld");
      });
    });

    describe("given CJK fullwidth punctuation", () => {
      it("strips fullwidth punctuation", () => {
        expect(normalize("你好！")).toBe("你好");
        expect(normalize("test。")).toBe("test");
      });
    });

    describe("given quoted strings", () => {
      it("strips quotes", () => {
        expect(normalize('"hello"')).toBe("hello");
        expect(normalize("'hello'")).toBe("hello");
      });
    });

    describe("given Cantonese parentheses", () => {
      it("strips parentheses", () => {
        expect(normalize("法幣（Fiat）")).toBe("法幣fiat");
      });
    });
  });
});
