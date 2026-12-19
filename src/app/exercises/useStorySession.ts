import { z } from "zod";
import { useStageCheckpoint } from "../shared/useStageCheckpoint";

export type ContextSection = "passage" | "visual-flow" | "dialogue" | "story-tales" | "story-quiz";
const sectionSchema = z.enum(["passage", "visual-flow", "dialogue", "story-tales", "story-quiz"]);
const answersSchema = z.record(z.string(), z.number().int().nonnegative().max(100));
const indexSchema = z.number().int().nonnegative().max(1000);

/** Scoped to the lesson, current session and stage. Never used as a mastery signal. */
export function useStorySession(lessonId: string) {
  const [activeSection, setActiveSection] = useStageCheckpoint<ContextSection>(
    `story-section:${lessonId}`,
    "passage",
    sectionSchema
  );
  const [quizAnswers, setQuizAnswers] = useStageCheckpoint<Record<string, number>>(
    `story-quiz:${lessonId}`,
    {},
    answersSchema
  );
  const [activeQuizIndex, setActiveQuizIndex] = useStageCheckpoint(
    `story-question:${lessonId}`,
    0,
    indexSchema
  );
  return {
    activeSection,
    setActiveSection,
    quizAnswers,
    setQuizAnswers,
    activeQuizIndex,
    setActiveQuizIndex,
  };
}
