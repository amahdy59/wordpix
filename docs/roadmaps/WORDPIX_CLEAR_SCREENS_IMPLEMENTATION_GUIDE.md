# WordPix: clear screens, visual learning, and accessible navigation

**Status: local release candidate on `codex/clear-screens-implementation`.** Local changes are not committed, released, or deployed. The eight images in `docs/design/clear-screen-concepts/` remain the visual targets. Manual device, assistive technology, and learner checks remain open.

Prepared 19 December 2026. Research and repository observations are dated evidence, not a claim about every future version. The user likes both the icon and photorealistic directions. Use one consistent layout with a selectable artwork style. The user requested this guide; implementation, release, and deployment are separate work.

### Current implementation handoff — 20 December 2026

| Phase                                     | Status                                          | Evidence and remaining work                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ----------------------------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0 — Baseline                              | Recorded; follow-up browser review completed    | Baseline inventory and original checks are in `output/playwright/clear-screens-baseline/README.md`. The original Chrome/Edge attempts failed; a later isolated Vite preview was observable in the in-app browser. No before screenshots were saved.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 1 — Shared identity                       | Implemented locally; manual gate open           | The five tabbed destinations use one shell-owned title and main landmark. At 390 × 844, the Learn title stayed visible after scrolling the main container from top to scrollTop 788. Full focus, enlarged-text, and screen-reader review remains open.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 2 — Browsing artwork                      | Implemented locally; manual gate open           | Photos / Icons is stored under its own device-local key. Home, Learn, Library, and unit-entry browsing use shared artwork frames. In the browser, selecting Icons replaced the Home photo; reload retained the choice and rendered no `<img>` under the main landmark. Cold-network request inspection remains open.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 3 — Home and Practice                     | Implemented locally; manual gate open           | Home presents the next lesson with the actual session word count and time estimate, review status, direct learning-map action, suggested daily word target, and four specialist course shortcuts. The 320 px action layout and Arabic count copy were corrected after screenshots. Practice presents Listen, Speak, Read, and Write in a two-column phone grid while retaining the review-first opening. Fresh, due, resumed, and mastered fixtures were checked in English and Arabic.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 4 — Learn map and list                    | Implemented locally; visual target open         | The same stable unit IDs/actions drive map and list. A single sticky phone toolbar holds CEFR stage and Map/List controls; the recommended card is shorter on phone. At 390 × 844, the map starts in the first viewport, and at 1440 × 900 all five combined artwork-and-title cards fit. A 320 px and Arabic RTL layout check found no page-wide overflow. Existing media subjects, long titles, return/scroll restoration, and deeper stages remain open.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 5 — Library, Profile, Settings            | Implemented locally; manual gate open           | Library now opens with six real reference topics after search. Profile shows identity, settings, a concise goal summary, an empty-progress action, and a next action when progress exists. Isolated partial/due and mastered fixtures were captured in English and Arabic. Photos/Icons persists in Settings. Search and Clear previously worked. Error states and full keyboard review remain open.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 6 — Courses, onboarding, and lesson entry | Implemented locally; manual gate open           | Four specialist openings use shared artwork, a real next title, and Start/Continue/Review actions. Standard first-run navigation goes welcome → level/goal setup → selected unit entry. The Start Learning action remains visible at 320 and 390 px while choices scroll, and a B1 start opens its selected unit. Unit entry has approved browsing artwork and compact Start, Reference, and Test out actions. An isolated saved lesson resumed at step 2; a completed-session fixture exposed and led to a fix for a phone title placed above the visible area. Assessment and physical-device states remain open.                                                                                                                                                                                                                                                                                                                                                                                                     |
| 7 — Integrated validation                 | Automated gate passed; manual release gate open | On the final local source, TypeScript passed, all 3,407 Vitest tests passed, lint passed, and a read-only production build and bundle checks passed. The focused browser run passed 27 accessibility cases and 9 clear-screen journeys across mobile WebKit, desktop Chromium, and mobile Chrome after a test locator was corrected to click the visible onboarding label. The earlier comprehensive E2E run passed 596 of 597 cases directly, with one sync-recovery case passing on retry; it predates the final polish. `pnpm run check:doctor` passed for the currently deployed site, which does not include this branch. English/Arabic local visual captures cover the five tabs, specialist courses, setup, unit entry, fresh/due/mastered progress, resume, completed results, and release notes. Bilingual release notes for version 0.1.132 are prepared. Screen-reader/device testing, complete contrast/focus coverage, signed-in real learner states, and a criterion-by-criterion AAA audit remain open. |

**Data boundary:** no R2 mapping, media manifest, curriculum order/ID, or learner-state schema is included in the change set. Release history has the new bilingual entry. The generated audio coverage report was refreshed through read-only reconciliation and retains 96,522 available recordings with zero missing or broken references. The final build ran its generators with `WORDPIX_READ_ONLY_MEDIA=1` and `WORDPIX_PRESERVE_BUILD_FILES=1`. No uploader or deployment command was run. The local preview does not prove production deployment.

**20 December visual evidence:** The latest course captures are in `output/playwright/clear-next-{pronunciation,hadith,conversation,business}-{en,ar}-{390,1440}.png`. The four tab desktop captures are `output/playwright/clear-main-{home,practice,library,profile}-{en,ar}-1440.png`. Course hero images were decoded before capture. The first Library captures included some still-loading images; a later browser check confirmed all six approved topic images loaded. These local screenshots show layout and media behavior in Edge, not a physical-device or production result.

**Intro and progress follow-up:** `output/playwright/polish-intro-{en,ar}-{320,390,1440}.png` show the compact setup. `polish-home-{en,ar}-{320,390,1440}.png` and `polish-{practice,profile}-{en,ar}-{320,390,1440}.png` show the current openings after waiting for content to load. Disposable IndexedDB fixtures based on actual unit and word IDs produced `polish-progress-{partial,mastered,result}-{en,ar}.png`, `polish-progress-{partial,mastered}-{learn,profile}-{en,ar}.png`, and `polish-progress-resumed-{en,ar}.png`. These verify a due queue, the next unit after mastery, populated Profile, lesson resume at step 2, and a visible completion title and save status. They do not represent a signed-in learner or a physical device.

**Release acceptance follow-up:** A 390 px phone matrix across Home, Learn, Practice, Library, and Profile in English/Arabic and light/dark had no automated enhanced-text-contrast findings, horizontal page overflow, or undersized visible controls in the scanned main area. A 320 px check at 200% text exposed overflow in Practice and Profile and hard-to-read tab labels; the layout was changed, and the repeat measurement found no main or document overflow across all five tabs and setup in both languages. The final Practice capture is `output/playwright/release-200pct-practice-final.png`. Keyboard tabbing through the first 25 stops on Home, Learn, Practice, Profile, and setup found visible 3 px outlines. These checks are browser measurements; a manual WCAG criterion audit and actual assistive-technology run are still unverified. The user confirmed no physical devices are available for this release.

### Visual target review and validation follow-up — 19 December 2026

