import { describe, expect, it } from "vitest";
import { SHORTCUTS, shortcutKey, THEME_CYCLE, WIDTH_CYCLE } from "./shortcuts";

describe("shortcuts", () => {
  describe("#shortcutKey", () => {
    describe("given a known shortcut id", () => {
      it("returns the shortcut definition", () => {
        expect(shortcutKey("search")).toEqual(expect.objectContaining({ key: "k" }));
        expect(shortcutKey("prevModule")).toEqual(expect.objectContaining({ key: "ArrowLeft" }));
        expect(shortcutKey("incFontSize")).toEqual(expect.objectContaining({ id: "incFontSize" }));
      });
    });

    describe("given an unknown shortcut id", () => {
      it("returns undefined", () => {
        expect(shortcutKey("nonexistent")).toBeUndefined();
      });
    });
  });

  describe("SHORTCUTS", () => {
    describe("given all defined shortcuts", () => {
      it("has no duplicate key bindings within a scope", () => {
        const seen = new Map<string, string[]>();
        for (const s of SHORTCUTS) {
          const k = `${s.mod ? "mod+" : ""}${s.key}@${s.scope}`;
          const list = seen.get(k) ?? [];
          list.push(s.id);
          seen.set(k, list);
        }
        const dupes: string[] = [];
        for (const [k, ids] of seen) {
          if (ids.length > 1) dupes.push(`  ${k}: ${ids.join(", ")}`);
        }
        expect(dupes).toEqual([]);
      });
    });
  });

  describe("cycle constants", () => {
    describe("THEME_CYCLE", () => {
      it("is non-empty", () => {
        expect(THEME_CYCLE.length).toBeGreaterThan(0);
      });
    });

    describe("WIDTH_CYCLE", () => {
      it("has the expected ordered values", () => {
        expect(WIDTH_CYCLE).toEqual(["narrow", "standard", "wide"]);
      });
    });
  });
});
