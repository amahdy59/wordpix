# WordPix Global Visual & Arabic Audit — Progress & Resume Handoff

**Date**: 2026-12-22
**Workspace**: `wordpix` (`main` branch, uncommitted audit remediations & generated ledgers ready to continue)
**Policy Rules Enforced**:

- **Zero unveiled women**: Any image depicting a woman/older girl with uncovered head/hair is replaced with a clean male, veiled, or object/scene asset, or withheld from learner display.
- **Semantic accuracy & no text leaks**: Reject and replace/withhold mismatches and images containing baked-in target answers or garbled AI text.
- **R2 & cost guardrails**: Zero Cloudflare bucket creation, zero extra charges, zero R2 deletions (`output/media-catalog/r2-inventory.json` is strictly read-only), and **no reliance on `GEMINI_API_KEY`**.

---

## 1. Executive Coverage Ledger (Directly Observed Metrics)

Source metrics computed by [`audit-metrics.mjs`](../outputs/01a29aa1-2dbe-7eb0-9bfa-ed5d1599e9de/audit-metrics.mjs) against `outputs/01a29aa1-2dbe-7eb0-9bfa-ed5d1599e9de/`:

| Scope / Dataset                                              |                                                                                          Count | Audit Status                                                                                          |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------: | ----------------------------------------------------------------------------------------------------- |
| Total exported visual rows (`images.json`)                   |                                                          **71,320** (`65,539` distinct checks) | **Final verified export (`0` Needs visual review)**                                                   |
| R2 inventory keys (`output/media-catalog/r2-inventory.json`) |                                                 **196,570** (`47,183` canonical image entries) | Read-only R2 snapshot + `output/media-catalog/descriptive-asset-catalog.json`                         |
| **Specialist + Core-Story distinct assets**                  |                                                      **2,699** (`spec-00.png`..`spec-107.png`) | **100% visually screened & fixed**                                                                    |
| **Core distinct active assets (Passes 1–3)**                 |                                                                                     **18,848** | **100% visually screened (`18,848 / 18,848`)**                                                        |
| └─ Core Pass-1 (Human-tagged + Borderline woman)             |          **3,364** human + **188** flagged (`135` sheets `ch-000..134` + `ch-borderline-0..3`) | **100% visually screened & applied (`307` defects)**                                                  |
| └─ Core Pass-2 (Broad Social/Occupation/Scene)               |                             **4,209** (`169` sheets `p2-000..168` + `p2-zoom-borderline-0..4`) | **100% visually screened & applied (`241` defects)**                                                  |
| └─ Core Pass-3 (`pureRest` — remaining active pool)          | **11,089** (`309` sheets `rest-000..308` + `16` border zoom + `7` err retries + `8` text zoom) | **100% visually screened & applied (`388` defects, `133` R2 fixes)**                                  |
| └─ Post-fix NVR & Empty/Withheld Slot Remaps                 |  **233** NVR (`7` sheets) + **821** narrow remap (`23` sheets) + **829** deep R2 (`24` sheets) | **100% visually verified (`357` Pass-1 groups + `63` vocab / `37` sentence / `9` scene deep remaps)** |

### Live Override & Hold Stores (Final After Deep R2 Remap)

| File                                                        | Current Entries | Notes                                                                                             |
| ----------------------------------------------------------- | --------------: | ------------------------------------------------------------------------------------------------- |
| `src/app/content/reviewedQuestionVisuals.json`              |       **4,847** | `380` `visual: null` hides · includes Pass-3, promoted RQV, and deep R2 `word-reference` upgrades |
| `src/app/content/reviewedImageHolds.json`                   |       **2,137** | Exact-context sentence, fallback, and `usage-scene` hides (SHA-256 pinned)                        |
| `src/app/content/reviewedVocabularyHolds.json`              |         **297** | Remaining unillustrated vocabulary slots (down from `383` -> `360` -> `297` after R2 remaps)      |
| `src/app/generated/reviewedVocabularyImageSelections.json`  |         **331** | Clean replacement mappings applied by `resolveAssetUrl`                                           |
| `src/app/content/sceneMediaCorrections.json`                |          **41** | Verified scene replacements applied by `correctScene`                                             |
| `src/app/learning/shared/reviewedSpecialistMedia.ts`        |  Overrides live | Fixes 9 Business + 8 Conversation Specialist defects                                              |
| `src/app/learning/foundations/figmaPronunciationCatalog.ts` |  Overrides live | Fixes `beg` & `cook` in `PRONUNCIATION_IMAGE_OVERRIDES`                                           |
| `src/app/learning/hadith/figmaHadithContent.json`           |    Updated live | Updated `no one may act alone` & `what good can I do` refs                                        |

