import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const appDir = resolve(__dirname, "..");
const read = (relativePath: string) => readFileSync(resolve(appDir, relativePath), "utf8");

/**
 * Strips block comments, line comments, and JSX comment wrappers. Several of
 * these assertions look for the absence of a class string that the surrounding
 * code comments legitimately name while explaining why it was removed.
 */
const stripComments = (source: string) =>
  source
    .replace(/\{\s*\/\*(?:[^*]|\*(?!\/))*\*\/\s*\}/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "");

function collectTsx(dir: string, found: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    if (entry === "__tests__") continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) collectTsx(full, found);
    else if (entry.endsWith(".tsx")) found.push(full);
  }
  return found;
}

describe("Responsive visibility has no dead zones", () => {
  const source = stripComments(read("lesson/SceneCanvas.tsx"));

  /**
   * `hidden sm:block md:hidden` renders only between 640px and 767px: hidden on
   * phones, hidden on desktop. The mobile bottom card already covers <768px, so
   * this duplicated it in a 128px window while leaving desktop with no way to
   * start practice.
   */
  it("has no hidden sm:block md:hidden band-limited elements", () => {
    expect(source).not.toMatch(/hidden\s+sm:block\s+md:hidden/);
  });

  it("offers exactly one start-practice control per breakpoint", () => {
    const desktopControl = /hidden lg:block[\s\S]{0,200}Play Game/;
    const mobileControl = /lg:hidden[\s\S]*?Play Game/;
    expect(source).toMatch(desktopControl);
    expect(source).toMatch(mobileControl);
  });
});

describe("Quiz question legibility", () => {
  const source = stripComments(read("exercises/ExerciseQuickQuiz.tsx"));

  it("never truncates the question text", () => {
    const heading = source.match(/<h2[\s\S]*?Which picture shows/);
    expect(heading).not.toBeNull();
    expect((heading as RegExpMatchArray)[0]).not.toContain("truncate");
  });

  it("lets the question row wrap instead of squeezing the heading", () => {
    expect(source).toMatch(/flex flex-col items-start[^\n]*sm:flex-row sm:items-center/);
  });
});

describe("AppShell responsive components", () => {
  it("uses lg:flex-row to switch from mobile column to desktop row", () => {
    const source = stripComments(read("shared/AppShell.tsx"));
    expect(source).toMatch(/lg:flex-row/);
  });

  it("SidebarNav is hidden on mobile, visible on desktop, and sticky with full dvh height", () => {
    const source = stripComments(read("shared/SidebarNav.tsx"));
    expect(source).toMatch(/hidden\s+lg:flex/);
    expect(source).toMatch(/sticky/);
    expect(source).toMatch(/top-0/);
    expect(source).toMatch(/h-dvh/);
    expect(source).toMatch(/w-\[15rem\]/);
    expect(source).not.toMatch(/w-\[80px\]/);
  });

  it("keeps five mobile destinations flexible at 320px", () => {
    const source = stripComments(read("shared/BottomTabBar.tsx"));
    expect(source).toContain("wp-bottom-tabs");
    expect(source).toContain("min-w-0 w-full");
    expect(source).not.toMatch(/w-\[72px\]/);
  });

  it("MobileHeader is sticky at viewport top on mobile", () => {
    const source = stripComments(read("shared/MobileHeader.tsx"));
    expect(source).toMatch(/sticky/);
    expect(source).toMatch(/top-0/);
    expect(source).toMatch(/shrink-0/);
  });

  it("BottomTabBar is visible on mobile and hidden on desktop", () => {
    const source = stripComments(read("shared/BottomTabBar.tsx"));
    expect(source).toMatch(/lg:hidden/);
  });

  it("reserves keyboard scroll space above the fixed mobile navigation", () => {
    const source = stripComments(read("shared/AppShell.tsx"));
    expect(source).toContain("scroll-pb-[var(--wp-bottom-nav-height,96px)]");
    expect(source).toContain("lg:scroll-pb-6");
  });
});

describe("Card Grid Responsive Sizing", () => {
  const imageChoiceGrid = stripComments(read("shared/ImmersiveImageChoiceGrid.tsx"));

  it("uses one shared immersive grid for full-screen image-choice questions", () => {
    const quickQuiz = stripComments(read("exercises/ExerciseQuickQuiz.tsx"));
    const recallMatch = stripComments(read("exercises/ExerciseRecallMatch.tsx"));

    expect(quickQuiz).toContain("<ImmersiveImageChoiceGrid");
    expect(recallMatch).toContain("<ImmersiveImageChoiceGrid");
    expect(imageChoiceGrid).toMatch(/flex-1/);
    expect(imageChoiceGrid).toMatch(/auto-rows-fr/);
    expect(imageChoiceGrid).toMatch(/grid-cols-2/);
    expect(imageChoiceGrid).toMatch(/grid-rows-2/);
    expect(imageChoiceGrid).not.toMatch(/lg:grid-cols-4/);
  });

  it("lets quick-quiz cards fill the available stage instead of capping their size", () => {
    const source = stripComments(read("exercises/ExerciseQuickQuiz.tsx"));
    const choiceCard = stripComments(read("shared/ImageChoiceCard.tsx"));

    expect(source).toContain('layout="media"');
    expect(choiceCard).toContain("object-cover");
    expect(source).not.toMatch(/aspect-\[4\/3\]/);
    expect(source).not.toMatch(/max-h-\[min\(30dvh,220px\)\]/);
  });
});

