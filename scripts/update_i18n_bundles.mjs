import fs from "node:fs";
import path from "node:path";

const enPath = path.resolve("src/i18n/en.json");
const arPath = path.resolve("src/i18n/ar.json");

const en = JSON.parse(fs.readFileSync(enPath, "utf8"));
const ar = JSON.parse(fs.readFileSync(arPath, "utf8"));

// 1. action.previous
en.action.previous = "Previous";
ar.action.previous = "السابق";

// 2. business stage tags without hardcoded "Stage X · "
en.business.recall.stageTag = "Spaced Repetition Recall";
ar.business.recall.stageTag = "استرجاع بالتكرار المتباعد";

en.business.warmup.stageTag = "Warm-Up Discussions";
ar.business.warmup.stageTag = "مناقشات التهيئة";

en.business.input.stageTag = "Main Input";
ar.business.input.stageTag = "النص الأساسي";

en.business.vocabStage.stageTag = "Language Bank";
ar.business.vocabStage.stageTag = "بنك المصطلحات";

en.business.usage.stageTag = "Usage Focus";
ar.business.usage.stageTag = "دقة الاستخدام";

en.business.exercises.stageTag = "Practice Exercise Set";
ar.business.exercises.stageTag = "مجموعة التدريبات التطبيقية";

en.business.discussion.stageTag = "Discussion Questions";
ar.business.discussion.stageTag = "أسئلة المناقشة";

en.business.speaking.stageTag = "Main Speaking Task";
ar.business.speaking.stageTag = "مهمة التحدث الرئيسية";

en.business.review.stageTag = "Review & Recycling";
ar.business.review.stageTag = "المراجعة والتثبيت";

// 3. business review confidence and pending completion
en.business.review.confidenceNotYet = "Not Yet · Needs Review";
ar.business.review.confidenceNotYet = "ليس بعد · بحاجة إلى مراجعة";

en.business.review.confidenceAlmost = "Almost · Comfortable";
ar.business.review.confidenceAlmost = "تقريباً · أشعر بارتياح";

en.business.review.confidenceReady = "Ready · Ready to Use";
ar.business.review.confidenceReady = "جاهز · مستعد للاستخدام";

en.business.review.reviewPendingTitle = "Review this lesson";
ar.business.review.reviewPendingTitle = "مراجعة هذا الدرس";

en.business.review.reviewPendingBody = "Complete the required activities to finish this lesson and earn mastery.";
ar.business.review.reviewPendingBody = "أكمل الأنشطة المطلوبة لإنهاء هذا الدرس وتحقيق الإتقان.";

en.business.review.pendingExercises = "Complete the Practice Exercise Set";
ar.business.review.pendingExercises = "إكمال مجموعة التدريبات التطبيقية";

en.business.review.pendingSpeaking = "Complete the Main Speaking Task";
ar.business.review.pendingSpeaking = "إكمال مهمة التحدث الرئيسية";

en.business.review.remainingRequirements = "Remaining requirements:";
ar.business.review.remainingRequirements = "المتطلبات المتبقية:";

// 4. quiz empty states
en.quiz.emptyTitle = "Practice questions are unavailable";
ar.quiz.emptyTitle = "أسئلة التدريب غير متوفرة";

en.quiz.emptyDescription = "No practice questions are configured for this activity yet. You can continue with the rest of the lesson.";
ar.quiz.emptyDescription = "لم يتم ضبط أسئلة تدريبية لهذا النشاط بعد. يمكنك متابعة بقية الدرس.";

en.quiz.jumpToQuestion = "Jump to question";
ar.quiz.jumpToQuestion = "الانتقال إلى سؤال";

en.quiz.progressLabel = "Quiz progress";
ar.quiz.progressLabel = "التقدم في الاختبار";

// 5. hadith image unavailable
if (!en.hadith) en.hadith = {};
if (!ar.hadith) ar.hadith = {};

en.hadith.imageUnavailable = "Illustration unavailable";
ar.hadith.imageUnavailable = "الصورة التوضيحية غير متوفرة";

en.hadith.imageUnavailableDesc = "The visual illustration could not be displayed. You can retry or answer using the lesson context.";
ar.hadith.imageUnavailableDesc = "تعذر عرض الصورة التوضيحية. يمكنك إعادة المحاولة أو الإجابة بالاعتماد على سياق الدرس.";

fs.writeFileSync(enPath, JSON.stringify(en, null, 2) + "\n", "utf8");
fs.writeFileSync(arPath, JSON.stringify(ar, null, 2) + "\n", "utf8");

console.log("Successfully updated en.json and ar.json.");
