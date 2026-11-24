# WordPix app experience and specialist-course review

**Review date:** 2 November 2026, Africa/Cairo.  
**Decision:** Improve the existing design through a focused repair and consistency pass. Correct assessment defects before expanding artwork or adding more lesson content.

This is an audit and improvement proposal. Application code, learner records, R2 objects, recordings, image assignments and release history were not changed by this review.

## Evidence and limits

- Reviewed saved UX, question-layout, pronunciation, editorial, media and quality reports, including the 2 November corrections to the October handoff.
- Inspected current source at `4f628e633`, including the shared quiz engine, four course shells, course catalogues, progression rules, vocabulary presentation and review/speaking stages.
- Scanned all **370 Business** and **400 Conversation** quiz records. Constructed the current **420 Hadith** practice questions across 42 lessons. Structural scans and representative editorial reading do not constitute semantic approval of every item.
- Inspected the existing local production preview, whose release metadata reports **0.1.108**. Captured representative lesson states for all four courses at **390×844, 768×1024, 1024×768 and 1440×900**, plus course-browser states at phone/tablet sizes. This was an existing build, not a newly packaged or deployed release.
- Checked four representative lesson states at **320×568 with 200% root text**, including Arabic RTL. Checked reload behavior for Business and Conversation quiz answers.
- Eight selected axe scans, four courses in English/Arabic, reported **zero automatically detected violations**. They also returned unresolved contrast checks and an ARIA check for manual review. They do not establish AAA conformance or screen-reader usability.
- No physical phone/tablet, human audio listening session, qualified religious review, or adult learning study was performed. Saved performance observations are identified as historical lab evidence, not fresh timing measurements from this review.

Raw measurements, scripts and screenshots are under `output/playwright/experience-review-*`. The report distinguishes **browser reproduced**, **source/data confirmed**, **saved evidence**, and **proposal** below.

Selected screenshots: [incorrect Business grading](../output/playwright/experience-review-business-grading.png), [empty Unit 20 quiz](../output/playwright/experience-review-business-empty-20.png), [phone Conversation quiz](../output/playwright/experience-review-conversation-quiz-390.png), [tablet Pronunciation](../output/playwright/experience-review-pronunciation-1024.png), and [phone Hadith preparation](../output/playwright/experience-review-hadith-390.png).

## 1. Findings to fix first

### P1 — Business can reject correct English and reward an incorrect answer

**Browser reproduced and data confirmed.** In Unit 1, question `q-1-1`, selecting “For a software company” is marked wrong. “At a library” is highlighted as correct. The explanation immediately says that Daniel works for a software company.

An exact comparison between answer text and the explicit answer prefix in explanations found **13 conflicts**: seven in Unit 1 and six in Unit 6. This is a minimum confirmed set, not a claim that other answers have all been approved.

Examples:

| Unit / question | Current key supports | Lesson/explanation supports |
| --- | --- | --- |
| 1 / `q-1-1` | At a library | For a software company |
| 1 / `q-1-2` | Teaches history | Works with business clients after purchase |
| 1 / `q-1-8` | work **on** a logistics company | work **for** a logistics company |
| 6 / `q-6-5` | summary | priority |

**Improve:** Review the 13 items against the input passage and intended grammar, correct the answer identity, and audit every other Business key. Preserve question IDs and historical progress. Add content checks that catch contradictions between the designated answer, rationale and lesson. Existing tests largely check that a key is A/B/C and options exist; those checks can pass with incorrect teaching content.

Evidence: `businessCatalog.units-01-20.json`, `BusinessExerciseStage.tsx`, `experience-review-content.json`, `experience-review-business-grading.png`.

### P1 — Three Business units have no quiz and cannot satisfy the normal completion rule

**Browser reproduced and source confirmed.** Units **20, 22 and 29** have empty `exercises` arrays:

- Unit 20: Project Tradeoffs.
- Unit 22: Management Conversations.
- Unit 29: Scaling Business.

