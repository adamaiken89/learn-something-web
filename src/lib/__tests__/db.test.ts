import { describe, expect, it } from "vitest";
import { progressKey } from "@/lib/db";

describe("db", () => {
  describe("#progressKey", () => {
    describe("given normal courseId and moduleId", () => {
      it("joins them with colon", () => {
        expect(progressKey("python-basics", "01-intro")).toBe("python-basics:01-intro");
      });
    });

    describe("given empty strings", () => {
      it("returns colon separator only", () => {
        expect(progressKey("", "")).toBe(":");
      });
    });

    describe("given special characters", () => {
      it("preserves them in the key", () => {
        expect(progressKey("c++-fundamentals", "ptr/refs")).toBe("c++-fundamentals:ptr/refs");
      });
    });

    describe("given unicode ids", () => {
      it("preserves them in the key", () => {
        expect(progressKey("演算法", "01-排序")).toBe("演算法:01-排序");
      });
    });
  });
});