describe("Information architecture avoids nested shells", () => {
  it("lets only router shells own the main landmark", () => {
    const permittedOwners = new Set(["router/RouterView.tsx", "shared/AppShell.tsx"]);
    const offenders = collectTsx(appDir)
      .filter((file) => /<main\b/.test(stripComments(readFileSync(file, "utf8"))))
      .map((file) => relative(appDir, file).replace(/\\/g, "/"))
      .filter((file) => !permittedOwners.has(file));

    expect(offenders).toEqual([]);
  });

  it("reserves h1 for the lesson shell instead of individual stages", () => {
    const stageFiles = [
      ...collectTsx(resolve(appDir, "learning/business/stages")),
      ...collectTsx(resolve(appDir, "learning/conversation/stages")),
    ];
    const offenders = stageFiles
      .filter((file) => /<h1\b/.test(stripComments(readFileSync(file, "utf8"))))
      .map((file) => relative(appDir, file).replace(/\\/g, "/"));

    expect(offenders).toEqual([]);
  });

  it("lets RouterView own the single AppShell around Practice", () => {
    const hub = stripComments(read("core/SkillExerciseHub.tsx"));
    const router = stripComments(read("router/RouterView.tsx"));

    expect(hub).not.toContain("<AppShell");
    expect(router).toMatch(/state\.id === "practice"/);
    expect(router).toMatch(/<AppShell/);
  });

  it("does not vertically center media drills in unused viewport space", () => {
    const shell = stripComments(read("shared/ExerciseShell.tsx"));
    expect(shell).toContain("wp-container-immersive");
    expect(shell).not.toMatch(/wp-container-immersive[^\n]*my-auto/);
  });
});

describe("HomeDashboard 2-Column Responsive Desktop Grid", () => {
  const source = stripComments(read("core/HomeDashboard.tsx"));

  it("uses a content-width container for the dashboard so enlarged text retains usable columns", () => {
    expect(source).toContain("wp-home-grid");
    const styles = readFileSync(resolve(appDir, "../styles/globals.css"), "utf8");
    expect(styles).toContain("@container app (min-width: 68em)");
    expect(source).not.toContain("xl:col-span-");
  });

  it("stacks identity and connection status on narrow phones", () => {
    expect(source).toMatch(/flex flex-col items-stretch gap-3 sm:flex-row/);
    expect(source).not.toContain("dashboard.offlineSaving");
  });
});

describe("ExploreWorlds 3-Column Responsive Grid", () => {
  const source = stripComments(read("core/ExploreWorlds.tsx"));

  it("supports an image grid for browsing and compact rows for filtered references", () => {
    expect(source).toMatch(/xl:grid-cols-3/);
    expect(source).toContain('layout={compact ? "row" : "card"}');
    expect(stripComments(read("shared/CurriculumTopicCard.tsx"))).toContain("aspect-[16/9]");
  });

  it("starts collections collapsed and suppresses empty progress bars", () => {
    expect(source).toMatch(/useState<Record<string, boolean>>\(\{\}\)/);
    expect(source).toMatch(/stats\.masteredWords > 0/);
    expect(source).toMatch(/wordsPracticedCount > 0/);
  });
});

describe("Learning path progressive disclosure", () => {
  const source = stripComments(read("core/LearningPath.tsx"));

  it("opens one pathway phase at a time", () => {
    expect(source).toMatch(/expandedPhase/);
    expect(source).toMatch(/aria-expanded=\{isExpanded\}/);
    expect(source).toMatch(/isExpanded &&/);
  });
});

describe("Library filters reflow without mobile clipping", () => {
  const source = stripComments(read("core/ExploreWorlds.tsx"));

  it("wraps both filter groups instead of requiring horizontal gestures", () => {
    const filterRegion = source.slice(
      source.indexOf("explore.collectionNavigation"),
      source.indexOf("Results Header / Active Filters bar")
    );
    expect(filterRegion.match(/flex-wrap/g)?.length ?? 0).toBeGreaterThanOrEqual(2);
    expect(filterRegion).not.toContain("overflow-x-auto");
    expect(filterRegion).not.toContain("no-scrollbar");
  });
});

describe("Responsive Bottom-Sheet Modal Behavior", () => {
  it("SettingsModal uses bottom-sheet styling on mobile and centered dialog on sm+", () => {
    const source = stripComments(read("core/SettingsModal.tsx"));
    expect(source).toMatch(/items-end\s+sm:items-center/);
    expect(source).toMatch(/rounded-t-\[28px\]\s+sm:rounded-3xl/);
  });

  // Word-details sheet/drawer geometry is measured in e2e/listen-repeat.spec.ts.

  it("keeps the lesson options sheet fixed to the viewport on touch devices", () => {
    const source = stripComments(read("lesson/LessonWorldEntry.tsx"));

    // A transformed card becomes the containing block for its fixed menu.
    // Sticky mobile hover then sized the sheet against the card, not the viewport.
    expect(source).not.toContain("hover:scale-[1.01]");
    expect(source).toMatch(/fixed\s+inset-x-4\s+bottom-6/);
  });
});

describe("Word Formation Responsive Stacked Cards", () => {
  const source = stripComments(read("learning/LearningMaterialsScreen.tsx"));

  it("uses the shared container-responsive table with labeled narrow fields", () => {
    expect(source).toContain("<ReferenceTable");
    const table = stripComments(read("shared/ReferenceTable.tsx"));
    expect(table).toContain('scope="col"');
    expect(table).toContain('scope="row"');
    expect(table).toContain("wp-reference-wide");
    expect(table).toContain("wp-reference-narrow");
    expect(table).toContain("<dt");
    expect(table).toContain("<dd");
  });
});
