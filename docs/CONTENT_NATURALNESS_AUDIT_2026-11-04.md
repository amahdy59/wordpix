# English content naturalness audit — November 4, 2026

## Result and limits

The vocabulary-substitution story and casual-dialogue generators have been
removed from learner-facing story practice and the recording planner. Missing
material now has an English/Arabic unavailable state and a way to continue,
without recording an assessed answer. Contextual drills no longer substitute
word-identification frames for meaningful examples. Dictionary gaps no longer
receive invented everyday sentences or a fabricated Arabic example translation.

**The existing content bank is not certified as natural or editorially approved
by this audit.** This is a source-wide automated inventory/screening pass, an
actual-selector coverage pass, and a documented 32-excerpt editorial sample.
Rule flags identify review candidates, not confirmed errors. The unflagged
remainder is not automatically approved. Subject accuracy, CEFR suitability,
Arabic translation quality, and full lesson coherence need separate review.

The app's existing lesson approval records establish release eligibility; they
do not establish that the underlying prose is authentic or task-based.

## Coverage and reproducible evidence

Run `node scripts/audit_content_naturalness.mjs` from the repository root.
It writes local evidence under `output/content-naturalness/`:

- `source-evidence.json`: scanned filenames and SHA-256 values.
- `inventory.json`: source excerpts plus records from actual learner selectors.
- `review-queue.json`: exact source, location, text, rule, and review severity.
- `runtime-content-gaps.json`: unit/lesson/word IDs that lack suitable material.
- `historical-template-transcripts.json`: the old frozen recording plan's exact
  template-produced transcripts. These are evidence, not generation inputs.
- `summary.json`: counts and the combined source fingerprint.

The November 4 run screened **938 source files**, **116,469 record occurrences**,
and **62,085 distinct English strings**. Occurrences include repeated source and
runtime representations; these are not counts of independent lessons.

| Category                                 | Record occurrences |
| ---------------------------------------- | -----------------: |
| Stories/readings/scenarios               |             12,528 |
| Dialogue lines                           |              2,201 |
| Example sentences                        |             27,361 |
| Quiz questions, answers and explanations |             62,639 |
| Other contextual text                    |             11,740 |

The source pass reads canonical TS/JSON in `data`, `learning`, and
`exercises/content`, and avoids manifests, media metadata, archived unit shards,
and derived content chunks. The runtime pass loads vocabulary, released usage,
story selectors, and contextual-sentence selectors. Generated chunks are covered
through their canonical sources/runtime loaders rather than counted as additional
authored content. Some source excerpts may be withheld or superseded at runtime;
their file existence is not proof of learner exposure.

Runtime coverage: **201 catalog units** (the 200-unit vocabulary path plus the
separate legacy Hadith entry), **865 groups**, and **11,854 vocabulary records**.
There are **864 released usage lessons** and **864 structurally available story
bundles**. Those numbers describe availability, not editorial quality.

The unavailable Hadith vocabulary story bundle does not remove or alter the
dedicated Hadith curriculum. The dedicated Hadith route already redirects
separately; this audit does not claim the quoted bad passage was observed in the
live deployed Hadith screen.

## Confirmed defects and implemented removal

1. **Mechanical narrative:** labels were inserted into noun/tool slots regardless
   of meaning or part of speech, producing “the clean judged” and “used the
   intend”. The generator and its fabricated quizzes are gone. Missing bundles
   return `null`, and the UI handles that state explicitly.
2. **Mechanical dialogue:** the same “Have you seen the new …” conversation was
   assembled for unrelated vocabulary lists. It has been removed from the UI
   and recording planner; authored usage scenes remain available.
3. **False contextual practice:** there are **1,255 word/lesson combinations**
   without a target-specific contextual example. Word-identification sentences
   are explicitly marked as such and cannot enter the context-fill, gap-fill,
   or sentence-builder assessment. Missing material earns no answer credit.
   Existing explicit picture/word identification remains legitimate recognition
   practice and is not called an everyday usage example.
4. **Invented dictionary examples:** unknown words and missing extended examples
   no longer receive “The … is used in daily life”, identification frames, or an
   unrelated stock Arabic translation as example text. Existing real examples
   remain intact. The canonical dictionary and generated core agree.
5. **Invalid completion questions:** the usage-to-story adapter now requires a
   whole-word answer occurrence and distinct choices. A missing answer or a
   substring inside a longer word cannot manufacture a completion question.
6. **Unrelated mastery credit:** story comprehension previously selected a word
   by question-array position. It now awards word-level assessment only when
   the correct answer explicitly identifies a word in that lesson. A general
   comprehension response is not evidence that an unrelated word was mastered.

The November 2 recording snapshot contains **8,348 matching template transcripts**
across **865 source groups**, totalling **1,434,786 characters**. This does not mean
all were played to learners. The planner deliberately included no-usage fallback
contexts even when approved usage was available.

## Remaining editorial findings

The screening queue contains **366 distinct flagged strings** and **640 rule
observations** (a text may have several reasons and source/runtime occurrences).

