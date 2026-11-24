# WordPix image audit continuation — 3 November 2026

The interrupted audit has been recovered. The most important new finding is a cluster of incorrect object associations in Pet Shop and incorrect or poorly isolated anatomical subjects in Internal Organs. A practical candidate pack is now available in [WHOLE_APP_IMAGE_BRIEFS_2026-11-03.md](WHOLE_APP_IMAGE_BRIEFS_2026-11-03.md), with exact locations, current terms, intended purpose, proposed visual examples, descriptions, return filenames and acceptance criteria. The JSON companion preserves the exact indexed content and URLs.

**Core contact-sheet screening is now complete: 217/217 indexed sheets, including one retired source sheet.** The earlier pack contains 58 candidate briefs, including nine optional curriculum thumbnails. The [original checks and supplemental briefs](IMAGE_AUDIT_FOLLOWUP_2026-11-03.md) add 26 treatment candidates. These 84 records are not a necessary-new-image count: several call for text-first teaching, precise authored diagrams, shared comparisons, or sense decisions. The complete semantic audit remains in progress. This continuation changed documentation and local audit artifacts only. No application media mapping, audio file or R2 object was changed.

## Coverage and what the counts mean

| Evidence | Current result | Limit |
| --- | ---: | --- |
| Indexed use records | 40,211 | Includes overlapping authored/active pronunciation records and story support; not 40,211 independent pictures or screens. |
| Distinct indexed asset references | 23,472 | Includes inline/source SVGs, local assets and remote keys. |
| Existing references with decoded pixels | 23,472 | 23,465 in recovered inventory, seven recovered from existing source/inline SVGs. Decode does not establish semantic quality or current remote-byte identity. |
| Core vocabulary contact sheets screened | 217/217 | 16 earlier plus 201 newly logged sheets. Includes one retired source sheet. Screening is complete; semantic approval and remaining original/context checks are pending. |
| Core thumbnails | 200 active + one retired source | Earlier saved screening covered 200 active thumbnails; nine optional improvements carried forward. The retired Niyyah source is excluded from the active path. |
| Specialist contact sheets screened | 48/48 | Business 17, Conversation 11, Hadith 5, Pronunciation 15. Screening nominates issues; it is not full semantic, crop or assessment approval. |
| Held content/image pairings | 142 | All preserved in a separate triage ledger. |
| Held pairings with vocabulary candidates | 132 | Candidate exists; it may be wrong, labelled, too broad, or suitable only as an object reference. |
| Business/Conversation unassigned quiz prompts | 800 | Existing purpose decisions favour text-first. Not 800 missing pictures. |

The remaining seven apparent technical gaps were six inline SVGs and the existing `src/app/content/visuals/retail-workflow.svg`. All decode successfully; no replacement needs to be generated for those inventory omissions. The one missing vocabulary sheet tile for supermarket/jalapeño is an encoded-key lookup issue in the contact-sheet builder, not demonstrated missing artwork.

The recovered download evidence contains 1,933 fetched specialist objects and 2,079 further successful public GETs. These are bounded receipts from the interrupted run, not a new live check of every CDN object. Local originals, current resolver references and public-byte receipts are identified separately.

The latest continuation inspected 33 priority originals and verified public GETs for all 33: every response returned HTTP 200 and matched the inspected local SHA-256. It also checked 13 reuse candidates: all returned 200, but the classroom marker differed from its local file. Its public pixels were inspected separately. These checks do not establish current-byte identity for the entire inventory.

The [core screening ledger](CORE_IMAGE_SCREENING_2026-11-03.md) records 190 observations across the 201 newly screened sheets, with exact vocabulary locations in its JSON companion. These are observation counts, not defect or generation counts.

## Priority findings

### 1. Pet Shop has a cluster of wrong objects

The original-source montages confirm examples including:

| Target | Actual picture |
| --- | --- |
| nesting box | Pet first-aid kit |
| shampoo | Dog in a field |
| sweater | Retractable leash and dog |
| bandana | Pet bed |
| bell | Cage |
| bow | Aquarium |
| raincoat | Pet carrier |
| booties | Name tag |
| hamster cage | Vet examining a white dog |
| dog bed | Grooming bottles |
| terrarium | Nail clippers |
| fish bowl | Flea-treatment packaging |
| kennel | Syringe and vial |
| rabbit hutch | Electronic identification scanner |
| litter | Dog grooming |
| poop bag | Dog bathing |
| adoption board | Honey jars and retail price label |
| cash register | Shop employee without a clear register |
| tank | Receipt printer |
| price tag | Loyalty card |
| shopping basket | Shop window |
| poster | Shop doorway |
| toy rack | Shopping bag |

