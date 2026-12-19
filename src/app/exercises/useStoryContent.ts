import { loadScenariosForUnit } from "../data/scenarios/scenarioService";
import { useEffect, useState } from "react";
import { resolveUnitForLesson, getNextGroupChronological } from "../data/courseCatalog";
import { loadLessonStory } from "../data/lessonStoryLoader";
import { loadLessonUsage } from "../data/usageRegistry";
import type { LessonUsageData } from "../data/usageTypes";

type Passage =
  | { lessonId: string; attempt: number; status: "ready"; text?: string }
  | { lessonId: string; attempt: number; status: "error" };
export function useStoryContent(lessonId: string) {
  const [storyAttempt, setStoryAttempt] = useState(0);
  const [passage, setPassage] = useState<Passage | null>(null);
  const [usage, setUsage] = useState<{ lessonId: string; data: LessonUsageData | null } | null>(
    null
  );
  useEffect(() => {
    let cancelled = false;
    void loadLessonStory(lessonId).then(
      (text) => {
        if (cancelled) return;
        setPassage({ lessonId, attempt: storyAttempt, status: "ready", text });
        const next = getNextGroupChronological(lessonId);
        if (next.id !== lessonId) void loadLessonStory(next.id).catch(() => undefined);
      },
      () => {
        if (!cancelled) setPassage({ lessonId, attempt: storyAttempt, status: "error" });
      }
    );
    return () => {
      cancelled = true;
    };
  }, [lessonId, storyAttempt]);
  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      loadLessonUsage(lessonId),
      loadScenariosForUnit(resolveUnitForLesson(lessonId).id).catch(() => undefined),
    ]).then(
      ([data]) => {
        if (!cancelled) setUsage({ lessonId, data: data ?? null });
      },
      () => {
        if (!cancelled) setUsage({ lessonId, data: null });
      }
    );
    return () => {
      cancelled = true;
    };
  }, [lessonId]);
  return {
    usageData: usage?.lessonId === lessonId ? usage.data : null,
    currentPassage:
      passage?.lessonId === lessonId && passage.attempt === storyAttempt ? passage : null,
    setStoryAttempt,
  };
}
