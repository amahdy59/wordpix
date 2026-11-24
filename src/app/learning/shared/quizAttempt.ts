import { z } from "zod";

export const quizAttemptSchema = z.object({
  attemptId: z.string().min(1),
  revision: z.string().min(1),
  currentQuestionIndex: z.number().int().nonnegative(),
  optionOrder: z.record(z.string(), z.array(z.string())),
  draftAnswers: z.record(z.string(), z.string()),
  submittedAnswers: z.record(z.string(), z.string()),
  firstOutcomes: z.record(z.string(), z.boolean()),
  completedAt: z.string().optional(),
  mode: z.enum(["assessment", "practice"]).default("assessment"),
  questionIds: z.array(z.string()).optional(),
  updatedAt: z.string(),
});
export type QuizAttempt = z.infer<typeof quizAttemptSchema>;

export const quizHistoryItemSchema = z.object({
  attemptId: z.string(),
  score: z.number().int().nonnegative(),
  total: z.number().int().positive(),
  completedAt: z.string(),
  revision: z.string().optional(),
  mode: z.enum(["assessment", "practice"]).optional(),
});
export type QuizHistoryItem = z.infer<typeof quizHistoryItemSchema>;

interface AssessmentQuestion {
  id: string;
  stem: string;
  correctValue: string;
  options?: readonly { value: string; accessibleLabel: string }[];
}

function hash(value: string): number {
  let result = 2166136261;
  for (const character of value) result = Math.imul(result ^ character.charCodeAt(0), 16777619);
  return result >>> 0;
}

/** Changes to assessed wording, options or keys invalidate unfinished evidence. */
export function quizRevision(questions: readonly AssessmentQuestion[]): string {
  return `quiz-2-${hash(JSON.stringify(questions.map((q) => [q.id, q.stem, q.correctValue, q.options?.map((o) => [o.value, o.accessibleLabel])]))).toString(16)}`;
}

export function createQuizAttempt(
  questions: readonly AssessmentQuestion[],
  randomize = false,
  mode: QuizAttempt["mode"] = "assessment",
  questionIds?: string[]
): QuizAttempt {
  const attemptId = crypto.randomUUID();
  const optionOrder: QuizAttempt["optionOrder"] = {};
  for (const q of questions) {
    const options = q.options?.map((o) => o.value) ?? [];
    let seed = hash(`${attemptId}:${q.id}`);
    if (randomize)
      for (let i = options.length - 1; i > 0; i--) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const j = seed % (i + 1);
        [options[i], options[j]] = [options[j], options[i]];
      }
    optionOrder[q.id] = options;
  }
  return {
    attemptId,
    revision: quizRevision(questions),
    currentQuestionIndex: 0,
    optionOrder,
    draftAnswers: {},
    submittedAnswers: {},
    firstOutcomes: {},
    mode,
    questionIds,
    updatedAt: new Date().toISOString(),
  };
}

export function isCurrentQuizAttempt(
  value: unknown,
  questions: readonly AssessmentQuestion[]
): value is QuizAttempt {
  const parsed = quizAttemptSchema.safeParse(value);
  if (!parsed.success || parsed.data.revision !== quizRevision(questions)) return false;
  const a = parsed.data;
  const ids = a.questionIds ?? questions.map((q) => q.id);
  if (
    new Set(ids).size !== ids.length ||
    !ids.length ||
    ids.some((id) => !questions.some((q) => q.id === id)) ||
    a.currentQuestionIndex >= ids.length
  )
    return false;
  for (const q of questions) {
    const order = a.optionOrder[q.id];
    const values = q.options?.map((o) => o.value) ?? [];
    if (
      !order ||
      order.length !== values.length ||
      new Set(order).size !== values.length ||
      order.some((v) => !values.includes(v))
    )
      return false;
  }
  return [a.draftAnswers, a.submittedAnswers].every((map) =>
    Object.entries(map).every(([id, value]) => {
      const q = questions.find((question) => question.id === id);
      return q && (!q.options || q.options.some((o) => o.value === value));
    })
  );
}
