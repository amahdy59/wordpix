import specialistSummaries from "../../generated/specialistLessonSummaries.json";
import { BUSINESS_CEFR_LEVELS } from "./businessTypes";

export const businessCourseSummary = {
  range: [BUSINESS_CEFR_LEVELS[0], BUSINESS_CEFR_LEVELS[BUSINESS_CEFR_LEVELS.length - 1]].join("–"),
  count: specialistSummaries.business.length,
};