---

## 2. Architecture & Code Guardrails Added

1. **Custom R2 Production Domain (`src/utils/assetUrl.ts`)**:
   - Updated `DEFAULT_CDN_BASE` to `https://wordpix-media.creativemahdy.space` (zero-cost custom domain on existing R2 bucket, avoiding `r2.dev` rate limits).
2. **Vocabulary & Story Hold Enforcement**:
   - Added [`src/app/content/reviewedVocabularyHolds.ts`](../src/app/content/reviewedVocabularyHolds.ts) and wired `isReviewedVocabularyHeld(...)` across:
     - [`src/app/shared/WordImage.tsx`](../src/app/shared/WordImage.tsx)
     - [`src/app/content/reviewedQuestionVisuals.ts`](../src/app/content/reviewedQuestionVisuals.ts) (`getSentenceVocabularyFallback`)
     - [`src/app/exercises/ExerciseStory.tsx`](../src/app/exercises/ExerciseStory.tsx) (`heroWord` & `words.map`)
     - [`src/app/core/LibraryWordCard.tsx`](../src/app/core/LibraryWordCard.tsx)
     - [`src/app/learning/LearningMaterialsScreen.tsx`](../src/app/learning/LearningMaterialsScreen.tsx)
3. **Specialist Override Layer**:
   - Created [`src/app/learning/shared/reviewedSpecialistMedia.ts`](../src/app/learning/shared/reviewedSpecialistMedia.ts) (`REVIEWED_SPECIALIST_MEDIA_OVERRIDES`, `resolveSpecialistAssetUrl`) and wired it into all 7 Business/Conversation display stages and `scripts/audit_specialist_visuals.mjs`, preserving strict URL schema checks in `business_curriculum.test.ts` and `conversation_curriculum.test.ts`.
4. **Arabic Content Repairs Already Applied**:
   - Restored Arabic translations & prompts in `conversationCatalog.units-01-20.json`, `conversationCatalog.units-21-40.json`, `conversationCatalog.json` (and ran `scripts/shard_specialist_catalogs.mjs`).
   - Corrected bilingual/usage Arabic glosses across core units (including `five-senses` `fragrance`, unit JSONs in `src/app/data/bilingual/`, `recordedReferenceExamples.json`, and `hadith-niyyah.json`).

---

## 3. Pass-1 & Pass-2 Visual Audit Findings & Fixes

### Specialist & Core-Story (Complete)

- **Business (9 fixes)**: `unit-24/vocab-adapt`, `unit-31/32/34/37/38/39` heroes, `unit-38/redeployment`, `unit-40/opportunity-cost`.
- **Conversation (8 fixes)**: `unit-01/stay-in-touch`, `unit-03/sell-out`, `unit-06/family-hero`, `unit-16/personal-data`, `unit-23/precarity`, `unit-37/choice-architecture`, `unit-38/park-hero`, `unit-39/newspaper-office-hero`.
- **Hadith (2 fixes)**: `no one may act alone` (`c85547fd7d90c264a00ae1fb9153fc0d55dfd28d`), `what good can I do` (`cd494b17f2224c8a9eff8d3afc644edc470495f4`).
- **Pronunciation (2 fixes)**: `beg` (`4aad2b5d...` -> male), `cook` (`16103e91...` -> `cooking-methods-hero-d24d23c0b886.avif`).

### Core Pass-1 (`307` distinct defects across `1,000` usages — Complete)

- Breakdown: **215 `unveiled_woman`**, **58 `text_leak`**, **34 `mismatch`** (including `61` borderline zoom checks on `ch-borderline-0..3.png` -> `18` rejected, `43` kept).
- Applied via `outputs/01a29aa1-2dbe-7eb0-9bfa-ed5d1599e9de/apply-core-defects.mjs` (plus dedup & cleanup of `77` stale `referencePath` entries).

### Core Pass-2 (`241` distinct defects across `760` usages — Screened & Applied Today)