The pack also records the bone-shaped chew toy as a **sense clarification**, not an unequivocally wrong picture. Do not regenerate it merely because it is not a real bone.

These findings require per-item repairs, not a guessed bulk array shift. Correct objects already occur elsewhere: for example, pet-bed, aquarium, name-tag and pet-carrier artwork could supply reference candidates for some entries. A separate review must verify each proposed reuse against its intended sense and current public bytes. No mapping is changed by this report.

Evidence: `output/whole-app-image-audit-2026-11-02/pet-originals-1.png` through `pet-originals-3.png`, `pet-original-evidence-2026-11-03.json`, and the earlier public GET evidence for nesting box and shampoo. These local original-source findings do not assert that every CDN encoding has identical bytes.

### 2. Anatomical artwork needs priority repair

Original images show a colon model for **duodenum**, a stomach model for **pituitary gland**, and lungs dominating **larynx**. Other references poorly isolate the intended part or contain confusing anatomy: ileum, trachea, diaphragm, cerebellum and macula. Cerebellum is present in its original; its issue is emphasis rather than absence. Hormones such as testosterone and cortisol cannot be recognised from a generic organ-shaped model.

The anatomy briefs are drafts for qualified review. For reference, the [NIH description of the respiratory system](https://www.nhlbi.nih.gov/health/lungs) distinguishes lungs and trachea, while its [breathing explanation](https://www.nhlbi.nih.gov/health/lungs/body-controls-breathing) places the diaphragm below the lungs. The [NIDDK reference](https://www.niddk.nih.gov/health-information/endocrine-diseases/cushings-syndrome) places the pituitary at the base of the brain. Those sources support triage; they do not certify every detail of a future drawing.

Anatomy illustrations should have accurate structures and separately authored accessible labels. Simply removing printed names does not repair anatomical errors. Do not commission approximate molecular structures for hormones.

Evidence: `anatomy-followup-2026-11-03.json` and `confirmed-evidence/internal-organs-*.png` in the audit folder. Anatomical content beyond these originals remains pending review.

### 3. Pronunciation needs selective object/sense repairs

The pack records feet, bit, eyes, phase, pin, disk, bed, ten and nose, with repeated lesson occurrences grouped under one brief per target artwork. Examples: feet shows shoes and prints FEET; bit uses a bitten apple with BIT printed on it; disk shows a laptop with a DISK label; the counting picture relies on a TEN sign rather than ten clearly countable objects. The Moon phase image presents a crescent and full Moon together in one sky.

Some findings are conditional: a safety pin can be a valid pin, a whole face can contain eyes, and a printed target is not inherently a defect in guided reading. Confirm the intended word sense and stage. Later grammar, stress and connected-speech targets often work better with audio and text; a photograph cannot independently establish tense, stress or sound duration.

### 4. Business and Conversation need meaning and purpose decisions

All specialist sheets have now been screened. Business vocabulary often repeats similar meeting scenes, while idioms use literal props: balls for getting the ball rolling, chains for agreement and a brush for brush aside. Conversation also uses visual wordplay for technical abstractions, such as grapes for precarity. Such pictures may prompt the wrong sense and should be reviewed against the actual definition.

Prefer useful examples or text-first teaching for meanings a single picture cannot establish. Do not commission hundreds of replacement metaphors. Retain the 800 quiz-prompt text-first decisions unless an individual assessment is redesigned around a visual task.

### 5. Hadith needs context-sensitive visual choices

The two overlapping earlier Hadith briefs are revised in this pack: an adult office accident for made a mistake, and interpersonal reconciliation without a FORGIVE sign. Other printed-target pictures include seek knowledge and safer option. Some images are symbolic still lifes or scenes with children; those need a teaching-purpose review before generation. Adult focus does not make every incidental child in a family-related concept automatically unsuitable.

Religious meanings, intentions, source authority and divine forgiveness cannot be certified by a picture. No image is approved here as representing a complete Hadith or its unseen meaning.

### 6. Optional thumbnails and authored diagrams

Nine earlier thumbnail candidates remain optional: basic emotions, complex feelings, facial expressions, family, extended family, relationships and roles, ages and life stages, physical appearance, and lower-body anatomy. Current images are present; these are relevance improvements, not missing-file repairs.

Directions currently relies heavily on compass-and-pebble metaphors, which poorly distinguish left/right or specific cardinal relationships. Use precise authored maps or diagrams with accessible labels and a verified question. Resolve the held scene's intended directional contrast before generating artwork. The same principle applies to network bandwidth, technical abstract concepts and scientific models. AI photography is not a universal replacement format.

## Generation order

1. Use the recorded reuse review for the Pet Shop cluster, pronunciation bed and lion-mane costume. Candidates remain subject to sense and final-display checks; the filled aquariums fail the current empty-tank sentence.
2. Select remaining concrete-object briefs. Preserve all current IDs and media mappings while the user generates candidates.
3. Resolve the intended senses for bit, disk, pin and bone-shaped chew toy before commissioning them.
4. Obtain anatomical/scientific review of the diagram briefs; prefer accurate authored diagrams or suitable reviewed existing art.
5. Consider optional thumbnails only after instructional repairs.

## Further original checks

The supplemental evidence confirms wrong objects or senses in Dental Clinic (seven targets), Graduation (five), Drone Workshop (four), Smart Home (three), Skeleton (two), Telling Time (four), and Art Studio (one). Examples include a power polisher for a dental polisher, a child for an academic minor, bread for aircraft roll, blueberries for a daylight lamp setting, and a mountain landscape for a sculpture mold. Clock hands contradict their baked-in captions and the indexed lesson times. Precise authored clock instances are the appropriate treatment.

Five suspected object-absence concerns cleared after enlargement: the graduated cylinder, thermometer, appliqué, corking machine and wine thermometer are visible. Their technical correctness or exact sentence-scene fit is still unverified. Maxilla needs target emphasis rather than an absence claim; the swim-cap picture remains ambiguous. The earlier cabinet, speaker, blueberry, pitchfork and librarian concerns also cleared. Exact findings, public hashes, sentence text and 26 treatment briefs are in [IMAGE_AUDIT_FOLLOWUP_2026-11-03.md](IMAGE_AUDIT_FOLLOWUP_2026-11-03.md) and its JSON companion.

## Saved artifacts and outstanding scope

- `docs/WHOLE_APP_IMAGE_BRIEFS_2026-11-03.md` — copy-ready candidate pack.
- `docs/WHOLE_APP_IMAGE_BRIEFS_2026-11-03.json` — exact locations and source identities.
- `docs/CORE_IMAGE_SCREENING_2026-11-03.md` and `.json` — complete core contact-sheet coverage and observation states.
- `docs/IMAGE_AUDIT_FOLLOWUP_2026-11-03.md` and `.json` — 33 original/public-byte checks, 13 reuse candidates and 26 supplemental treatment briefs.
- `output/whole-app-image-audit-2026-11-02/use-review-ledger-2026-11-03.csv` — all 40,211 records with explicit pending/candidate/text-first states.
- `held-pairing-triage-2026-11-03.json` — all 142 holds, no invented reuse approval.
- `review-2026-11-03.json` — earlier checkpoint; the core screening and followup documents supersede its core coverage count.
- `source-asset-recovery-2026-11-03.json` — seven existing source/inline assets decoded.
- `summary-2026-11-03.json` and `audit-state.json` — counts and resumable scope.

Core contact-sheet screening is complete. Remaining flagged originals, exact sentence/story contexts, all final phone crops and alternative-text assessment equivalence still require review. The total number of necessary new images remains unknown. Unreviewed entries are retained as pending; they are not silently accepted or converted into generation requests.

## Verification

In the required order:

1. `npx tsc --noEmit`: passed, zero errors.
2. `npx vitest run --maxWorkers=2`: passed, **213 files / 3,325 tests**, 192.54 seconds in the latest continuation.
3. `pnpm run lint`: passed, zero findings.

Latest logs are `typecheck-continuation.log`, `vitest-continuation.log` and `lint-continuation.log` in the audit folder; earlier dated logs are retained. These tests verify the checkout; they do not establish semantic image correctness. No application update was made, so no software release entry or deployment was created. No paid image generation occurred.