Their quiz screens display **“Question 1 of 0”** and no question. The desktop view offers only “Continue lesson · answer later.” The Business completion rule requires the exercises stage, while that stage records completion through the quiz result callback. An empty desktop quiz has no normal result action, so a new attempt cannot meet that prerequisite through this flow.

**Improve:** Author lesson-aligned assessments for these units and guard the engine against an empty question set. If a unit deliberately has no quiz, represent that explicitly and provide a valid alternative assessment/completion rule. Do not invent a zero-question pass or award mastery for an unavailable assessment.

Evidence: `businessCatalog.units-01-20.json:10940`, `businessCatalog.units-21-40.json:758` and `:4230`, `businessProgress.ts`, `experience-review-business-empty-20.png`.

### P1 — English questions inherit Arabic language and RTL settings

**Browser reproduced and source confirmed.** In Arabic mode the shared Business and Conversation question stems have an effective language of `ar` and direction `rtl`, despite containing English. Their nearest language annotation is the Arabic document. This creates a punctuation/reading-order risk and gives assistive technology the wrong language instruction; an actual screen-reader listening test remains necessary.

**Improve:** Mark English stems, answer text and English explanations with `lang="en"` and `dir="ltr"`, while keeping navigation and Arabic support localized. Apply the same rule to result summaries and model responses. Verify mixed punctuation and keyboard order in both interface languages.

Evidence: `CurriculumQuizEngine.tsx`, the two quiz adapters, `experience-review-rtl.json`.

### P1/P2 — Interrupted Business and Conversation quizzes lose in-progress answers

**Browser reproduced and source confirmed.** Answering a question and reloading restores the lesson stage but resets its selected answer. Both tested answers returned `aria-checked="false"`. The shared engine owns answers only in component state; the course progress records retain a best score after completion rather than an in-progress question attempt.

**Improve:** Persist attempt identity, current question, answer IDs, first-attempt outcomes and question-set revision, keyed by stable course/unit/question IDs. Re-entering an attempt must not duplicate rewards. When content changes, explain a necessary restart instead of attaching old evidence to different questions. This should match the stronger saved-attempt behavior already implemented for Pronunciation.

### P2 — Some progress and completion copy is misleading

**Source/data confirmed; stage-number mismatch browser reproduced.** Business units with Recall show “Step 6 of 9 · Quiz” while the content still says “Stage 5 · Practice Exercise Set.” The stage tags are hardcoded translations. The Business review stage always renders “Lesson Completed” and congratulations even when reached by browsing past unfinished activities.

**Improve:** Derive stage position from the actual available stages, or remove the duplicate stage label. Render completion congratulations only when completion requirements are met. Otherwise show “Review this lesson” with the specific remaining actions. Separate lesson completion, self-reported confidence, listening results and demonstrated mastery.

### P2 — A failed Hadith picture can disclose the assessed answer

**Source-confirmed failure path.** `HadithImageClue` substitutes `ScenePlaceholder` when its image is missing or exhausted. The supplied clue is the label of the correct answer. That component displays the clue as text, while the picture-choice question remains answerable and scored.

**Improve:** An unavailable picture should produce an unavailable item, a different verified task, or explicitly assisted practice that does not count as independent image recognition. Preserve the source asset and URL. This is an assessment-state repair, not a request for new artwork.

Evidence: `HadithPractice.tsx:10`, its `clue` prop around line 153, and `SentenceQuestionSupport.tsx:16`.

## 2. Quiz design and question quality

### What is already working

The current plain prompts, distinct answer controls, single-question flow, non-colour feedback, accessible-sized question buttons and shared Business/Conversation engine are useful foundations. Earlier oversized question cards and ten appended Business instruction questions were already addressed. Do not restart that redesign.

### Confirmed catalogue patterns