The eight [concept references](#2-design-references-and-observed-problems) are the target for the screens and for the wider learning experience. They are generated concepts with illustrative counts and some unsupported controls, so implement their hierarchy, density, artwork treatment, and cross-screen consistency using real WordPix state and approved assets. In particular, do not add a Saved feature or fake review counts just to match a mockup.

| Reference                                                                                                                                                                                                     | Observed in the local preview                                                                                                                                                                                                                                | Remaining target work                                                                                                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01, 06 · Mobile Home/Learn/Practice](../design/clear-screen-concepts/01-mobile-start-map-practice.png) and [photo variant](../design/clear-screen-concepts/06-photoreal-mobile-home-learn-practice.png)      | Titles, first actions, five tabs, review-first Practice, a compact stage/Map/List toolbar, combined map cards, four Home course shortcuts, and a skill tile grid are present. The map begins in the first 390 px phone viewport.                             | Home's topic photo remains smaller than the concept. Preserve actual due counts and available drills; review real due and resumed states.                                                                                           |
| [02, 07 · Desktop map](../design/clear-screen-concepts/02-desktop-vector-map.png) and [photo variant](../design/clear-screen-concepts/07-photoreal-desktop-map.png)                                           | At 1440 × 900, desktop has persistent navigation, stage selection, five ordered map nodes with compact combined cards, a recommended-unit panel, and nearby specialist courses. All five cards fit in the viewport.                                          | The route remains a simple central connector rather than the concept's winding composition. Existing approved photos differ from the reference subjects. Continue visual refinement without changing R2 mappings or curriculum IDs. |
| [03 · Desktop page openings](../design/clear-screen-concepts/03-desktop-page-openings.png)                                                                                                                    | Home, Practice, Library, and Profile share a shell and one page title. Course shortcuts, practice tiles, Library topic cards, and a collapsed Profile goal editor improve the opening hierarchy.                                                             | Review desktop first-screen density and actual learner states against the concept; the empty progress state still needs content/visual review.                                                                                      |
| [04, 08 · Library/Profile/unit/artwork](../design/clear-screen-concepts/04-mobile-library-profile-unit.png) and [photo variant](../design/clear-screen-concepts/08-photoreal-library-artwork-switch-unit.png) | Library search works and six curated topics appear before stage browse. The Photos/Icons preference persists; browsing art switches without changing the Home action size, and unit entry starts its first group. Profile opens with a concise goal summary. | The existing photo for the first recommended unit differs from the concept subject; asset changes require a separate approved media task under the read-only R2 constraint. Do not invent Saved.                                    |
| [05 · Specialist course and RTL](../design/clear-screen-concepts/05-specialist-course-rtl.png)                                                                                                                | Arabic Pronunciation previously had an H1, first lesson action, search/filter controls, and readable RTL at phone width. All four course openings now pair existing artwork with the next action in a compact card.                                          | Recheck the latest card in RTL and desktop, then review compact lesson rows and course composition. Preserve each course's real content, source text, and progress.                                                                 |

Broader experience work should be judged with the same screen contract: one clear next action; honest progress/review states; easy return to Learn; search and references that help without duplicating the path; readable EN/AR layouts; reliable audio, offline recovery, and lesson feedback. Visual polish does not close these behavior checks.

**Additional validation observed:** On a direct read-only-media build, `pnpm run check:bundle` passed; the initial route used 465.2 KiB gzip against a 490 KiB budget, and Library used 500.8 KiB against 520 KiB. At 320 CSS px, Home, Learn, Practice, Library, and Profile each had one H1 and no page-wide horizontal overflow. Library search announced one matching unit for “Numbers” and returned to 200 units after Clear. At 844 × 390 landscape, Learn's first action began partly behind the bottom navigation, then keyboard focus scrolled it fully into view with a 3 px outline. At the app's 150% text setting and 320 px width, the bottom navigation wrapped to two rows; keyboard focus still revealed the full first action. The setting was restored. A light-theme Home sample measured 15.28:1 for the title, 9.68:1 for card body text, and 8.98:1 for the primary button. These samples do not establish complete contrast or WCAG 2.2 AAA conformance. Browser zoom to 200%/400%, screen readers, physical devices, and cold Icons-mode network requests remain unverified.

## 1. Read this first: the intended result

Every page should answer three questions immediately: **Where am I? What can I do next? How do I do it?**

Keep the page title visible while content scrolls. Put the primary learning action near the beginning. Use short, familiar labels and recognizable artwork. Put longer explanations and detailed statistics behind clearly named controls, while keeping essential instructions, errors, and recovery actions visible. Preserve all existing learning, review, reference, accessibility, and progress behavior.

This is a presentation modernization of an adult English-learning app, including adults with limited English. It is not a child-mode project, a curriculum rewrite, or a new reward system.

### Non-negotiable implementation boundaries

1. Read and follow [AGENTS.md](../../AGENTS.md). The application remains a React + TypeScript + Tailwind SPA. Do not introduce Next.js or replace the router.
2. Keep exactly five main destinations: **Home · Learn · Practice · Library · Profile**. Settings remains associated with Profile; Reviews remains inside Practice.
3. Keep LearningPath as the single curriculum browser. Library is reference/search, not a second progression system. Do not revive ExploreWorlds.
4. Preserve the 200-unit vocabulary sequence and stable IDs in [curriculumSequence.ts](../../src/app/data/curriculumSequence.ts). Progress belongs to unit IDs, never display position. Preserve the existing distinction between path stage and a unit's authored or suggested difficulty.
5. Keep Pronunciation, Hadith, Conversation, and Business as separate course cards under Learn. Preserve the full A1–C2 CEFR model where supported; do not invent general-vocabulary C2 coverage beyond the current C1 endpoint.
6. **R2 assets and content-ID-to-media-URL mappings are read-only.** No uploads, deletes, renames, replacement URLs, manifest reassignment, or speculative asset paths. This includes changes disguised as thumbnail cleanup or generation.
7. Keep existing learner state machines, lesson selection, review scheduling, sync behavior, authentication, and data types. No progress migration is needed for this visual redesign.
8. Use semantic theme tokens, existing typography, and bilingual strings. Do not put raw color values in JSX or invent an unrelated component library.
9. Treat WCAG 2.2 AAA as the target. Automated tests and attractive screenshots do not prove conformance. Use the checks in section 8 and the repository's complete criterion-by-criterion audit before any conformance claim.
10. Preserve existing user work. Inspect git status and the current branch before editing; use a codex/ branch or an isolated worktree when appropriate. Never reset unrelated work.

### How a faster implementation model should use this guide

- Read sections 1–4 once. Then read the source files and acceptance criteria for only the current phase in section 10.
- Implement a small vertical slice; verify it before reusing the pattern. Do not redesign every screen independently or start with a global CSS sweep.
- Inspect actual source before using a function or prop mentioned here. The file map was checked on main at fc652b7cb; later checkouts can differ.
- Treat all proposed component names as suggestions, not proof that those components already exist.
- Record completed work and unresolved failures using the handoff template in section 12. Do not claim later phases are finished because their prerequisites exist.
- Use the research to justify the choices already specified here. Do not restart competitor research during every implementation phase unless a relevant assumption has changed.

## 2. Design references and observed problems

These are generated concept images, not implemented screens, production media, or evidence of accessibility conformance. Counts, lesson times, and progress are illustrative. Keep the real WordPix brand and data. Do not recreate a screenshot as a single image or use a generated board as an application background.

| Reference                                                                                                                                   | What it demonstrates                                                       |
| ------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| [01 · Mobile Home, Learn, Practice](../design/clear-screen-concepts/01-mobile-start-map-practice.png)                                       | Compact openings, one next action, map progression, review-first practice. |
| [02 · Desktop vector map](../design/clear-screen-concepts/02-desktop-vector-map.png)                                                        | Bounded map area, persistent navigation, contextual side panel.            |
| [03 · Desktop page openings](../design/clear-screen-concepts/03-desktop-page-openings.png)                                                  | A common hierarchy across Home, Practice, Library, and Profile.            |
| [04 · Mobile Library, Profile, unit entry](../design/clear-screen-concepts/04-mobile-library-profile-unit.png)                              | Search-first reference, concise progress, direct lesson launch.            |
| [05 · Specialist course and Arabic dark theme](../design/clear-screen-concepts/05-specialist-course-rtl.png)                                | Shared course template and RTL direction.                                  |
| [06 · Photorealistic mobile](../design/clear-screen-concepts/06-photoreal-mobile-home-learn-practice.png)                                   | Real-object thumbnails within the same Home/Learn/Practice structure.      |
| [07 · Photorealistic desktop map](../design/clear-screen-concepts/07-photoreal-desktop-map.png)                                             | Photo nodes connected by a clean vector route.                             |
| [08 · Photorealistic Library, artwork preference, unit entry](../design/clear-screen-concepts/08-photoreal-library-artwork-switch-unit.png) | Photos / Icons preference and consistent browsing artwork.                 |

