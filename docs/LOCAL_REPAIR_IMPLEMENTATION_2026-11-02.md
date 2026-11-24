# Local repair implementation and verification

Status: local implementation verified; production dependencies remain open. No merge, production deployment, R2 writes or media remapping.

This follows the user's request to repair the app locally and provide a working preview. The previous Antigravity handoff is historical evidence, not an approval ledger. Unrelated captures and the pre-existing offline-size derivative are preserved.

## Implemented

| Area | Local change | Evidence / limitation |
| --- | --- | --- |
| Public claims | Replaced company endorsements, fabricated statistics and testimonial with factual descriptions of the four courses, in English and Arabic. Kept old onboarding navigation and skip recovery. | No company endorsement is claimed. Existing provider privacy disclosures remain factual and separate. |
| Business / Conversation quiz state | One attempt ID, assessed-content revision, persisted order, current question, draft, submitted answers and independent first outcomes. Revised tasks start a fresh attempt; superseded attempts are archived. | Remount regression exercises the shared engine with real progress helpers; browser/provider checks are required below. |
| Results | Completion retains its original attempt identity; result history deduplicates by that ID. Practice of missed items is separate and does not emit another independent assessment. | Local merge preserves concurrent histories and superseded attempts. Hosted SQL migration is prepared, not applied or certified. |
| Quiz interaction | Selection precedes deliberate Check Answer in specialist quizzes. Complete option records are shuffled once, with displayed letters and keyboard order following that presentation. Course-owned next task replaces unrelated generic challenges. | Keyboard, focus and real rendered geometry checked separately; no blanket accessibility-conformance claim. |
| Hadith missing pictures | Choice remains unavailable until the illustration loads. Failure removes the choice, blocks independent completion and offers retry. Continuing without a complete assessment awards no pass, wrong result or completion XP. | All required checks must be answered before publishing an assessed result; confidence remains self-report. |
| Responsive design | Reflowing main navigation at enlarged text, calmer Home and Learn headers, non-sticky level filters, responsive specialist/practice grids, flexible course filters, bounded pronunciation media and wrapping controls. | Browser matrix covers phone/tablet/desktop and enlarged Arabic, not physical device certification. |
| Conversation | 400 individually authored rationale entries; 40 central-question translations and reachable optional Arabic support. Ten survey-number/time-sensitive recall items replaced by context questions with distinct IDs. Discussion focuses on one selectable prompt; final challenge is a separate integrated task with a solo route. | Original source passages/media mappings preserved. New explanations are assistant editorial work, not human-approved research or calibrated CEFR evidence. |
| Business | 545 unique Arabic glosses serve all 605 vocabulary rows, including Arabic search. Warm-ups are explicitly unscored reflection. Unit 22 has a substantial written case; its empty legacy input is not presented as the teaching case. Solo speaking route clarified. | New written case is labelled text-only; no replacement recording or device speech was invented. Existing answer-key repairs and missing assessments are retained. |
| Hadith understanding | Three source-based comprehension/meaning/application checks for each of the remaining 37 lessons (111 new items), while retaining a concise ten-question set and stable unchanged vocabulary IDs. Retrieval uses question-specific models. | Canonical source text is unchanged. New items are explicitly an editorial preview pending qualified source review. Legal/source boundaries are kept in sensitive passages. |
| Pronunciation review | Up to four existing targets with failed listening evidence enter a bounded supported review, with recorded audio and a full-lesson fallback. | Review does not overwrite original independent evidence or count unassessed speech as mastery. Stress/rhythm work remains in the full lesson. |
| Release history | Added bilingual 0.1.110 and regenerated the public notification derivative, preserving older entries. | This is the local preview version, not a production release claim. |

The item-level [editorial ledger](LOCAL_EDITORIAL_REVIEW_LEDGER_2026-11-02.json) contains 1,116 records: 400 rationales, 605 gloss applications and 111 Hadith understanding items, with source, objective, intended level, answer/distractors where applicable, modality and explicit review status. Intended levels inherit the existing course metadata; they are not fresh CEFR calibration.

## Images and recorded audio