| Measure | Business | Conversation |
| --- | --- | --- |
| Units | 40 | 40 |
| Questions | 370; three units empty | 400 |
| Correct-key distribution | A 194, B 89, C 87 | A 156, B 219, C 24, D 1 |
| Stronger bias | Units 2–5 and 7–10 have A correct for every question | Units 21–30 use only A/B; D is correct once in the entire course |
| Generic feedback template | None matching the Conversation template | All 400 explanations repeat the answer and say it is correct according to the lesson |
| Import artifacts in options | None found by the targeted scan | 40 options contain a trailing `---` separator, one in each unit's final question |

The option-position pattern makes guessing easier and weakens trust in scores. Balance the **display order of complete options**, preserving the correct option's identity. Changing answer keys alone would worsen the existing Business defect. Save a deterministic order within an attempt so reloads and keyboard navigation remain stable.

### Recommended interaction contract

1. One compact course/step context, one question counter, one prompt, an appropriate response area, feedback after submission, and one dominant next action.
2. Keep question navigation available through an optional outline. On phones the current row of ten question buttons consumes space and requires sideways scrolling; a compact “Question 3 of 10” with a jump disclosure is easier to scan.
3. Use one-column answers when sentences are long; use two columns only when the **available content width** supports them. Three options and four options need not look identical: educational quality determines the count.
4. Consider an explicit **Check answer** step for scored language questions. Currently selecting an option grades immediately; the shared radio arrow-key handler also changes the answer. Learners should be able to read and compare choices without accidentally committing through navigation. Keep any deliberate immediate-response pronunciation drill behavior clearly distinguished.
5. Feedback should explain the rule or contextual evidence and the learner's likely mistake. Example: “Use **cut back on + noun** to mean reduce: ‘cut back on social media.’ ‘Put away’ means move something to its storage place.” A statement that option B is correct teaches little.
6. Offer “Practise missed items” after results, alongside the course continuation. Show independent first-attempt performance separately from assisted retries. Do not turn repeated guessing into mastery.
7. Keep feedback in place, announce it once, retain keyboard focus, and ensure the next action stays reachable at enlarged text sizes. Long questions may scroll vertically; fitting every state without scrolling is not a suitable requirement.

**Remove the generic completion-task mismatch.** Both specialist adapters pass IDs such as `unit-01` into the shared completion challenge resolver. It matches topic names such as `office` and `hotel`, so these IDs fall back to the same **A2 Everyday Communication** introduction task, including for C1/C2 lessons. Pass the lesson's authored outcome explicitly, or continue directly to the course-owned Discussion/Challenge. Avoid adding an unrelated beginner task between an advanced quiz and its existing productive task. This is source-confirmed in `CurriculumQuizEngine.tsx:513` and `canDoScenarios.ts:195`.

### Editorial improvements

- Give every item a target skill, source/evidence, intended level, accepted answer, rationale and meaningful distractors.
- Use plausible distractors drawn from real learner confusions. Several early Business warm-up choices are conspicuously implausible, while the intended answer is much longer and more sophisticated.
- Do not score personal preference as objective correctness. Business Unit 1 asks “Which is harder: starting a conversation or keeping it going?” but supplies a designated correct view. Make it a reflection/poll, or rewrite it into a specific workplace scenario with defensible criteria.
- At C1/C2, assess register, implication, audience, evidence, negotiation and reformulation as well as vocabulary definitions. Advanced topic names alone do not establish advanced communicative competence.
- Use reading figures as evidence for a language task rather than repeatedly rewarding memorization of a percentage. Conversation Unit 1 includes a 53% survey-recall item; inference and paraphrase would usually contribute more to its speaking goal.
- Verify time-dependent research claims against their original sources. This audit does not declare the linked surveys or research claims correct or incorrect.