- Breakdown (`pass2-confirmed-defects.json`):
  - **`160` `unveiled_woman`**: newspaper-office, tv-studio, orchestra, theater, subway, pharmacy, vet-clinic, police-station, airport, museum, train-station, community-center, sports-center, restaurant, relationships-roles, runway-show, etc.
  - **`20` `mismatch`**: including `dentist/excavator` (#3659 inline tracked bulldozer SVG instead of dental instrument), `runway-show/magazine` (#65 dental magazines), `art-studio/scene-4` (#339 mountains for silicone mold), `laboratory/scene-4` (#809 beaker for barcode), `fruits/strawberry` (#1527 watermelon), `car-parts-mechanics/car-parts-mechanics-2-optional-1` (#1786 charcuterie kitchen table), `dental-clinic/headgear` (#2241 fantasy tiara), `graduation/grateful` (#2290 sliced fig), `human-body-lower-body/scene-4` (#3212 pelvis for knee), `meeting-room/handout` (#4077 gold brain model), and surreal outdoor-terrain fabric generations (`#1191, #1194–1199, #1210–1211, #1230`).
  - **`61` `text_leak`**: including `supermarket/salmon` (#193 `ATLANTIC SALMON`), `art-studio/scene-1` (#352 `ARTIST'S TURPENING`), `computer-lab/scene-1` (#377 `NETWORK DEFENSE FIREWALL`), `courtroom` (`#767 ACQUITTAL`, `#768 ARREST WARRANT`, `#770 INJUNCTION ORDER`, `#2776 SUSTAINED!`, `#2778 OVERRULED`), `supermarket` (`#1670 LOW-FAT`, `#1673 BUY ONE GET ONE FREE`, `#1675/#1677 VEGAN`, `#1679/#1683`), `telling-time` & `days-months` (`#2602, #2604, #2606, #2610, #2611, #2612, #2627`), `research-study/plagiarism` (#2811 `PLAGIARISM IS PROHIIITED`), plus **`first-aid-room`** (`#3683–3693`) and **`pharmacy`** (`#3704–3736`) flashcards displaying bold exact answer titles.
- **Replacements & Fixes Applied**:
  - Screened `295` candidate R2 alternates across `sheets-p2-alts/alt-00..07.png` (`188`) and `sheets-p2-alts2/alt2-00..04.png` (`107`).
  - Approved **`98`** clean R2 replacements (`pass2-approved-replacements.json`) — applied immediately to `Vocabulary` / `Sentence builder` / `Gap fill` slots via `apply-pass2-defects.mjs`, and held `Scene question` text-leaks/mismatches in `reviewedImageHolds.json` pending upstream `usage/*.usage.json` / `sceneMediaCorrections.json` promotion.
  - Cleared **`105`** stale `referencePath` entries in `reviewedQuestionVisuals.json` via `fix-stale-p2-refs.mjs` (`24` updated to clean R2 alternates, `81` cleared to `visual: null`), bringing stale Pass-2 refs to **`0`**.
  - **1 remaining item from Pass-2 to bind directly**: `#3659` (`dentist/excavator`, currently `inline:7b4988ed...`) was skipped by `apply-pass2-defects.mjs` (`inline:` guard) even though verified clean dental excavator photo `images/v1/word-images/dentist/excavator.avif` (`#A177`) is in R2 — promote this in `recordedReferenceExamples.json` / `reviewedExactSentenceMedia.json` or `reviewedQuestionVisuals.json` during Step A below.

---

## 4. Verification Status

Run **after the final Pass-2 edits** (`fix-stale-p2-refs.mjs`):

- `npx tsc --noEmit` — **Passed (exit code 0)**
- `npx vitest run src/app/__tests__/reviewed_question_visuals.test.tsx src/app/__tests__/reviewed_image_holds.test.ts src/app/__tests__/asset_url.test.ts src/app/__tests__/context_scene_media.test.ts src/app/__tests__/image_asset_integrity.test.ts` — **5 passed (5), 28 passed (28)**

> Earlier Specialist tests (`7 files / 43 tests`) passed prior to Core Pass-1/Pass-2 edits and were not re-run at pause time. Full suite (`npx vitest run`), `pnpm run lint`, and `pnpm run build` remain for final release verification.

---

## 5. Saved Working Files (`outputs/01a29aa1-2dbe-7eb0-9bfa-ed5d1599e9de/`)

Do **not** delete this folder until the remaining audit steps and upstream promotion finish:

- **Source Inventories**: `summary.json`, `images.json`, `translations.json`, `core-human-items.json`, `flagged-woman-candidates.json`, `core-pass2-items.json`.
- **Completed Contact Sheets**:
  - Specialist: `sheets-specialist/` (`spec-00..107.png`, `spec-borderline-zoom.png`)
  - Core Pass-1: `sheets-core-human/` (`ch-000..134.png`, `ch-borderline-0..3.png`), `sheets-defect-alts/` (`alt-00..07.png`)
  - **Core Pass-3 & Remaps**: `sheets-core-rest/` (`rest-000..308.png`), `sheets-core-rest-zoom/` (`err-00..06.jpg`, `border-00..15.jpg`, `text-00..07.jpg`), `sheets-p3-alts/` (`p3-alt-00..14.jpg`), `sheets-nvr/` (`nvr-00..06.jpg`), `sheets-remap/` (`remap-00..22.jpg`), `sheets-remap2/` (`remap2-00..23.jpg`).
- **Decision & Replacement Records**: `core-confirmed-defects.json`, `pass2-confirmed-defects.json`, `pass2-approved-replacements.json`, `pass3-confirmed-defects.json`, `pass3-approved-replacements.json`, `remap-candidates.json`, `deep-remap-candidates.json`, `output/media-catalog/descriptive-asset-catalog.json`.
- **Excel Review Workbook**: `WordPix Visual and Arabic Review.xlsx` (regenerated across all 7 worksheets with `Coverage`, `Visual Fixes & Holds`, `Vocabulary Holds`, `Image Rejections`, `Arabic Corrections`, `Arabic Optional Gaps`, and `R2 Checks`).

---

## 6. Completion Summary (2026-12-23)

1. **Step A — Pass-2 Scene Promotions & Inline `dentist/excavator` Fix**: Completed (`33` `Scene question` replacements in `sceneMediaCorrections.json`, `dentist-1/excavator` updated to `word-images/dentist/excavator.avif`).
2. **Step B — Screen All `11,089` Core Pass-3 `pureRest` Assets**: Completed (`rest-000..308.png` + zoom + R2 retries -> `388` confirmed defects fixed across `reviewedQuestionVisuals.json`, `reviewedImageHolds.json`, `reviewedVocabularyHolds.json`, `reviewedVocabularyImageSelections.json`).
3. **Step C — Descriptive R2 Catalog & Two-Pass Withheld Slot Remaps**:
   - Built `output/media-catalog/descriptive-asset-catalog.json` (`47,183` canonical entries, read-only on R2) and visually screened `233` NVR assets (`nvr-00..06`) + `821` narrow remap candidates (`remap-00..22`), recovering `142` withheld vocabularies and upgrading `266` sentence contexts in `reviewedQuestionVisuals.json` (plus `16` withheld mismatches).
   - Ran a deeper cross-folder R2 search across `44,438` non-rejected objects (`library-images`, `context-scenes`, `designed-visuals`, unscreened `word-images`, `scene-images`, `phrase-images`, `shared`) for the remaining `829` unillustrated rows (`499` distinct groups -> `829` candidates across `300` groups on `sheets-remap2/remap2-00..23.jpg` + `zoom-verify.jpg`), applying **`63` vocabulary remaps**, **`37` `reviewedQuestionVisuals.json` sentence upgrades**, **`6` `sceneMediaCorrections.json` replacements**, and **`9` scene-hold removals**.
   - Remaining unillustrated items (`297` withheld vocabulary slots, `364` undecided scenes/prompts, `32` held mismatches) are intentionally withheld because no clean, unveiled, non-leaking R2 match exists in the current inventory.
4. **Step D — Bilingual WordNet/Sense Sweep & Excel Refresh**: Fixed cross-domain WordNet definitions/glosses/examples across `police-station.json`, `dance-studio.json`, `dental-clinic.json`, `costume-shop.json`, `eye-doctor.json`, `space-station.json`, and `festival.json`; updated `decisions.json` (`Needs visual review: 0`, `Needs language review: 0`) and regenerated `WordPix Visual and Arabic Review.xlsx`.
5. **Step E — Release Notes & Verification**: Updated `src/app/data/releaseNotes.json` (`0.1.135`) and `public/release-notes.json`; local branch `codex/clear-screens-implementation` contains all remediations unpushed (`0` commits ahead of `origin`).