No new images are needed to repair the reported layouts. The onboarding hero is an existing local image omitted by the read-only-media build; that build now includes the same original bytes. No R2 object or existing content-to-media mapping was changed. A protected-field comparison checks 3,124 catalog fields across six changed catalog/shard files; the canonical Hadith file is unchanged.

The read-only specialist visual-demand audit reports 400 Business and 400 Conversation quiz uses requiring a purpose decision, plus 26 Hadith uses requiring review. These are **not 826 confirmed missing-image generation requests**. Text-only reasoning questions do not automatically benefit from another illustration. Source/religious visuals require qualified review; no assets are generated or remapped merely to fill a frame.

The recorded-audio report contains 96,358 recordings marked available, with zero reported missing or broken entries, but its input digest is stale after source changes. The release gate therefore fails. Its old checksum/CORS claims were not re-certified by this task. The new case and understanding checks are text-only; existing audio mappings are untouched. Publishing remains blocked until a read-only transcript/recording reconciliation produces current evidence. The gate was not waived or rewritten to green.

## Verification ledger

- TypeScript: passed after implementation; final controller change is layout-only.
- Full unit/integration suite: pending final result. Intermediate runs caught obsolete endorsement/graded-warmup expectations, a new token declaration, and assertions that confused ARIA-disabled with native-disabled radios; these were corrected without deleting/skipping a test.
- Full ESLint: passed, including the final rerun (zero errors/warnings).
- Production build and bundle/route budgets: passed. Final toolbar refresh built successfully and bundle/route budgets pass.
- Real browser persistence, layout, keyboard, axe and offline checks: pending.
- Performance: before-build observations saved to `output/playwright/local-repair-before-performance.json`; three cold/warm contexts per locale and desktop / throttled mobile profile. After observations recorded in `output/quality-followup-2026-11-02/readiness.json`. This is a decoded-image readiness metric, not field performance or human task-completion evidence.

## External acceptance still required

Qualified religious/source and bilingual editorial review, listening to the recorded-audio sample queue, hosted migration/sync testing, physical-device and assistive-technology checks, and adult-learner usability outcomes cannot be invented. Local automated checks and assistant editorial work do not constitute those approvals. No full WCAG AAA conformance or production-readiness claim is made.


## Verification updates and controller follow-up

The user requested one controller row. Pair navigation now shares a flexible toolbar with model playback, speed and the stage action. The visible labels are shorter; previous/next retain explicit accessible names. Wrapping remains available for narrow screens and enlarged text. At 638px the five controls were measured on the same horizontal row. A follow-up tightened the speed button to the 44px minimum after the first geometry test found 37px.

A full intermediate suite passed 212 files / 3,324 tests. Subsequent checks include an actual written Conversation challenge instead of accepting a generic stance token, and item-sense-specific Business gloss overrides. The latest full rerun exposed a timeout in the existing usage-scene test under heavy host contention; do not describe the latest full tree as all-green until its rerun resolves.

The first affected desktop browser batch passed 13 of 18 cases. Failures included a wrong new Business test locator (the rendered UI has eight stages), a short speed target (fixed), compact-navigation timing, and two initial lazy-route waits during a rebuild. The three-project rerun and final lint are in progress. Tests are not skipped and this result is not blanket acceptance. Do not rebuild the output while browser verification is using it.

The layout capture matrix (70 states: seven screens × five width/text profiles × two locales) had no uncaught page errors. The corrected matrix showed no document/main horizontal overflow or clipped controls; screenshots are `output/playwright/local-*.png`. This measures the captured state, not every interaction or all WCAG criteria. Additional final-toolbar and productive-task checks are separate.

Before/after decoded-image readiness observations each used three cold/warm contexts per language/profile. Throttled mobile medians were EN cold 12,060→11,028ms / warm 4,277→3,871ms and AR cold 12,709→12,277ms / warm 4,309→4,004ms. Desktop cold AR varied from 1,127→2,647ms while its warm median fell 464→323ms; host/network contention prevents attributing every difference to code. No field-performance or universal speed-up claim is justified.

