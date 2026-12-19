import { act, renderHook } from "@testing-library/react";
import { beforeEach, it, expect, vi } from "vitest";
import { LessonSessionContext, type LessonSessionNavigation } from "../shared/LessonSessionContext";
import { useStorySession } from "../exercises/useStorySession";
beforeEach(() => localStorage.clear());
it("resumes section and quiz after interruption and isolates a new lesson or attempt", () => {
  let session: LessonSessionNavigation = {
    current: 4,
    total: 6,
    nextExercise: "quiz",
    onExit: vi.fn(),
    unitId: "bedroom",
    sessionId: "attempt-one",
  };
  let lesson = "bedroom-1";
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <LessonSessionContext.Provider value={session}>{children}</LessonSessionContext.Provider>
  );
  const first = renderHook(() => useStorySession(lesson), { wrapper });
  act(() => {
    first.result.current.setActiveSection("story-quiz");
    first.result.current.setQuizAnswers({ question: 1 });
    first.result.current.setActiveQuizIndex(2);
  });
  first.unmount();
  const restored = renderHook(() => useStorySession(lesson), { wrapper });
  expect(restored.result.current.activeSection).toBe("story-quiz");
  expect(restored.result.current.quizAnswers).toEqual({ question: 1 });
  expect(restored.result.current.activeQuizIndex).toBe(2);
  lesson = "bedroom-2";
  restored.rerender();
  expect(restored.result.current.quizAnswers).toEqual({});
  lesson = "bedroom-1";
  session = { ...session, sessionId: "attempt-two" };
  restored.rerender();
  expect(restored.result.current.activeSection).toBe("passage");
  expect(restored.result.current.quizAnswers).toEqual({});
});
