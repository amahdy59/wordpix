import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const rnPath = path.resolve("src/app/data/releaseNotes.json");
const data = JSON.parse(fs.readFileSync(rnPath, "utf8"));

const newRelease = {
  id: "0.1.109",
  version: "0.1.109",
  date: "2026-11-02",
  title: {
    en: "Assessment accuracy and calmer lesson controls",
    ar: "دقة التقييمات وأدوات تحكم أكثر هدوءاً في الدروس"
  },
  changes: [
    {
      id: "business-assessment-repairs",
      category: "fixed",
      en: "Corrected answer keys, typos, and missing practice sets across Business English lessons.",
      ar: "تصحيح مفاتيح الإجابات والأخطاء المطبعية وإضافة التدريبات المفقودة في دروس اللغة الإنجليزية للأعمال."
    },
    {
      id: "durable-quiz-persistence",
      category: "improved",
      en: "Quiz attempts and speaking tasks are now saved locally so you can resume practice seamlessly without losing progress.",
      ar: "أصبح حفظ محاولات الاختبارات والمهام الشفهية مستمراً محلياً لاستئناف التدريب بسلاسة دون فقدان تقدمك."
    },
    {
      id: "calmer-mobile-controls",
      category: "improved",
      en: "Pronunciation footers and lesson headers wrap naturally across small phone screens with dedicated navigation controls.",
      ar: "أصبحت أشرطة التحكم في النطق وترويسات الدروس تلتف بمرونة على شاشات الهواتف مع أدوات تنقل مخصصة ومريحة."
    },
    {
      id: "conversation-arabic-support",
      category: "improved",
      en: "Added comprehensive modern Arabic support for conversation warm-up discussions and clear pedagogical explanations.",
      ar: "إضافة ترجمات عربية دقيقة لمناقشات التهيئة في دروس المحادثة مع توضيحات تعليمية واضحة لكل إجابة."
    }
  ]
};

data.version = "0.1.109";
data.notes = [
  "Improved Business assessment accuracy, durable quiz attempt resumption, calmer mobile lesson toolbars, and enriched Arabic conversation discussions."
];
data.notesAr = [
  "تحسين دقة تقييمات الأعمال، واستئناف محاولات الاختبارات بأمان، وتهدئة أشرطة أدوات الدروس على الهواتف، مع إثراء مناقشات المحادثة باللغة العربية."
];

// Prepend release
data.releases = [newRelease, ...data.releases.filter(r => r.id !== "0.1.109")];

fs.writeFileSync(rnPath, JSON.stringify(data, null, 2) + "\n", "utf8");
console.log("Updated src/app/data/releaseNotes.json for 0.1.109.");

console.log("Running scripts/build_release_notes.mjs...");
execSync("node scripts/build_release_notes.mjs", { stdio: "inherit" });
console.log("Release notes build complete.");
