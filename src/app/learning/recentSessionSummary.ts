import type { SessionRecord } from "../context/LearnerContext";

/** Uses retained session records only. It does not infer lesson or unit mastery. */
export function recentSessionSummary(records: readonly SessionRecord[], now: Date) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - 6);
  const seen = new Set<string>();
  const days = new Set<string>();
  let sessions = 0;
  for (const record of records) {
    const completed = new Date(record.completedAt);
    if (
      !Number.isFinite(completed.getTime()) ||
      completed < start ||
      completed > now ||
      seen.has(record.sessionId)
    )
      continue;
    seen.add(record.sessionId);
    days.add(`${completed.getFullYear()}-${completed.getMonth()}-${completed.getDate()}`);
    sessions += 1;
  }
  return { sessions, activeDays: days.size };
}