| Screening reason                                  | Occurrences | Interpretation                                                                           |
| ------------------------------------------------- | ----------: | ---------------------------------------------------------------------------------------- |
| Generic staging instead of a concrete interaction |         256 | Review repeated “An adult compares…” / “During a routine…” scenarios                     |
| Long prose needing an editorial read              |         130 | Triage only; length is not a defect                                                      |
| Answer may already be named in question           |         116 | Check the entire task; substrings and legitimate definition clues can be false positives |
| Number/word-list density                          |          99 | Some counting and reference tasks are valid; distinguish them from authentic usage       |
| Double sentence punctuation                       |          34 | Source and assembled versions can duplicate the same defect                              |
| Describes lesson terminology rather than using it |           5 | Review as reference/instruction versus contextual-example content                        |

Explicit “Spaced retrieval: Use the earlier word…” instructions are not labelled
fake examples merely because they mention a word and a lesson. Wrong quiz options
are not automatically treated as language models to emulate.

The deterministic editorial sample is preserved in
[`CONTENT_NATURALNESS_EDITORIAL_SAMPLE_2026-11-04.json`](CONTENT_NATURALNESS_EDITORIAL_SAMPLE_2026-11-04.json).
It contains eight excerpts per requested category, the exact original text,
source location, verdict, and reasoning. It also retains sound material and
records cases requiring more context rather than forcing a pass/fail conclusion.

Confirmed sample priorities include:

- **Bicycle shop:** a leg-warmer scenario is interrupted by “Wrenches turn nuts,
  and tire levers pop tires.” This unrelated aside is vocabulary padding, not a
  coherent interaction.
- **Bedroom reading:** a sequence lists glasses, albums, books, electronics and
  furniture with little causal connection. Rewrite around an actual packing or
  setup decision rather than requiring every noun to appear.
- **Materials/subway/hospital scenes:** several are definitions and classifications.
  They can support reference or terminology recall; do not present them as
  authentic conversations, narratives, inference, or independent transfer.
- **Coral reef prompt:** “dramatic”, “abysses”, “thrilling”, and “cascading” make
  a simple identification question unnecessarily ornate. Elsewhere, “The diver
  spits anti-fog drops into the diving mask” needs an editorial and subject check.
- **Example for `grow up`:** “Children grow up so fast when playing outside every
  day” adds an unsupported connection to outdoor play instead of a clean phrasal
  verb example.
- **Playground quiz explanation:** the preposition explanation overgeneralises a
  rule and omits articles in its equipment list. Ground it in the exact cited
  example and sense.
- **Business dialogue:** sampled long turns attributed to `Narrator` really are
  intentional case narration. They should not be condemned merely for not
  sounding like spontaneous conversation.
- **Domain examples:** finance, flag codes, health, and technical procedures can
  be grammatically natural while still needing a qualified factual/contextual
  check. This audit does not validate their advice or factual claims.

These findings are a rewrite/review backlog. They have not been mass-rewritten
or represented as corrected merely because the mechanical fallbacks are removed.

## Recording hold and preservation

No new HeyGen recordings were requested in this task. The old Nadine snapshot is
blocked by `editorial-hold.json` in `C:/Users/AhmedMahdy/WordPixAudio/heygen-nadine`.
The worker checks that hold before requesting credentials or making API calls.
All twelve pilot clips remain preserved, including the defective-text sample as
evidence. Do not resume that snapshot after deleting the hold.

Existing ElevenLabs/Edge recordings, R2 objects, audio/image URLs, content-to-media
mappings, and learner progress are unchanged. The recording planner's transcript
candidates change; no media reconciliation, relinking, upload or deletion ran.

Next editorial work should fix weak scenes in coherent lesson batches, review
their dependent questions/options/explanations together, and approve a fresh,
exact transcript corpus before any further voice generation. Technical tests and
audio decoding cannot establish natural language quality.

## Verification

The final implementation passed TypeScript, all **3,343 Vitest tests** across
**215 files**, and ESLint. The standalone Nadine worker's **12 tests** pass,
including the editorial hold; an attempted one-clip run exited before requesting
credentials or sending a generation call. The secret-hygiene check also passed.

Component regressions cover English/Arabic unavailable story, dialogue and quiz
states, continuation without assessment credit, contextual-example withholding,
loading, the optional skip-to-reading path, real quiz blanks, substring rejection,
duplicate options, and punctuation in target terms.

A browser fixture using the actual notice, translation provider and shared button
passed axe's WCAG A/AA rule checks in English/Arabic and light/dark modes at
390 × 844 px. Keyboard focus and Enter continuation worked, touch targets exceeded
44 × 44 px, and the focus outline measured 3 px. Measured English fixture contrast
ratios were 16.69:1/13.98:1 for notice text, 8.98:1/8.25:1 for button text, and
7.69:1/9.67:1 for the focused outline against the surrounding surface
(light/dark respectively). The fixture uses the existing compiled design-token
stylesheet. These focused checks do not establish app-wide AAA conformance or
replace an end-to-end audit of every lesson.

Local logs and screenshots are under `output/content-naturalness/`; complete
test/lint logs are `output/content-naturalness-vitest-final.log` and
`output/content-naturalness-lint.log`. No commit or deployment was performed.
