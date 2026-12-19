import { describe, it, expect } from "vitest";
import { recentSessionSummary } from "../learning/recentSessionSummary";
import type { SessionRecord } from "../context/LearnerContext";

const make = (sessionId: string, completedAt: string) =>
  ({ sessionId, completedAt, score: 1, totalWords: 2, xp: {} }) as SessionRecord;
describe("Recent learning counts actual retained sessions", () => {
  it("uses seven local calendar days and counts duplicate records once", () => {
    const now = new Date(2026, 11, 19, 12);
    const recent = new Date(2026, 11, 19, 10).toISOString();
    const oldest = new Date(2026, 11, 13, 0).toISOString();
    const outside = new Date(2026, 11, 12, 23).toISOString();
    expect(
      recentSessionSummary(
        [
          make("one", recent),
          make("one", recent),
          make("two", oldest),
          make("old", outside),
          make("bad", "bad-date"),
          make("future", new Date(2026, 11, 20).toISOString()),
        ],
        now
      )
    ).toEqual({ sessions: 2, activeDays: 2 });
  });
  it("does not infer activity for an empty profile", () =>
    expect(recentSessionSummary([], new Date())).toEqual({ sessions: 0, activeDays: 0 }));
});