These recommendations align with the [University of Waterloo's multiple-choice design guidance](https://uwaterloo.ca/centre-for-teaching-excellence/catalogs/tip-sheets/designing-multiple-choice-questions), including meaningful distractors and avoiding cues to the answer.

## 3. Pronunciation

**Keep:** The 68-lesson/eight-chapter structure, saved per-target evidence, optional private recording, sound-help disclosures, contrast choices without answer-revealing pictures, separate listening/speaking evidence, and disabled online assessment. The older improvement plan's missing coverage and fuzzy transcription findings were addressed by the later implementation; they are not new open defects.

**Improve now:**

- **Fix `action.previous`.** Both language bundles omit this key, and the raw key appears in the visible desktop button and its accessible name.
- **Reflow the toolbar.** The current forced single row uses `flex-nowrap overflow-x-auto no-scrollbar`. At 390px, playback speed and **Start listening** are outside the initially visible area. At 1024px, the desktop side rail leaves the same problem in the activity pane. At 320px/200% Arabic, the measured toolbar has 990px of content inside 256px. Move pair navigation into a quiet row and keep Play, speed and the stage continuation visible through wrapping or a deliberate two-row layout.
- **Reduce image dominance.** The sampled tablet preview spends most of the activity pane on two tall photos. Use bounded preview media so the task, labels and continuation receive more space. Preserve necessary evidence and the learner's chosen text size.
- **Make review more direct.** The existing due-target action opens the lesson. A short weak-target drill could reduce repetition once its evidence and scheduling rules are designed; do not reset lesson history.
- **Retain honest assessment labels.** Record/compare is practice and self-reflection. Transcription is not phoneme accuracy. Do not re-enable online scoring as a visual polish change.

**Audio follow-up:** The saved implementation quarantines the reported pin issue and disables scored fallback; keep that protection. Current availability is not proof that every clip says the correct word, ending or stress. Finish the existing listening queue before generating more recordings. The newer audio follow-up treats silence/loudness flags as review signals rather than automatic repair instructions.

**Possible new visuals:** A small, reusable set of teacher-checked articulatory diagrams and stress/rhythm visuals may help where sound tips prove insufficient. These should be accurate instructional diagrams, ideally authored as clear vector artwork, rather than a large new set of decorative photos. There is no approved quantity from this audit.

## 4. Hadith

**Keep:** Canonical Arabic and translation, source citations, the clear distinction between language learning and religious instruction, meaningful adult examples, and optional self-reflection. The earlier source-display and narrow-layout corrections should remain.

**Improve now:**

- **Reduce entry clutter.** In the sampled Lesson 18 phone view, “Before reading (optional)” contains another framed activity, repeated “Notice before reading” headings, a scenario, answers and a proceed button before the actual source. The first screen is almost entirely preparatory material. Make this one collapsed optional activity, with a direct and visible route to the canonical source.
- **Broaden assessed learning.** Only the first **five** lessons have authored practice sets in `HADITH_EXERCISE_SETS`. The other **37** assemble one picture question and vocabulary recognition/reverse-recall questions. Ten questions per lesson conceal a limited skill mix. Add source comprehension, meaning-in-context, language form, paraphrase and a carefully reviewed application prompt. Avoid simply increasing the question count.
- **Use one vocabulary visual structure.** Put term, short gloss, model example and audio in predictable positions. Keep long linguistic/source notes in optional disclosures. Show the complete source rather than dividing it into visually competing cards.
- **Improve retrieval support.** Keep model answers concealed until requested, distinguish self-rating from scored understanding, and avoid using the first translation sentence as a generic substitute for a lesson-specific application model.
- **Protect assessment when images fail.** Apply the unavailable/assisted behavior described above.

**Content assurance:** A language teacher and qualified source reviewer should approve the relationship between source, translation, teaching explanation and question rationale. This review does not issue religious judgments or certify source interpretation.

**Images:** Reuse suitable reviewed images for ordinary actions and objects. Do not generate literal depictions to represent every abstract religious concept or source passage. Some lessons are clearer with source text, audio and a well-designed language task. Any new context image requires cultural/source appropriateness and assessment-safety review.

## 5. Conversation

**Keep:** The warm-up → reading → language bank/toolkit → quiz → discussion/challenge progression, topical adult material, useful frames and practical discussion follow-ups.

**Improve now:**

- Replace all **400** generic explanations with item-specific teaching feedback; remove the **40** trailing separator artifacts; correct the severe answer-position bias.
- Keep the reading or a short relevant excerpt available as optional reference during comprehension practice. Label assistance if used in an independent check.
- Consolidate overlapping Discussion and Challenge instructions. Choose a prompt, rehearse, optionally record, then use a concise task checklist. Avoid showing several panels that all ask the learner to explain the same position.
- Add a solo-practice variant where a task assumes a partner. A learner using a phone alone needs a clear role and a usable model/rehearsal path.
- Persist the Challenge checklist. It currently uses a local `Set`, so task ticks disappear on remount even though response text has a save path. Trim the response before testing whether it is non-empty; `response.length > 0` accepts whitespace.
- Review the curriculum's topic balance. It contains many technology, AI, privacy, media and ethics debates. Those are useful, but clearer labels and a future practical-interaction strand would help learners who expect everyday conversation. Repair the existing course before expanding it.

**Arabic support:** All **120** warm-up prompt `ar` fields are empty. This is distinct from the localized interface. Define what optional learner-language support is promised and provide reviewed Arabic glosses, instructions or summaries at the most useful points. Keep English target language visible; avoid doubling every paragraph by default. Some other Arabic fields are absent as well, so a field-presence count must not be advertised as complete translation.

**Images:** The 400 current quizzes are intentionally text-only. Keep that modality unless a specific task is redesigned to assess visual information. Adding an illustrative answer cue would weaken the task. A future comic/dialogue sequence might help a newly authored interaction task, but it is not required for every question.

## 6. Business

**Keep:** Workplace scenarios, the input/language/usage progression, the later units' corrected contextual questions, speaking simulations, and reuse of prior language.

**Improve now:**

- Fix the 13 confirmed answer conflicts and three empty quizzes first.
- Rework the all-A units and subjective warm-up questions. Early B1 answers use expressions such as “cross-functional kickoff calls” while the underlying dialogue is considerably simpler. Use direct learner-level wording, with optional workplace terminology support.
- Reduce overlap between Warm-up, Recall, Discussion and Speaking: each should have a clear purpose. Warm-up activates experience; Recall retrieves earlier language; Discussion develops reasoning; Speaking produces one workplace outcome.
- For later levels, add realistic constraints: audience, register, a disagreement to manage, limited time, or a trade-off. Test the wording and reasoning that achieve the outcome rather than only recognizing a definition.
- Correct hardcoded stage numbers and premature completion congratulations.
- Localize confidence choices (“Not Yet / Almost / Ready”). They are currently hardcoded English buttons and expose no pressed/checked state. Use a labeled radio group or equivalent selected-state semantics with shared focus styling.
- Preserve useful vocabulary definitions and examples while presenting only a manageable active set. Fifteen-plus reference terms can remain available, but the first practice block need not require learning all of them at once.

**Arabic support:** None of the **605** language-bank items has a populated `termAr` in the scanned Business catalogue; the current vocabulary adapter also does not forward an Arabic term to the shared table. Decide and implement a consistent optional support policy rather than silently implying that a translated interface means translated course content.

**Images:** Concrete workplace interactions can benefit from existing scene images. Abstract terms and idioms often need a short context/example more than a standalone picture. Use genuine instructional diagrams or clear app-rendered documents for future chart/email/report tasks. Do not use unreadable AI-generated document text as scored evidence.

## 7. Shared look, consistency and clutter

The warm neutral canvas, semantic colours, rounded controls and shared course cards already form a coherent visual foundation. The best next step is a **systematic polish pass**, rather than another theme replacement.

| Area | Improvement |
| --- | --- |
| Course browsers | Use the same order: title/level → resume action → search → filters → lessons. Business currently places level filters before search; Conversation reverses that order; other courses use status filters. Keep course-specific filters, but share placement, styling and behavior. |
| Status | Use consistent meanings for Not started, In progress, Completed, Due for review and Mastered. Avoid congratulations based solely on visiting a stage. |
| Resume | Label the action Start or Continue according to actual progress, and prioritize the most relevant saved attempt rather than relying only on the first matching catalogue item. |
| Headers | Keep one course context and one current-step display. Remove a second stage tag where it repeats the same information. |
| Typography | Use a restrained heading/body/metadata hierarchy. Reduce widespread heavy bold styling; reserve emphasis for the question and main action. Keep readable body text and AAA contrast. |
| Surfaces | Replace nested card-within-card help areas with separators and disclosures. Keep answer controls visually distinct from headings and help. |
| Actions | Use consistent verbs and placement: Play, Check answer, Next question, Continue, Back to course. Make “answer later” visibly secondary without hiding it. |
| Media | Give pending/error states a designed treatment. Some captured course cards had large blank media areas while remote images were pending; that does not establish missing artwork. Avoid a tall empty frame dominating a small screen. |
| Detail/help | Keep the existing info disclosures and accessible lesson details. Avoid adding explanatory text below every metric or an icon beside every heading. |
| Completion | Show a useful next action, weak items and review timing. Reduce large trophy/percentage decoration when it pushes recovery and continuation down the page. |

The five top-level tabs and separation between LearningPath and the four specialist courses should remain as locked product decisions.

## 8. Phone, tablet and desktop plan

The **16 standard-size representative lesson captures had no horizontal document overflow**. This is useful structural evidence, not proof of comfortable layouts. The key remaining issue is where space and attention are spent.

| Screen context | Observed issue / risk | Proposed treatment |
| --- | --- | --- |
| Phone, 390×844 | Business/Conversation quiz prompts begin around **395px** from the top: roughly half the screen is context, stage labels and question navigation. | Keep a compact course title/step row, one question counter and optional jump menu. Preserve 44px controls; reduce duplicated information instead of shrinking targets. |
| Phone, enlarged text | Headers naturally become tall; hidden horizontal toolbars become harder to discover. | Allow vertical scrolling. Wrap action groups; keep the main task reachable and remove redundant header rows. Do not force-fit by reducing the chosen text size. |
| Tablet portrait, 768×1024 | The stacked header remains spacious; photos and long answer grids can consume unnecessary room. | Use a compact top context, content-sized two-column layouts only where useful, and bounded media. Avoid a persistent desktop rail at this width. |
| Tablet landscape, 1024×768 | The desktop rail activates and consumes about 320px; Pronunciation's toolbar overflows the remaining activity width. | Base the layout on content width and height. Collapse/narrow the rail when the task cannot keep its controls visible. Use two-row controls and height-aware image sizing. |
| Desktop, 1440×900 | Some questions occupy only a small upper area; other stages use oversized media or multiple competing panels. | Keep prose near a comfortable reading measure; use spare space for relevant source/reference material, rather than larger type or decorative cards. |
| Short landscape / keyboard | Sticky regions and multiple independent scroll areas can reduce usable task height. | Preserve the existing short-height safeguards, keyboard reachability, focus clearance and safe-area padding. Validate actual keyboard opening and recording controls on devices. |

At 320px/200% text, document overflow remained absent, but some course main containers reported internal overflow and need targeted visual/focus inspection. Closed navigation content and deliberate scroll regions make a single `scrollWidth` comparison insufficient to declare a visible clipping defect.

Acceptance should cover 320, 390, 768, 1024, 1280 and 1440px; short landscape; English/Arabic; light/dark/high contrast; reduced motion; keyboard; and enlarged text. Check **both dimensions** of visible targets and the focused skip link. Do not repeat the old audit's `width < 44 && height < 44` mistake.

[W3C reflow guidance](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) supports preserving information and functionality at narrow effective widths. The AAA focus appearance requirement is **2.4.13**; **2.4.12** addresses focus not being obscured. Both matter for the course's sticky navigation. See [W3C focus appearance](https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html).

## 9. Do we need to generate more images?

**There is no evidence for another broad generation batch.** Some additional instructional visuals may be worthwhile after content and reuse review, but no reliable new-image count can be approved from these queues.

| Area | Decision |
| --- | --- |
| 370 Business + 400 Conversation quiz prompts | Keep the current text-only assessment purpose. No automatic image generation. |
| Five weather scenes flagged by an older handoff | No repair upload needed: the 2 November follow-up verified the intentional app-origin copies and their bytes. |
| Existing reviewed display holds | Keep them. A suppressed wrong image is safer than restoring an unreviewed candidate to fill space. |
| Ten held Library candidates | Still need full-image/context review. Keyword matches are not approval, and this is not evidence that ten new drawings are required. |
| Pronunciation | Consider a small reusable diagram set only after teacher/learner evidence identifies a teaching need. |
| Hadith | Reuse relevant action/object images where appropriate; retain text/audio for abstract teaching. |
| Business/Conversation vocabulary | Check intended sense, action, context and crop against existing artwork first. Use context sentences where a picture adds little. |
| Large but relevant images | Evaluate responsive delivery as performance work, not regeneration. New derivatives/uploads or mapping changes remain outside this review. |
| New visual question types | Define the task, correct answer, distractors and accessible equivalent first; then commission only the necessary evidence image. |

The 30 October follow-up records **142 held picture/context pairings** and a separate triage of technically flagged active assets. These are not 142 approved regeneration jobs. Older missing-use queues overlap, include reusable candidates, and count uses rather than unique pictures.

For each future candidate, record stable context IDs, exact text, purpose, existing media identity, current served-byte evidence, full-image semantic review, crop, alternative text and assessment safety. Approve content before art, and art before any separately authorized publication. The R2 read-only constraint includes remapping an existing image, even if no upload is needed.

## 10. Saved-report reconciliation and wider app follow-up

| Saved finding | Current interpretation |
| --- | --- |
| Oversized question cards, crowded old navigation, Business placeholder options | Earlier implementation reports document repairs. Preserve those changes; focus on the defects identified above. |
| Pronunciation lacked per-target checks; fuzzy recognition implied accuracy | Later implementation records coverage/evidence separation and stricter recognition. Online assessment remains disabled. |
| Practice awarded empty-review XP; word senses collided; malformed navigation crashed | October implementation reports and regressions address these. This review did not reproduce them as current defects. |
| Small skip-link/narrow course controls | The 2 November follow-up records fixes, including Hadith inline targets. Do not reopen based on an unfocused, visually hidden skip-link measurement. |
| Weather images “missing from R2” | Corrected: intentional local delivery is functioning; no upload needed. |
| Broad semantic image approvals in an automated handoff | The 2 November review downgraded keyword-derived approvals to triage. Keep fresh byte/context review requirements. |
| Mobile readiness | Still material. Saved repeated 2 November lab medians for camping-site pictures were about **10.7s English / 11.6s Arabic cold**, and **4.2s / 4.1s warm**, under 1.024Mbps, 150ms latency and 4× CPU emulation. These are not physical-device measurements. |
| Specialist sync | Client/migration support was implemented, but hosted staging/two-device validation remains pending in the saved follow-up. Do not equate a local pass with hosted account-sync certification. |
| Editorial approval | Fresh read-only check still reports **87/200 vocabulary units read**, **113 pending**, and **zero complete lesson approvals**. The vocabulary count is not the number of fully approved lessons. |
| Audio | File/transcript coverage does not approve sound identity, stress, intelligibility or recording quality. Finish human listening and physical playback checks. |

**Performance next step:** Run a bounded shared startup/course/audio payload experiment against the saved baseline. Keep IDs, resolver precedence, URL mappings, recording selections and offline behavior identical. Measure before/after with the same network/CPU profiles and repeated runs. Do not inflate bundle limits or claim a hover preload fixes a cold start.

**Editorial next step:** Review a small representative set from each course across levels. Check natural English, Arabic support, source alignment, distractors, explanations and independent transfer after a delay. Map outcomes to the [Council of Europe's CEFR descriptors](https://www.coe.int/en/web/common-european-framework-reference-languages/cefr-descriptors); subject complexity and a CEFR badge are not calibration evidence.

**Device next step:** Complete the existing physical Android/TalkBack, iPhone/VoiceOver, tablet rotation, microphone refusal/interruption, airplane-mode/reconnect and storage-pressure checklist. Observe whether adults can find the next action, recover from a wrong answer and resume without coaching.

## 11. Recommended delivery sequence

1. **Assessment correctness and honesty:** Business answer conflicts and empty units; unavailable Hadith picture scoring; accurate completion status; English language annotations in Arabic mode.
2. **Reliable interaction:** Save quiz attempts and relevant checklists, repair missing localization, expose selected confidence state, and align keyboard selection/submission behavior.
3. **Decluttering and responsive polish:** Pronunciation toolbar first; then compact shared quiz headers, content-width breakpoints, course-browser filter consistency and optional Hadith preparation.
4. **Teaching quality:** Conversation feedback/artifacts/bias; Business distractors and warm-up wording; authored Hadith comprehension/application; level-appropriate productive tasks and targeted Arabic support.
5. **Performance and evidence:** Shared loading costs, physical-device journeys, hosted sync validation, audio listening, accessibility criteria and adult learning/retention checks.
6. **Selective media:** Review/reuse first. Generate only approved teaching visuals that remain necessary after the previous steps.

Each software batch should preserve media mappings and stable progress identities, add English/Arabic release history, and pass TypeScript → unit tests → lint, followed by relevant production/browser/offline checks. A documentation-only audit does not require a new software release entry.

## 12. Review validation

- TypeScript: `npx tsc --noEmit` passed.
- Unit/integration tests: `npx vitest run --maxWorkers=2` passed **205 files / 3,280 tests**. The worker limit bounds workstation load; no test was skipped.
- Lint: `pnpm run lint` passed.
- The passing suite does **not** invalidate the semantic defects above: existing structural tests do not verify every intended answer or require every Business unit to contain questions.
- No new production build, deployment, asset generation or R2 mutation was performed. The existing unrelated offline-size derivative and capture scripts were preserved.

## Saved reports used

- `docs/QUALITY_FOLLOWUP_2026-11-02.md`
- `docs/UX_REVIEW_2026-10-28.md`
- `docs/APP_REVIEW_2026-10-23.md` and `APP_REVIEW_IMPLEMENTATION_2026-10-23.md`
- `docs/QUESTION_LAYOUT_REVIEW_2026-10-19.md` and its follow-up
- `docs/LESSON_LAYOUT_REVIEW.md`, `LESSON_NAVIGATION_UX.md`, `18_CONTENT_SIMPLICITY.md`
- `docs/PRONUNCIATION_IMPROVEMENT_PLAN.md`, `PRONUNCIATION_IMPLEMENTATION_VALIDATION.md`, `PRONUNCIATION_DECLUTTERING_VALIDATION.md`
- `docs/lesson-content-audit/HADITH-REVIEW.md` and `manual-review-progress.json`
- `docs/NEXT_STEPS_AUDIO_VISUAL_QUALITY_2026-10-31.md`
- `docs/media/SPECIALIST_QUIZ_VISUAL_PURPOSE.md`, `PERFORMANCE_IMAGE_FOLLOWUP_2026-10-30.md`, `REVIEW_WORKFLOW.md`
- `output/antigravity-quality-2026-10-31/summary.md`, interpreted through the later corrections.