The read-only audio listening queue contains 114 entries with exact original keys, expected transcript, URL, source and pending review checks in `output/playwright/local-repair-audio-listening-queue.json`. No listening approval, upload or mapping change occurred.


### Settled-build results

The six new browser regressions passed in desktop Chromium and mobile Chrome. Mobile WebKit passed four in its first run; its two initial-route timeouts passed on a settled-build rerun. Coverage includes actual provider/IndexedDB draft and position restoration for Business and Conversation, completing ten questions and reopening one result without duplicate history, reachable Arabic translations, enlarged-text controls/menu/Escape focus, and the 638px one-row toolbar. The final toolbar geometry is all on one row, with each control at least 44×44px.

Full ESLint exited successfully with no findings in `local-repair-lint-final.log`. The latest full unit run completed 213 files with 3,324 passing and one five-second timeout in the existing usage-scene test during resource contention; a focused rerun of that test file, the written challenge and release notes passed all 13 tests. A final full rerun is in progress. Earlier full success (3,324 tests) predates the additional written-challenge regression, so it must not be described as the final 3,325-test result.

The corrected 70-state rendered matrix was repeated after the toolbar update with zero document/main overflow, zero horizontally clipped controls and zero uncaught page errors. See `output/playwright/local-repair-layout.json` and the final screenshots. The queued after-run performance measurements predate the final toolbar-only refinements; they are a bounded comparison of the repaired build and previous build, not a benchmark of every final route.


The settled-build follow-up batch passed 13/13 desktop browser checks: Hadith route/source integrity and practice flow, Conversation discovery, both-language enlarged-text focus/target/axe checks, and selected-unit preparation with real service-worker offline reopening. Full TypeScript exits cleanly. Final unit-suite result is recorded below.

Local verification link (on this computer): http://127.0.0.1:4174/wordpix/#/pronunciation/lesson-01 . Main app: http://127.0.0.1:4174/wordpix/#/learn . The server is a local production preview, not a public deployment.


## Final local results

- `npx tsc --noEmit`: passed, zero errors (`local-repair-typecheck-final.log`).
- `npx vitest run --maxWorkers=2`: **213 files, 3,325 tests passed**, 449.19 seconds (`local-repair-final-suite-rerun.log`). This supersedes the earlier contention timeout; that failed run remains saved.
- `pnpm run lint`: full clean run passed; the final post-suite ordered check also passed with zero findings (`local-repair-lint-verified.log`).
- Read-only-media production build: passed. Initial runtime 452.8 KiB gzip (490 KiB limit), reference browser 493.0/520 KiB, pronunciation 647.8/720 KiB. Other tracked route and bundle budgets passed.
- New browser regressions: all six pass across Chromium, mobile Chrome and mobile WebKit. The settled rerun resolved two WebKit initial-route timeouts; neither test was skipped or weakened.
- Additional desktop batch: **13/13 passed**, covering existing Hadith/Conversation flows, English/Arabic target/focus/axe checks and actual service-worker offline reopening.
- Rendered geometry: 70 captured states, no horizontal document/main overflow, clipped controls or uncaught page errors. Final 638px toolbar: one row and every controller at least 44×44px.
- Protected media references: 3,124 fields unchanged; canonical Hadith source unchanged. No new images, uploads, deletes or remapping.

The complete 582-case browser suite was not run; the affected scope and reruns above are the tested coverage. Hosted SQL and sync, physical-device / assistive-technology acceptance, recorded-audio reconciliation and qualified source/translation approvals remain separate pending acceptance work. Those limits do not prevent inspection of this local preview, but they prevent a production-ready / fully AAA-conformant / specialist-approved claim.


## Later media verification update

The read-only follow-up in [MEDIA_ACCEPTANCE_FOLLOWUP_2026-11-02.md](MEDIA_ACCEPTANCE_FOLLOWUP_2026-11-02.md) supersedes the earlier stale-digest technical blocker: the fresh 96,358-transcript reconciliation and recorded-audio gate pass. No recordings or mappings changed. Source/auditory review is not blanket-approved; the follow-up records specific source and image findings and 826 item-level visual-purpose decisions.
