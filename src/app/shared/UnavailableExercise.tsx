import type { Action } from "../types";
import type { VocabularyItem } from "../data/courseCatalog";
import { ExerciseShell } from "./ExerciseShell";
import { ContentUnavailable } from "./ContentUnavailable";
import { Button } from "./Button";
import { useI18n } from "../context/I18nContext";

export function UnavailableExercise({
  step,
  words,
  lessonId,
  dispatch,
  pending = false,
  onSkipToReading,
}: {
  step: number;
  words: VocabularyItem[];
  lessonId: string;
  dispatch: React.Dispatch<Action>;
  pending?: boolean;
  onSkipToReading?: () => void;
}) {
  const { t } = useI18n();
  return (
    <ExerciseShell
      step={step}
      words={words}
      lessonId={lessonId}
      dispatch={dispatch}
      title={t("contentReview.unavailableTitle")}
      footer={
        <div className="flex flex-wrap gap-3">
          {onSkipToReading && (
            <Button variant="secondary" onClick={onSkipToReading}>
              {t("exercise.skipToReading")}
            </Button>
          )}
          <Button disabled={pending} onClick={() => dispatch({ type: "LESSON_NEXT" })}>
            {t("action.continue")}
          </Button>
        </div>
      }
    >
      {pending ? (
        <p role="status" aria-busy="true">
          {t("learningMaterials.loading")}
        </p>
      ) : (
        <ContentUnavailable />
      )}
    </ExerciseShell>
  );
}
