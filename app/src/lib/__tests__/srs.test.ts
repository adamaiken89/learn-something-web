import { describe, expect, it } from "vitest";
import { newCardRecordFields, reviewBinary, reviewCard, isDue } from "@/lib/srs";
import type { SrsCardRecord } from "@/lib/db";

function makeCard(partial: Partial<SrsCardRecord> = {}): SrsCardRecord {
  const now = new Date().toISOString();
  return {
    id: "test:01:1.1",
    courseId: "test",
    moduleId: "01",
    questionId: "1.1",
    kind: "quiz",
    front: "front",
    back: "back",
    explanation: "",
    ...newCardRecordFields(new Date(now)),
    starred: false,
    createdAt: now,
    updatedAt: now,
    ...partial,
  };
}

describe("srs (FSRS wrapper)", () => {
  it("a new card reviewed Good is scheduled in the future", () => {
    const card = makeCard();
    const updated = reviewCard(card, 3);
    expect(new Date(updated.due!).getTime()).toBeGreaterThan(Date.now());
    expect(updated.reps).toBe(1);
    expect(updated.state).not.toBe(0);
  });

  it("Again keeps a card near-term and counts a lapse after graduation", () => {
    const card = makeCard({ state: 2, reps: 3, lapses: 0, stability: 5, difficulty: 5 });
    const updated = reviewCard(card, 1);
    expect(updated.lapses).toBe(1);
    // scheduled within a day
    expect(new Date(updated.due!).getTime()).toBeLessThan(Date.now() + 86400_000);
  });

  it("binary review maps correct→Good, wrong→Again", () => {
    const card = makeCard();
    const good = reviewBinary(card, true);
    const again = reviewBinary(card, false);
    expect(new Date(good.due!).getTime()).toBeGreaterThanOrEqual(new Date(again.due!).getTime());
  });

  it("isDue: new cards are always due, future cards are not", () => {
    expect(isDue(makeCard())).toBe(true);
    const future = makeCard({ state: 2, due: new Date(Date.now() + 86400_000).toISOString() });
    expect(isDue(future)).toBe(false);
  });
});
