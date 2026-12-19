# WordPix learning journey and improvement roadmap

The review from December 18 guides this work. The product goal is a clear answer to three questions: where am I, what have I learned, and what should I do next?

## Implemented locally

- Connected, numbered units follow the existing 200-unit sequence, grouped by CEFR stage.
- The recommended unit is explicitly marked as the next step. Every unit remains available.
- Each unit shows its outcome, difficulty, word progress and review count. Existing images appear as small previews.
- Mastery comes from strong word memory for every word in a unit. The milestone at the end of each stage uses that same definition.
- Journey overview explains the difference between browsing a unit and mastering its vocabulary. It uses existing saved data.
- English content has its own language and direction in the Arabic interface.
- Practice filters grow with text and use columns only when labels fit. Instructions are no longer clamped to one line.
- Navigation can use additional rows when needed. Its existing ResizeObserver reserves the actual bar height.
- The header preserves space for settings, search fields reserve less trailing space, and the CEFR selector uses a balanced grid.
- Voice preferences explain the existing automatic selection behavior in both languages.
- LibraryScreen replaces the misleading ExploreWorlds filename. The journey step is a separate component.
- Bilingual release history records the changes.
- Settings checks durable text readiness and the count and size of saved recordings without treating playback as a download.
- Story and pronunciation state have smaller, reusable modules; story practice resumes from saved checkpoints.
- Profile shows saved practice days and sessions from retained history separately from current strong vocabulary.
- Lesson results identify correctly answered words and words needing another try from the latest attempt in that session.
- Scenario content loads from the one range needed for a selected unit, and study still opens if that optional range fails.
- A repeatable cold and warm route profiler now records transfer, script and first useful content observations in English and Arabic.

## Product decisions

A unit remains open to exploration. No artificial locks, hearts, purchased skips or fabricated completion are introduced. Unit difficulty and path stage remain separate concepts. CEFR C2 can remain a target without claiming a complete C2 vocabulary path.

Mastery is a memory measure. A future lesson-completion indicator must use actual lesson completion events, with a separate label. No new progress schema is needed for this implementation.

## Next release gate

| Work                 | Acceptance evidence                                                                           | Current state                               |
| -------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------- |
| Journey and controls | English/Arabic at 320, 360, 390, 430px and desktop, all text settings, no intersecting labels | Implemented, validation recorded separately |
| Keyboard access      | Open units, switch phases, use radio arrows, visible focus and no overlay obstruction         | Requires focused browser verification       |
| Full accessibility   | Criterion-by-criterion WCAG 2.2 AAA review, all themes and screen-reader flows                | Outstanding                                 |
| Physical phones      | iPhone Safari and Android Chrome, landscape, keyboard and safe areas                          | Outstanding                                 |
| Release notes        | Both canonical and generated history, bilingual entry                                         | Prepared locally                            |

## Audio and offline reliability

1. Verify playing versus saved status in the existing download UI. A played clip must not imply a durable download.
2. Add interrupted-download and storage-failure scenarios to the routed Settings page coverage.
3. Test offline playback after closing the application and starting it again, including a missing index shard and evicted storage.
4. Measure bytes transferred during playback and background caching. Retain HTTP cache reuse.
5. Exercise Arabic and English buttons across the specialist courses on real phones.
6. Add aggregate failure telemetry by recording source only after reviewing existing privacy controls.

R2 references and content-to-media mappings remain read-only. This phase does not require asset regeneration or uploads.

## Settings and component maintenance

- Inventory SettingsModal consumers and share behavioral fields with SettingsPage before retirement. Keep the active page covered for preference persistence and offline controls.
- Extract session transitions from ExerciseStory with tests for interruption, resume, replay and completion.
- Split pronunciation lesson presentation where change history and profiling show benefit.
- Keep all progress keyed by unit ID through each refactor.

The active Settings page shares voice controls and preload behavior with the dormant modal. No production route imports `SettingsModal`; the remaining imports are historical component tests. Removing it is a separate cleanup with test migration, not a learner-facing blocker.

## Performance and visual refinement

- Capture cold/warm route transfer sizes, execution time, first useful lesson and tap-to-audio latency on a midrange phone.
- Split catalogs by lesson only when traces show unrelated data being fetched.
- Measure whether the new existing-image previews improve lesson starts and whether they increase initial transfer.
- Reduce remaining redundant curriculum disclosures after testing navigation with learners.
- Test the fresh A1 goal/Pre-A1 start explanation with learners, then refine recommendation copy without changing curriculum order.
- Consider showing the next five units and a stage overview if the connected stage is too long in usability tests.

## Follow-up learning experiences

- Short lesson checkpoints with explicit skill outcomes and actual completion records.
- End-of-lesson summary showing learned words, words to revisit and a single next action.
- Resume the exact activity after interruption using the existing state machine.
- Weekly summaries that distinguish practice effort, lesson completion and vocabulary mastery.
- Learner evaluation in English and Arabic before adding more rewards.

Each follow-up should include learner-facing outcomes, saved-state integrity checks, accessibility coverage and translated release notes.

The current seven-day summary counts retained practice sessions and active days. The existing session record does not distinguish lesson completion from review or assessment, so a separate weekly lesson-completion number requires a coordinated persisted event and Supabase schema migration. The app does not infer that number from practice sessions.

## Evidence still requiring people or devices

- A criterion-by-criterion WCAG 2.2 record is in `docs/agent/reports/WCAG_22_CRITERION_STATUS.md`. Many criteria still require manual evaluation; no AAA conformance claim is made.
- Physical iPhone Safari and Android Chrome playback, offline recovery, orientation and assistive technology checks require actual devices.
- Fresh A1 goal explanation, stage disclosures, and reward meaning require learner observation in English and Arabic before outcome claims can be made.