Resolve mockup inconsistencies using this guide and actual product rules. For example, zero progress must produce an empty progress bar; one icon concept incorrectly shows a short fill beside 0/5. Do not add Saved, downloads, estimated times, badges, or other depicted capabilities unless supported by real existing state. Keep learning text and labels fully readable rather than matching a generated font or clipped label.

### Existing-app evidence

The preceding design review examined live guest page openings at 390 × 844 and 1440 × 900: Home, Learn, Practice, Library, Profile, the four specialist courses, Settings, a vocabulary unit entry, and onboarding. It did not exhaustively test exercises, authenticated states, every browser, or every accessibility criterion. Live screenshots and local source were inspected separately; their build identities were not established as identical.

- On the observed mobile Learn page, Open unit began around y=783 and ended around y=835, in the bottom-navigation region. The introductory content delayed the action.
- After scrolling the main area by 650 px, the Learn title had moved above the viewport while the separate stage selector stayed visible. Pinning a selector alone does not preserve page identity.
- Home already put Start within the first screen. Preserve that strength while reducing repeated summaries.
- Library's large filters and stage accordions made it resemble the curriculum browser. Profile put a long explanatory summary before identity and goals.
- Several specialist screens already had useful starting actions. Improve the repeated controls and card density without removing working course behavior.

These observations motivate the changes; they are not baseline assertions to hard-code into tests. Capture the current local build before implementation and record any differences.

## 3. Research: patterns to adopt and mistakes to avoid

Research checked 19 December 2026. The table separates **official product guidance**, **independent editorial reviews**, and **anecdotal user reports**. Public product screenshots and documentation were reviewed; this is not authenticated hands-on testing of all competitor apps. Editorial reviews may contain affiliate links and describe particular courses or older versions. Forum comments identify risks to investigate, not their frequency. A successful product can have unsuccessful interactions; do not label an entire app a failure or infer learning effectiveness from appearance or popularity.

| Source and evidence type                                                                                                                                                                                  | Useful finding                                                                                                                                      | WordPix implementation decision                                                                                                                                                                                                            |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [Duolingo: home-screen design rationale](https://blog.duolingo.com/new-duolingo-home-screen-design/) — official, historical design rationale                                                              | A guided path can make the next activity easier to identify and integrate review with progression.                                                  | Use a clear current node and local sequence. Retain WordPix's visible unit names, exploration freedom, and separate Practice destination. Do not copy currencies, locks, or mascots.                                                       |
| [Duolingo: reviewing previous lessons](https://blog.duolingo.com/how-to-review-lessons-on-duolingo/) — official guide with mobile screenshots                                                             | The unit banner opens section navigation, and learners can revisit sections. The pictured path communicates sequence with little introductory text. | Make stage selection visibly interactive and explicitly labelled. Provide Back to current unit and an equivalent List view. Do not require users to discover a hidden banner interaction.                                                  |
| [Duolingo review, TechRadar](https://www.techradar.com/computing/websites-apps/duolingo) — editorial                                                                                                      | Praises polished short lessons; describes friction from the free energy system.                                                                     | Preserve short entry flows. Add no interruption, quota mechanic, or reward detour to this redesign.                                                                                                                                        |
| [Duolingo learner's progress complaint](https://www.reddit.com/r/duolingo/comments/1w0zszk/after_1000_days_im_done/) — individual report, not independently verified                                      | A learner who enjoyed the app described feeling lost after course changes appeared to alter progress and lesson placement.                          | Reordering presentation must never change completion. Test the same stable unit IDs before/after, refresh, view switching, and returning from a lesson.                                                                                    |
| [Rosetta Stone review, All Language Resources](https://www.alllanguageresources.com/rosetta-stone/) — editorial                                                                                           | Praises clear material, audio, and progression; criticizes repetitive activities, limited explanation, and aspects of desktop usability.            | Use recognizable photos for browsing, but keep varied exercises and optional explanations. A photo grid does not replace active recall or speaking. Judge desktop and phone separately.                                                    |
| [Rosetta Stone Classic mobile guide](https://support.rosettastone.com/How-to-Use-the-Learn-Languages-App/) and [current mobile product page](https://www.rosettastone.com/product/mobile-apps) — official | Visual learning and explicit lesson controls are useful references; Classic support and newer offerings are version-specific.                       | Use compact subject imagery and obvious actions. Do not assume every Classic screenshot describes the current app.                                                                                                                         |
| [Pimsleur review, All Language Resources](https://www.alllanguageresources.com/pimsleur/) — editorial                                                                                                     | Reviewers value the navigation, audio quality, and structured active participation; preferences differ over visual support and pacing.              | Keep the main audio/lesson action easy to find and preserve existing playback controls. Offer visual browsing without making decoration a prerequisite to starting. The review's pacing criticism is version-specific.                     |
| [Pimsleur FAQ](https://www.pimsleur.com/pimsleur-faq/) — official                                                                                                                                         | Separates learning, practice, and speaking activities.                                                                                              | Keep WordPix's five established destinations distinct. Use a concrete action label such as Start review or Listen rather than adding another global tab.                                                                                   |
| [Busuu review, All Language Resources](https://www.alllanguageresources.com/busuu/) — editorial                                                                                                           | Praises approachable layout and conversation/community features, while noting limited depth in some explanations and course-dependent quality.      | Reuse layout templates across courses, but verify each course's content and behavior separately. Clear presentation does not establish pedagogical correctness. Do not generalize older course-specific complaints to all current content. |
| [Memrise app changes](https://www.memrise.com/blog/changes-to-the-memrise-app) — official change notice                                                                                                   | Describes a new experience, preservation of progress, and removal of several features the company says did not meet its standards.                  | Simplify presentation without silently deleting capabilities. Preserve progress, document behavior changes, and keep a reversible presentation rollout. Do not recommend removed Memrise features as current examples.                     |
| [Nielsen Norman Group: progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/) — UX guidance                                                                                    | Secondary complexity can be revealed when needed; deciding what remains visible is crucial.                                                         | Collapse detailed goal explanations and catalog totals, not error recovery, the next action, or essential learning instructions. Label disclosures by what they contain.                                                                   |
| [Nielsen Norman Group: recognition and recall](https://www.nngroup.com/articles/recognition-and-recall/) — UX guidance                                                                                    | Visible cues reduce the need to remember navigation options.                                                                                        | Use titles plus images and labelled controls for navigation. Preserve deliberate retrieval in learning exercises; do not reveal answers through thumbnails or accessibility text.                                                          |

**Synthesis for this project:** a clear next step, easy return/review, and trustworthy progress are more valuable than decorative complexity. Good photos and icons are complementary presentation choices. Neither fixes weak hierarchy, hidden controls, incorrect feedback, or lost state.

## 4. The shared screen contract

### 4.1 One shell owns page identity and scrolling

Start with [AppShell.tsx](../../src/app/shared/AppShell.tsx), [MobileHeader.tsx](../../src/app/shared/MobileHeader.tsx), [PageHeader.tsx](../../src/app/shared/PageHeader.tsx), [PageContainer.tsx](../../src/app/shared/PageContainer.tsx), and [RouterView.tsx](../../src/app/router/RouterView.tsx).

The current shell already has an internal scrolling main area and a mobile header outside it. Use that architecture deliberately. Do not add a different fixed header inside every page.

Proposed structure:

```text
Application shell
  Desktop sidebar OR mobile page bar
  Persistent page title / back control / small utility action
  Main content region: the page's single vertical scroll owner
    Optional compact context or toolbar
    Primary task
    Main content
    Secondary details
  Mobile five-tab navigation, where the existing route uses it
```

- Desktop: retain the labelled sidebar; place the page title bar above the scrolling content. Mobile: replace the duplicated generic-header-plus-scrolling-heading pattern with one compact page-identity bar.
- Supply route title/back/action metadata through one explicit shell contract. Preserve existing router state, returnTo behavior, and route announcements. Do not infer titles by querying rendered headings.
- Render one H1 per screen. Moving the visual title must not produce duplicate hidden and visible H1s. The main region can be labelled by the persistent title outside it.
- Keep the skip link and route-change focus behavior. On navigation, move focus to the appropriate page/main target; on an artwork toggle or filter change, retain focus on the initiating control.
- Use an opaque header surface. Avoid translucent layers that make text or focus contrast unpredictable.
- Keep one main scroll container. Nested scrolling lists are allowed only for an established interaction that needs them, not to fix page height accidentally.
- Account for the actual header, bottom navigation, safe areas, and any existing player. Use measured dimensions/CSS variables where height can change; do not scatter hard-coded offsets.
- A secondary filter toolbar may scroll away. Do not pin title, subtitle, filters, progress, and action into a tall stack. Persistent page identity is the requirement.
- At large text sizes or short landscape heights, let header actions wrap or move secondary actions into a labelled menu. The title can wrap; it must not consume nearly the whole viewport or cover the focused control.

### 4.2 Consistent hierarchy, with templates suited to the task

| Template         | Screens                                | Content order                                                                                         |
| ---------------- | -------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Next action      | Home, Learn, Practice                  | Compact context → Start/Continue/Review → useful choices → optional detail.                           |
| Browse/reference | Library, specialist course lists       | Search or next lesson as appropriate → compact filters → results → optional explanations.             |
| Focused learning | Unit entry, exercises, lesson feedback | Lesson identity → task and necessary instructions → response controls → concise feedback/next action. |
| Personal/manage  | Profile, Settings                      | Identity or selected category → current useful information/controls → detailed history/help.          |

Consistency means the same spacing, title behavior, control treatment, artwork rules, and information hierarchy. It does not mean placing a Start button on Settings or hiding necessary exercise instructions.

### 4.3 First-viewport and density targets

These are design targets at default text size, not accessibility constraints that justify clipping or shrinking content.

- At 390 × 844, keep the primary action fully visible in roughly the upper 400 CSS pixels on learning entry screens. On Library, the first useful action is search. On Settings, it is the relevant setting/category.
- Aim for a compact mobile title bar around 56–64 px before safe-area allowance. Use content-driven height when text wraps.
- A next-lesson card needs a title, one short outcome if useful, one truthful metadata line, and one primary action. Avoid separate headings for Recommended, Your next step, Today's learning, and the same lesson title.
- Use only one dominant primary action in the opening region. Other navigational controls remain visible but quieter. Do not apply the primary color to every card and button.
- At normal size, aim for no more than two short explanatory lines before the action. Keep the full explanation in a labelled disclosure if needed. Never apply this limit to required learning content or safety/error messages.
- Use existing reading/content/wide container tokens. Desktop cards should not stretch into enormous empty panels simply because the viewport is wide.
- Prefer 48–56 px action heights and never violate the project's 44 × 44 px target minimum. Small-looking icons can have a larger padded hit area.
- Use a consistent spacing scale: compact related items, larger separation between sections. Reuse existing tokens rather than hand-tuning every page.
- Use existing font families and a restrained hierarchy: page title, section title, body, metadata. Avoid all-caps paragraphs, faint essential text, and tiny captions to fit more information.
- Empty states should be brief and useful. Zero reviews due should not create a large celebratory card that hides Practice by skill.

### 4.4 Shared components, not duplicated markup

Extend existing components first. Possible new responsibilities, with names to adapt to repository conventions:

| Responsibility           | Reuse/extension approach                                                                                                                            |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Persistent page identity | Evolve AppShell/MobileHeader/PageHeader through a single metadata contract.                                                                         |
| Next activity card       | Shared presentational card accepting existing title, artwork, metadata, action, and status. It must not calculate progress or create lesson queues. |
| Browsing artwork         | One mode-aware wrapper around approved thumbnail selection or a semantic icon; never a global change to every WordImage.                            |
| Compact filters          | Reuse native controls and existing accessible dialog/disclosure primitives. Keep result counts and Clear filters visible when active.               |
| Course opening           | Evolve CurriculumHeroHeader, already shared by specialist courses.                                                                                  |
| Map/list presentations   | Same ordered unit view model and navigation actions; different rendering only.                                                                      |

Keep styling in shared tokens/components. Do not duplicate independent Photos / Icons state, header offsets, card variants, or progress calculations across screens.

## 5. Photos / Icons: a preference with a precise scope

### 5.1 Recommended behavior

Use **Photos** as the proposed default for browsing; retain **Icons** as a selectable preference. Place it under Settings → Appearance, with a small two-option preview. A compact Learn-page shortcut may open that setting; do not repeat a switch on every screen or add another permanent toolbar row.

Label the control **Browsing artwork** with options **Photos** and **Icons**. Short help: “Choose how topics look. Lesson pictures stay the same.” Translate naturally into Arabic through the existing i18n system.

Use a native radio group with a fieldset/legend, styled as two selectable cards or segments. This is a choice between two named modes, not an ambiguous on/off switch. Selected state needs text or a check as well as color. Preserve native keyboard behavior and show visible focus.

| Changes with preference                                               | Does not change with preference                                                                |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Home next-lesson/topic thumbnail.                                     | Teaching images, question images, answer options, or learning videos.                          |
| Learn map/list unit artwork and course browsing cards.                | WordImage learning/assessment alt-text semantics or answer concealment.                        |
| Library category/topic browsing thumbnails.                           | A word/reference image when it conveys the actual word's meaning.                              |
| Unit/group entry navigation thumbnails, when decorative to the label. | Playback, pronunciation examples, content order, progress, review schedule, or learning state. |
| Decorative subject artwork in Practice navigation.                    | Functional icons such as Back, Search, Play, and Settings.                                     |

The key distinction is the image's **role**, not only its component name or route. If changing an image would change the question or its meaning, it is not preference-controlled.

### 5.2 Visual rules for both modes

- Use the same geometry, card height, labels, ordering, interaction, and focus treatment in both modes. Switching should not make the screen jump.
- Photographs: one recognizable subject, consistent crop, clear silhouette, quiet background, adequate subject size. Use existing approved assets and focal-point behavior. Avoid tiny photo collages, misleading subjects, or text over photographs.
- Icons: use the existing icon library and a small coherent semantic set. Pair every topic icon with a visible title. Do not invent a visual language that requires memorizing symbols.
- A photo/icon never carries completion, difficulty, or selection alone. Keep the same number, title, textual status, and current/completed indicator.
- Where visible text already supplies the identical browsing label, decorative images use empty alt text and decorative SVGs are hidden from assistive technology. Do not announce the same topic three times.
- Do not generate new production photos, alter media manifests, or add external image hosts for this project. A topic lacking a suitable existing image gets the icon fallback; record coverage gaps for a separate media task.

### 5.3 Persistence, performance, and failure states

The existing [devicePreferences.ts](../../src/app/shared/devicePreferences.ts) stores specific boolean preferences. Do not force a two-value artwork enum into a boolean API or add it to learner progress. Introduce a small typed presentation preference or an explicit typed extension, following existing subscription conventions.

- Validate stored values against photos/icons. Missing or corrupt values fall back to the documented default.
- Read the preference before mounting browsing images where practical; avoid a flash of photos and unnecessary downloads for users who chose Icons.
- Apply a change immediately without remounting the page, resetting filters, losing focus, scrolling to the top, or writing progress data.
- Use device-local persistence initially and make that scope clear. Do not promise account-wide sync or add a database migration. Respect a later explicit product decision if sync is requested separately.
- If storage is unavailable, keep the selection working for the session and expose a brief truthful message that it could not be saved. Do not report success after a failed write.
- Support reload and cross-tab updates using the project's preference-subscription approach. Distinguish in-memory state from a successfully persisted value.
- Icon mode must not mount hidden decorative photo elements or fetch their sources merely to hide them with CSS. It does not prevent legitimate teaching/reference images from loading.
- Reserve thumbnail dimensions. Use existing responsive image candidates, lazy loading below the fold, and existing offline/cache mechanisms. Do not eagerly request 200 unit images.
- On photo failure/offline cache miss, use a same-size icon plus the existing label. Do not change the saved preference, display a broken-image symbol forever, or write a fake empty asset.
- Do not delete cached photos when switching to Icons. Do not apply decorative fallbacks to an assessment image where a missing image requires the existing exercise recovery flow.

## 6. The learning map: attractive, readable, and equivalent to the list

Build on [LearningPath.tsx](../../src/app/core/LearningPath.tsx) and [LearningPathStep.tsx](../../src/app/shared/LearningPathStep.tsx). Keep curriculum and progress logic outside the drawing.

### Layout and interaction decisions

1. The top of Learn contains the persistent title, a clearly labelled stage selector, a compact next-lesson action, then Map / List. Do not place the full goal explanation or catalog totals before the next action.
2. Use a top-to-bottom winding route within the selected stage. Show a useful local progression rather than a miniature overview of all 200 nodes.
3. Each node has a visible unit number and title, a photo or icon, and meaningful status. The current/recommended unit has a strong ring and Start here/Continue text. Completed units have a check and readable status. Available upcoming units remain explorable; add no locks.
4. Use real HTML ordered-list items and buttons/links in curriculum order. The SVG connector and scenery are decorative, aria-hidden, and non-interactive. Do not use a canvas-only navigation surface or turn the whole map into one image.
5. Place nodes in normal layout flow. Draw the connector from their measured anchors when needed, updating on resize/text changes. Do not hard-code node positions based on English title height. Visual alternation may use position; identity, React keys, progress, and selection must use stable IDs.
6. Preserve the existing unit-entry navigation on node activation. The desktop right panel initially summarizes the current recommended unit. This avoids adding an extra selection step. A future selected-node preview is optional separate work and must not exist only on hover.
7. The photo and icon concepts show contextual side panels; implement the panel as a concise next-action summary first. Do not duplicate the full unit description beside every node and again in the panel.
8. Mobile shows the next-action card above the path. Desktop can place that same card beside the path; render one semantic instance, not separate hidden duplicates that confuse screen readers.
9. Provide List as an equal-quality alternative, with the same units, statuses, order, and actions. At narrow widths or large text, simplify horizontal offsets or use the list geometry. No horizontal panning is required to reach a unit.
10. Keep all existing stages and units reachable, including any current Show all behavior. A selected-stage view must not silently drop later units. Do not introduce virtualization unless measurement demonstrates a need and keyboard/screen-reader continuity is tested.
11. Returning from a unit restores the previous view/stage and reasonable scroll position. Use Back to current unit for explicit repositioning; do not repeatedly auto-scroll on every render or progress update.
12. Put detailed mastery counts behind Progress details. Use the real denominator and label its meaning. Zero is empty; partial work is not completion; completing one exercise is not mastering the unit.
13. Keep the four specialist course cards outside the vocabulary path, accessible through a visible Courses link/section without forcing a scroll through the entire path.
14. In Arabic, mirror horizontal layout and appropriate arrows while preserving chronological DOM order. Isolate English unit titles and phonetic examples with appropriate direction; do not reverse the underlying curriculum array.

## 7. Screen-by-screen implementation contract

| Screen and owning source                                                                                                  | Opening and main content                                                                                                                                                                                          | Move to secondary detail / preserve                                                                                                                                                                                        |
| ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Home** — [HomeDashboard](../../src/app/core/HomeDashboard.tsx)                                                          | Compact page identity; one real next lesson with subject thumbnail, title, existing estimate/count, Start or Continue. Follow with due reviews and useful course links. Desktop may use a small Today side panel. | Reduce repeated greeting/outcome labels. Preserve recommendation and lesson-queue logic. Keep references reachable. Do not fabricate a daily-goal history.                                                                 |
| **Learn** — [LearningPath](../../src/app/core/LearningPath.tsx)                                                           | Stage selector, compact next action, Map/List, readable nodes, separate specialist course cards.                                                                                                                  | Goal explanation, full catalog progress, and detailed mastery totals in labelled disclosures. Keep authored versus suggested difficulty honest.                                                                            |
| **Practice** — [SkillExerciseHub](../../src/app/core/SkillExerciseHub.tsx)                                                | Reviews due today first; actionable count and Start review when due. Then Practice by skill in a compact labelled 2×2 mobile layout, wider on desktop, followed by activities.                                    | Short zero-due message, not a disabled primary action or giant empty card. Preserve existing review source, exercise availability, and return navigation. Do not confuse this hub with the in-lesson practice renderer.    |
| **Library** — [LibraryScreen](../../src/app/core/LibraryScreen.tsx)                                                       | Search first, compact Filters with active count, topic/reference results with labels. Search results open reference content directly. Desktop gets a bounded grid, mobile compact cards/rows.                     | Remove the appearance of a second learning path. Keep full catalog search and clear filters. Saved is shown only if backed by an existing supported saved-items feature; do not invent it to match the mockup.             |
| **Profile** — [ProfileStats](../../src/app/core/ProfileStats.tsx)                                                         | Identity, current goal, small truthful summary, access to Settings. Detailed progress/history below.                                                                                                              | Collapse lengthy definitions. Preserve sync/account state and distinguish all-time totals from this-week counts. Avoid a large block of zeros before useful actions.                                                       |
| **Pronunciation** — [PronunciationCurriculumScreen](../../src/app/learning/foundations/PronunciationCurriculumScreen.tsx) | Shared course header; next lesson and Start; concise search/filters; readable chapter rows.                                                                                                                       | About this course contains longer explanations. Keep phonetic notation, audio controls, course order, and essential pronunciation guidance.                                                                                |
| **Hadith** — [HadithCurriculumScreen](../../src/app/learning/hadith/HadithCurriculumScreen.tsx)                           | Shared course opening, next lesson, compact lesson list.                                                                                                                                                          | General course introduction may be disclosed. Preserve full learning text, source/attribution access, translations, and any necessary contextual warning. Do not crop canonical content to meet a card-height target.      |
| **Conversation** — [ConversationCurriculumScreen](../../src/app/learning/conversation/ConversationCurriculumScreen.tsx)   | One next-topic action; search and a compact filter control; clear topic rows.                                                                                                                                     | Avoid repeating the selected topic in several hero headings. Preserve dialogue, turn-taking, playback, and course-specific progression.                                                                                    |
| **Business** — [BusinessCurriculumScreen](../../src/app/learning/business/BusinessCurriculumScreen.tsx)                   | Next lesson followed by one compact search/filter toolbar and topic cards.                                                                                                                                        | Put level/topic choices together instead of stacking full-width bars. Start for untouched lessons, Continue only where resumable state exists. Preserve actual coverage/difficulty.                                        |
| **Vocabulary unit entry** — [LessonWorldEntry](../../src/app/lesson/LessonWorldEntry.tsx)                                 | Compact title and browsing artwork, one session summary, direct Start/Continue, then group choices. Desktop can use a side detail area.                                                                           | Reference and Already know this?/existing test-out remain available but secondary. Reuse existing start-group and queue selection logic; do not substitute a guessed five-word queue.                                      |
| **Settings** — [SettingsPage](../../src/app/core/SettingsPage.tsx)                                                        | Persistent title; concise category control on mobile, category rail on desktop; relevant controls immediately available. Place Browsing artwork under Appearance.                                                 | Keep existing live preview where useful, all accessibility controls, and accurate persistence/error feedback. Use search only if an existing implementation or a separately scoped accessible settings search supports it. |
| **Onboarding** — existing onboarding route/components                                                                     | One concise promise, a small visual/audio example, language/setup choice, and an obvious next action.                                                                                                             | Remove duplicated marketing prose. Preserve guest access, existing validation, consent, and meaningful choices. Do not force a long preferences questionnaire before the first lesson.                                     |
| **Exercises and lesson feedback** — existing lesson/study routes                                                          | Keep the task, necessary instruction, response controls, and feedback together. Persistent lesson identity must fit short screens. One clear next action after feedback.                                          | Photos/Icons does not affect question meaning. Keep keyboard shortcuts, replay, hint/explanation access, answer checks, progress persistence, and existing error recovery. Avoid adding multi-screen reward sequences.     |

Across these screens, use [CurriculumHeroHeader](../../src/app/shared/CurriculumHeroHeader.tsx) for specialist opening consistency. Do not change all four curricula by copying a large header into each file.

### Common interaction and content states

For each changed shared component, define applicable default, hover, focus-visible, active, selected, disabled, loading, empty, error, and offline states. Some components do not need every state; record why rather than inventing behavior.

- Loading: reserve layout space; announce loading/results only when useful; do not manufacture zero progress before data loads.
- Empty: tell the user what it means and give one useful next action. No results should offer Clear filters or a search adjustment.
- Error: state the problem concisely and preserve Retry/Back. Moving explanations into disclosures must not hide recovery.
- Disabled: use actual semantics; explain unavailability when not obvious. Do not use a disabled-looking unit to imply a new curriculum lock.
- Progress: keep labels and numbers available to assistive technology. Announce relevant changes politely without reading an entire map after each action.
- Navigation: no nested interactive elements inside a clickable card. Use one labelled link/button per primary card action; separate secondary controls safely.
- Completion: concise feedback, visible useful progress, and Continue or Done. Preserve state before routing away. Celebrate without forced motion or an extra dismissal sequence.

## 8. Accessibility and bilingual acceptance requirements

This is a targeted redesign checklist, not the entire AAA audit. See [the repository accessibility guidance](../02_ACCESSIBILITY_WCAG_2.2_BASELINE_AND_ENHANCED_TARGETS.md) and [test guidance](../10_TESTING_QA_AND_ACCESSIBILITY_VALIDATION.md). Record applicable WCAG criteria, evidence, failures, and any not-applicable rationale before claiming conformance.

### Visual readability and sizing

- Normal text: at least 7:1 contrast; qualifying large text: at least 4.5:1. Measure actual rendered foreground/background combinations in light and dark themes, including selected states and metadata. [WCAG 1.4.6](https://www.w3.org/WAI/WCAG22/Understanding/contrast-enhanced.html)
- Required control boundaries, state cues, and meaningful non-text graphics: at least 3:1 where the criterion applies. Color must not be the sole state signal. Decorative connector scenery is not a substitute for readable node status. [WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)
- Every changed interactive target meets the project's 44 × 44 CSS px minimum; prefer 48–56 px primary controls. Include map nodes, radios, clear buttons, dialog close buttons, and icon-only utilities. [WCAG 2.5.5](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html)
- Test text resizing to 200%, text-spacing overrides, and reflow at 320 CSS px (including 400% browser zoom on a 1280 px viewport). No lost controls, clipped instructions, or required two-axis page scrolling. Do not use the map's decorative two-dimensional appearance as an excuse to exclude its functional controls. [WCAG reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)
- Do not fit content by reducing font size, truncating essential titles without access to their full text, fixing card heights, or hiding horizontal overflow that contains controls.

### Keyboard, focus, and sticky regions

- Use native buttons, links, inputs, radio groups, and disclosures where appropriate. No click-only div controls. Keep DOM order aligned with reading/curriculum order.
- A visible focus indicator must meet the area of at least a 2 CSS px perimeter and 3:1 contrast between focused and unfocused pixels; also satisfy applicable adjacent-color contrast. Use existing focus tokens and verify them on photos, tinted cards, and dark backgrounds. [WCAG 2.4.13 Focus Appearance](https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html)
- **Do not confuse criteria:** 2.4.13 governs focus appearance; **2.4.12** requires the focused component not to be hidden by author-created content. The project guide's shorthand combines these concerns; test both separately. [WCAG 2.4.12 Focus Not Obscured (Enhanced)](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-enhanced.html)
- Test Tab and Shift+Tab through long pages, disclosures, maps, and dialogs. Use correct scroll padding/margins so the entire focused component is visible below the header and above the bottom bar/player.
- Dialogs need an accessible name, sensible initial focus, Escape behavior where appropriate, focus containment, and focus return. Do not move existing filters into an inaccessible custom sheet.
- Preserve skip navigation, route focus/announcements, visible Back, and browser back. Changing artwork must not steal focus or announce navigation.

### Screen readers, motion, and media

- Every control has an accessible name reflecting its visible label. Keep proper landmarks and heading order. Expose current navigation and selected view states with the appropriate semantics.
- Decorative photos/icons use empty alt/aria-hidden; meaningful learning images retain the existing authored semantics. Do not leak an assessment answer through alt text or a filename.
- Map node names should identify the unit and meaningful status without reading all progress data. Announce dynamic result counts concisely with a polite status region where needed.
- No autoplaying decorative audio/video. Preserve captions/transcripts and accessible alternatives provided by the learning flow.
- Respect prefers-reduced-motion for route transitions, path animations, progress celebrations, and scrolling. Disable nonessential motion; no pulsing node is required to locate the next lesson.
- Test forced-colors/high-contrast mode and image failure. Focus, selection, and actions must remain understandable without the photos.

### English, Arabic, and RTL

- Add strings to [en.json](../../src/i18n/en.json) and [ar.json](../../src/i18n/ar.json) through existing translation conventions. Avoid string concatenation for sentences, counts, and plural forms.
- Use logical spacing and alignment. Mirror directional arrows and layout where appropriate, not photographs, play symbols, or English words.
- Use appropriate language/direction isolation for English lesson titles, IPA, numbers, and mixed Arabic/English content. Keep the curriculum's chronological order unchanged.
- Test long Arabic titles, wrapped labels, all five navigation labels, Arabic numeral/percentage formatting, and dialogs at large text sizes. Have a fluent Arabic reader review new copy where possible; automated layout checks do not validate translation quality.

## 9. Source map and implementation traps

| Existing location                                                                                                                                                                                                | Responsibility / caution                                                                                                                                                                         |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [AppShell](../../src/app/shared/AppShell.tsx), [MobileHeader](../../src/app/shared/MobileHeader.tsx), [PageHeader](../../src/app/shared/PageHeader.tsx), [PageContainer](../../src/app/shared/PageContainer.tsx) | Shared layout, title, containers, and scroll ownership. Fix the contract here before patching individual margins.                                                                                |
| [RouterView](../../src/app/router/RouterView.tsx), [useHashRouter](../../src/app/router/useHashRouter.ts)                                                                                                        | Route rendering, tab selection, return navigation. Preserve route contracts and existing navigation state.                                                                                       |
| [theme.css](../../src/styles/theme.css)                                                                                                                                                                          | Existing semantic tokens, container sizes, and focus styles. Extend deliberately rather than introducing page-specific colors.                                                                   |
| [HomeDashboard](../../src/app/core/HomeDashboard.tsx), [LearningPath](../../src/app/core/LearningPath.tsx)                                                                                                       | Existing recommendations, progress, and stage logic. Extract presentation only when necessary; do not duplicate domain calculations.                                                             |
| [LearningPathStep](../../src/app/shared/LearningPathStep.tsx)                                                                                                                                                    | Existing unit labels/status and navigation. Keep the list functional while introducing the map.                                                                                                  |
| [LessonWorldEntry](../../src/app/lesson/LessonWorldEntry.tsx)                                                                                                                                                    | Real lesson/group launching, queue selection, and returnTo. New CTA styling must still call the correct flow.                                                                                    |
| [GroupThumbnail](../../src/app/lesson/GroupThumbnail.tsx)                                                                                                                                                        | Existing thumbnail candidates, focal behavior, and fallback. Reuse approved selection; never guess a new R2 URL.                                                                                 |
| [WordImage](../../src/app/shared/WordImage.tsx)                                                                                                                                                                  | Learning/assessment/decorative semantics. Do not add an unconditional artwork-mode switch here.                                                                                                  |
| [unitImageManifest](../../src/app/media/unitImageManifest.ts)                                                                                                                                                    | Existing runtime media selection. Read-only for this scope; do not remap content to different assets.                                                                                            |
| [devicePreferences](../../src/app/shared/devicePreferences.ts)                                                                                                                                                   | Boolean preferences today. Add a properly typed presentation preference without broad learner-state changes.                                                                                     |
| [LearnerContext](../../src/app/context/LearnerContext.tsx)                                                                                                                                                       | Learner state and persistence boundary. Presentation controls must not write progress.                                                                                                           |
| [CurriculumHeroHeader](../../src/app/shared/CurriculumHeroHeader.tsx)                                                                                                                                            | Shared specialist header and help disclosure. Extend once, verify each course.                                                                                                                   |
| [package.json](../../package.json)                                                                                                                                                                               | Read actual command definitions. Build/dev include generated-content steps; inspect them before running. Do not run asset upload, reconciliation, or generation as a visual-design prerequisite. |

Repository guidance to consult when relevant: [product constraints](../01_PRODUCT_CONTEXT_AND_NON_NEGOTIABLES.md), [inclusive UX](../03_INCLUSIVE_UX_AND_LEARNING_EXPERIENCE.md), [visual system](../04_VISUAL_DESIGN_SYSTEM_UNTITLED_UI_V8.md), [components/content](../05_COMPONENT_INTERACTION_AND_CONTENT_DESIGN.md), [state/offline](../08_STATE_DATA_OFFLINE_AND_SYNCHRONIZATION.md), and [release gates](../12_CICD_RELEASE_GATES_AND_DEFINITION_OF_DONE.md). Current locked decisions take precedence over obsolete examples in older documents.

## 10. Implementation phases with completion gates

Implement in this order. Each phase must leave a usable app and preserve previous verified behavior. Run focused checks while developing, then the mandatory checks in section 11 before declaring the phase complete. A phase is not complete if required checks are skipped or failing.

### Phase 0 — establish the baseline

- Inspect branch/status, applicable instructions, route inventory, actual state owners, existing primitives, and current source. Preserve unrelated changes.
- Run the mandatory checks in order; record baseline failures accurately. Resolve or explicitly report blockers rather than silently treating later failures as pre-existing.
- Capture current Home/Learn/Practice/Library/Profile, four courses, unit entry, Settings, and onboarding at 390 × 844 and 1440 × 900. Add representative exercise/feedback states for routes touched later.
- Record actual title/CTA positions, bottom-bar overlap, current media behavior, route return state, and progress for a deterministic local learner fixture. Do not use a real learner account to manufacture completion.
- Inspect build/dev generators before invoking them. If a command would violate read-only media constraints, find a safe existing alternative or report the blocker; never run it and repair afterward.

**Gate:** a baseline inventory and evidence directory exist; current failures and untested states are explicit; no progress/media mapping was modified.

### Phase 1 — shared page identity and spacing

- Implement the shared persistent title contract, one main scroll owner, safe-area offsets, route focus, and reusable opening/container spacing.
- Apply it first to Learn and Home; test a scrolled page and a short page before expanding it to other main destinations.
- Remove duplicate scrolling titles where the shell now owns them. Do not leave generic branding and a second large title stacked on phones.

**Gate:** title remains visible after scrolling; one H1; no obscured keyboard focus; Start is above bottom navigation; no duplicate scrollbars; EN/AR and enlarged text pass.

### Phase 2 — shared browsing artwork

- Add the typed Photos/Icons preference, accessible Appearance setting, and mode-aware browsing artwork component.
- Integrate one Home card, one Learn node/list item, and one Library topic first. Verify identical geometry and unchanged learning images.
- Test reload, invalid storage, storage denial, cross-tab changes, failed photos, and cold network behavior in Icons mode.

**Gate:** preference changes browsing artwork only; focus/scroll/progress remain stable; storage failures are truthful; no R2/media-map changes or hidden decorative-photo requests in Icons mode.

### Phase 3 — action-first Home and Practice

- Reuse a concise next-activity card, existing recommendation/time/queue data, and review-first Practice behavior.
- Reduce repeated prose; make skill choices compact and labelled. Cover fresh, in-progress, reviews-due, zero-due, and loading/error states.

**Gate:** first useful action visible at default phone viewport; correct real lesson/review starts; no false Continue or fabricated counts; keyboard and screen-reader flows remain intact.

### Phase 4 — map and equivalent list

- Extract or reuse one ordered unit view model; preserve the current list while adding semantic map nodes and decorative SVG connectors.
- Add stage selection, view switching, current-unit access, concise progress disclosure, and separate course access.
- Test long unit titles, Arabic, image failure, partial mastery, completed units, exploration, all stages, and return from a lesson.

**Gate:** map/list have the same ordered IDs and actions; progress is unchanged; every unit remains reachable; connector never covers labels; no horizontal page panning; no unexpected locking or lesson reset.

### Phase 5 — Library, Profile, and Settings

- Make Library search/reference-first and keep search/filter semantics intact.
- Put useful profile identity/goal/summary first, detailed statistics later; keep account/sync information accurate.
- Consolidate Settings categories without losing existing controls; place the artwork preference consistently.

**Gate:** search/loading/no-results/clear-filter behavior passes; Library has no second progression route; no unsupported Saved feature; all settings remain reachable and accurately persisted.

### Phase 6 — courses, unit entry, onboarding, and lesson consistency

- Update the shared course opening, then inspect all four specialist screens individually.
- Simplify unit entry using existing launch functions. Reduce onboarding duplication without adding new prerequisites.
- Audit touched lesson/exercise/feedback openings against the same shell and content hierarchy. Keep necessary instructions and media semantics.

**Gate:** each specialist route launches and returns correctly; full required text and sources are available; new lessons say Start, resumable lessons say Continue; guest flow and assessment behavior are unchanged.

### Phase 7 — integrated validation and release readiness

- Complete section 11, record evidence per screen/state, review actual diffs for media/state changes, and list remaining accessibility criteria/manual checks.
- Compare against both concept styles and the shared screen contract. Fix inconsistent card/control patterns at their shared owner.
- For a shipped update, follow [RELEASE_NOTES.md](../RELEASE_NOTES.md): add English and Arabic entries to the permanent release history, preserve prior entries, and regenerate the public copy using the documented script. A proposal-only document does not need a software release entry.
- Report implementation status, tests, manual checks, risks, and deployment status separately. Follow the user's actual release authorization; do not infer deployment permission from this design guide.

**Gate:** no known blocking test/accessibility/data-integrity failures; reviewable evidence and release notes when applicable; no unsupported claim of AAA conformance or production verification.

## 11. Verification: test behavior, not only screenshots

### Mandatory order from AGENTS.md

Run these sequentially and fix failures before proceeding to the next:

```sh
npx tsc --noEmit
npx vitest run
pnpm run lint
```

Keep zero type errors, all tests green, and no new ESLint/jsx-a11y errors. Do not weaken assertions or replace real state with mock success to satisfy a redesigned screenshot. If an unrelated baseline failure blocks the required gate, document it and do not call the work complete.

Then run the applicable existing browser/accessibility checks and the build/bundle checks required by repository guidance. Inspect the build script first: it invokes content/media generators. Respect the read-only media constraint and review generated diffs; do not invoke asset uploads or remapping. The repository has check:bundle and route-budget checks; passing a generic chunk-size warning threshold is not equivalent to passing those budgets.

### Required behavior checks for the redesign

| Check                  | Evidence that matters                                                                                                                                                                              |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Persistent title       | Measure the title before and after scrolling the actual main container; it remains visible. Verify one H1 and correct route title/back behavior.                                                   |
| First action           | At normal 390 × 844 and 1440 × 900 sizes, primary action is fully inside the usable viewport and clickable, not behind navigation/player or another overlay. Check its actual destination/session. |
| Focus visibility       | Keyboard through top, middle, and bottom of long pages in both directions; no focused component is partly covered by sticky regions. Test dialog focus return.                                     |
| Photos / Icons         | Same card/node dimensions, IDs, titles, order, actions, progress, and scroll position. Reload persists; failed storage does not falsely claim saving.                                              |
| Media request scope    | Cold-load Icons mode with an isolated browser context and inspect requests. Decorative browsing photos are not fetched by hidden elements; required lesson/reference media still work.             |
| Broken/offline media   | Browsing photos fall back without layout shift or dead controls. Teaching-image failures retain correct recovery and never change the answer. Test warm-cache and uncached cases separately.       |
| Map/list parity        | Assert ordered unit IDs and availability, not merely item counts. Open a unit from both views, return, and verify stable progress and route state.                                                 |
| Review behavior        | Real due count leads to the correct review queue; zero-due does not imply missing data or disable all practice.                                                                                    |
| Search/filter behavior | Search remains usable, results are announced appropriately, Clear filters works, and loading is distinguishable from zero results.                                                                 |
| Bilingual layout       | EN and AR, long strings, logical spacing, isolated English content, and no curriculum-order reversal.                                                                                              |
| Progress integrity     | Same stable-ID completion/review values before and after toggles, view changes, refresh, and returning from a lesson. No incidental persistence writes from display controls.                      |
| Resource budget        | No eager load of the full curriculum's photo set, no new large UI/chart dependency, no unnecessary content shard loading. Use repository budgets and inspect actual requests.                      |

Extend relevant existing tests rather than building a second test harness. Useful starting points include learning_path_cefr_switcher, curriculum_progression, navigation_state, course_lesson_navigation, responsive_layout, rtl_logical_properties, library_search_and_words, library_reference_navigation, and accessibility_settings tests under src/app/**tests**, plus e2e/accessibility.spec.ts, e2e/rtl_and_darkmode.spec.ts, and e2e/curriculum-discovery.spec.ts. Confirm current filenames before editing.

### Coverage matrix

- Capture every screen listed in section 7 at phone 390 × 844 and desktop 1440 × 900, before and after. Include a scrolled state, not just the top.
- Exercise narrow 320 CSS px reflow, an intermediate tablet width, and a short landscape viewport. Test 200% text and 400% browser zoom without imposing default-size fold targets.
- For shared shell/artwork components, cover Photos/Icons × light/dark × EN/AR at representative phone and desktop sizes. Check each screen at least once in Arabic and once in each artwork mode; expand combinations when a page has unique layout behavior.
- Include fresh learner, partial progress, completed unit, due/zero reviews, loading, empty, error, offline, and missing-photo states where applicable.
- Use Chromium and WebKit through the existing setup; test real iOS Safari and Android Chrome before claiming physical-device validation. Emulation alone is not a physical-device check.
- Manually test keyboard, NVDA with a supported desktop browser, and VoiceOver on Safari/iOS as available. Record anything unavailable as unverified, not passed. Automation does not replace this.
- Deterministic test media/fixtures can stabilize layout tests; label them as fixtures. Also inspect real approved media behavior before claiming the images work.

### Small usability check

With representative adult learners, including people with limited English, ask them to: start the next lesson, identify the page after scrolling, find an earlier unit, start due reviews, find a word in Library, and change browsing artwork. Observe hesitation and mistakes without coaching. Also ask whether they can distinguish Learn from Library.

As a project target, try to have at least four of five participants identify the primary action within five seconds at normal text size. This is a small qualitative check, not a statistically reliable success rate, a universal accessibility rule, or a learner speed score. Preserve accessible alternatives and fix observed barriers even if the aggregate target is met. Do not add new tracking/telemetry as part of this check without a separate requirement.

## 12. Ready-to-use prompt and handoff template

### Prompt for the implementing AI

```text
Implement the WordPix clear-screen redesign using
docs/roadmaps/WORDPIX_CLEAR_SCREENS_IMPLEMENTATION_GUIDE.md.

Read AGENTS.md and the guide's boundaries first. Inspect the actual source and
git status. Work through phases in order, starting with the first incomplete
phase. Keep each change small and reviewable. Reuse the shared shell, header,
course header, tokens, state owners, and existing lesson launch logic.

The goal is a persistent page title, an obvious first action, concise openings,
a semantic vector learning map with an equivalent list, and a device-local
Photos / Icons preference for browsing artwork only. Preserve teaching images,
curriculum IDs/order, progress, review scheduling, five-tab navigation, Arabic,
offline behavior, and all existing course capabilities.

R2 assets and all content-ID-to-media-URL mappings are read-only. Do not upload,
regenerate, rename, delete, replace, or remap them. Do not alter learner state
to make a mockup look correct. Use real data and same-size icon fallbacks.

Follow phase acceptance gates and the required tsc -> Vitest -> lint order.
Then perform appropriate browser, accessibility, responsive, and build checks,
inspecting generator scripts before running them. Do not claim AAA conformance
from automated checks or screenshots. Record unverified manual/device checks.

Preserve unrelated work. Do not add new dependencies unless justified by a real
gap. Do not deploy without the user's authorization. End with the handoff below,
including exact files changed, evidence, remaining failures, and next phase.
```

### Handoff after each phase

```text
Phase and status: [not started / in progress / blocked / verified]
Branch and HEAD:
Behavior changed:
Files changed and why:
Existing domain/state functions reused:
Data/R2 invariants checked:
Automated checks: command, result, date
Manual/browser checks: viewport, locale, theme, artwork, state, result
Screenshots/evidence paths:
Accessibility criteria checked and still unverified:
Known failures or limitations:
Release notes needed/completed:
Next incomplete phase and exact starting files:
Commit / deployment status:
```

### Final review checklist

- [ ] Page identity stays visible; content and focus are never covered.
- [ ] Each learning opening has one obvious, truthful next action.
- [ ] The five destinations have distinct purposes and shared visual rules.
- [ ] Map/list use the same stable unit IDs, order, status, and navigation.
- [ ] Photos/Icons changes browsing artwork only and survives reload correctly.
- [ ] No media upload, deletion, rename, reassignment, or learner-state migration occurred.
- [ ] All changed screens have appropriate loading/empty/error/offline behavior.
- [ ] Text contrast, target sizes, focus appearance, reflow, reduced motion, and RTL were measured/tested.
- [ ] Required automated checks pass; manual/device gaps are explicit.
- [ ] Required bilingual release notes exist for a shipped software update.
- [ ] Implementation, local validation, and production verification are reported separately.
