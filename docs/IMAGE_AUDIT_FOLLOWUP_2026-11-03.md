# Image audit original checks and supplemental briefs — 3 November 2026

All 217 indexed core vocabulary sheets are now screened, including one retired source sheet; all 48 specialist sheets were screened earlier. This completes contact-sheet screening, not a complete semantic, accessibility or final-layout audit. See [the screening ledger](CORE_IMAGE_SCREENING_2026-11-03.md).

**33 priority originals were inspected; all 33 public GETs returned HTTP 200 and matched the inspected local SHA-256. This supplement contains 26 mismatch briefs, five resolved object-absence concerns and two remaining emphasis/identity checks.** These are treatment candidates, not 26 necessary new images or an instruction to generate media.

The earlier 58-brief pack remains separate. There are 84 candidate records across both packs, including nine optional thumbnails and multiple text-first/diagram decisions; that total must not be used as a generation count. No media, mappings or R2 objects were modified.

## Corrections after inspecting originals

- **science-lab/graduated-cylinder** — Graduation marks and a cylindrical vessel are visible in the original. Object-absence concern resolved; horizontal presentation and calibration remain technical review pending.
- **science-lab/thermometer** — A glass thermometer is visible above the dish. Object-absence concern resolved; scale and scientific accuracy remain unverified.
- **fashion-design/appliqu-** — Original shows fabric shapes and stitching in a framed textile artwork. Vocabulary-subject concern resolved; sentence describes floral applique, so scene-level sentence fit still needs separate review.
- **winemaking/corking-machine** — Original shows a bottle beneath a press-like corking apparatus. The initial suspected absence is resolved; mechanical details remain unverified.
- **wine-cellar/wine-thermometer** — A temperature-display band around a bottle is clear in the original. Initial device-identity concern resolved; measurement accuracy unverified.
- **skeleton/maxilla** — Both upper and lower jaw structures are present; the upper jaw is not isolated. Treat as an emphasis/identification candidate, not a confirmed absence. Anatomical review pending.
- **sports-center/swim-cap** — Rainbow elastic sheet-like form remains ambiguous; no clear cap opening or head context. Review a practical cap reference before deciding.

Earlier original checks also resolved the suspected absence of bathroom/cabinet, living-room/speaker, farm/blueberry, garden/pitchfork and classroom/librarian. The librarian is present reaching toward books. Camping-site/pillow remains an ambiguous cylindrical sack-like object; art-studio/marker and tv-studio/backdrop remain context/clarity candidates.

## Reuse review

All 13 recorded public candidates returned HTTP 200; 12 matched local bytes. The classroom marker differed, and its downloaded public pixels were inspected separately. These receipts verify only the named objects at retrieval time. No candidate is an approved mapping change.

| Target | Candidate source | Disposition | Reason |
| --- | --- | --- | --- |
| pronunciation/bed | `public/word-images/bedroom/bed.avif` | object-reference-candidate | Clear bed; candidate for pronunciation vocabulary, pending exact lesson/presentation check. |
| art-studio/marker | `public/word-images/classroom/marker.avif` | object-reference-candidate; public-local-bytes-differ | Public image shows markers; use the recorded public hash. Local file has different bytes. Art-studio marker sense and final crop still need approval. |
| pet-shop/cash-register | `public/word-images/market/cash-register.avif` | object-reference-candidate | Register visible, but retail context is busy. Does not reproduce the Pet Shop sentence scene. |
| pet-shop/price-tag | `public/word-images/market/price-tag.avif` | object-reference-candidate | Price tag clearly shows a price. Printed price is relevant to the object; do not treat all text as an automatic defect. |
| pet-shop/shopping-basket | `public/word-images/pharmacy/shopping-basket.avif` | object-reference-candidate | Basket visible but contains pharmacy goods. Suitable only as a possible object reference, not the exact pet-supplies scene. |
| pet-shop/kennel | `public/word-images/vet-clinic/kennel.avif` | hold-sense-review | Enclosed wooden mesh crate-like housing; intended kennel sense must be established. |
| pet-shop/terrarium | `public/word-images/reptile-house/terrarium.avif` | hold-subject-review | Planted glass container with animal; suitability and intended plant/animal housing need subject review. |
| pet-shop/tank | `public/word-images/aquarium/tank.avif` | reject-for-current-sentence | Large occupied public aquarium does not match the specified empty retail tank. |
| pet-shop/dog-bed | `public/word-images/pet-shop/bandana.avif` | object-reference-candidate | Clear pet bed currently stored under bandana. Candidate for dog-bed vocabulary only; do not infer a bulk mapping shift. |
| pet-shop/tank | `public/word-images/pet-shop/bow.avif` | reject-for-current-sentence | Filled aquarium conflicts with the empty-tank sentence, despite depicting a tank. |
| costume-shop/lion-mane | `public/question-images/v2/sentence-costume-shop-1-lion-mane-cf0c366e3b/942262066c00af29327c1149bc186d01e458d4f1dd7e07c348887bf5f5b7b11b.webp` | object-reference-candidate | Lion-mane costume on a stand. The full sentence involves a child trying a hood; this is an object candidate only. |
| pet-shop/nesting-box | `public/question-images/v2/sentence-pet-shop-6-nesting-box-26b3d01d34/0ebd0a29b1f3a6ec58fceefa1d4a2505647a204abe661b095b2db8c7ae1b37fd.webp` | hold-small-subject | Nesting box appears within a wide aviary installation scene; inspect a contained mobile display before selection. |
| pet-shop/nesting-box | `public/question-images/v2/sentence-pet-shop-6-nesting-box-26b3d01d34/52fd7501ceb45b605137a1c45830f9799f58a11e4f406ece594fc69c1f699bb1.webp` | hold-small-subject | Alternative wide nesting-box scene, with similar small-subject concern; do not count it as an independent approved repair. |

The JSON companion preserves exact URLs, public/local hashes, inventory IDs and statuses. Initial reuse fetches have a date but no exact timestamp. Priority-original receipts include timestamps. Python initially received 403 for the priority batch; a subsequent Node fetch succeeded, and both attempts are preserved.

## Supplemental treatment briefs

Descriptions below are reviewable proposals. Text-first targets should not be sent to an image generator. Clocks, movement axes, lighting comparisons and anatomical diagrams need authored geometry or subject-reviewed source art. Dental subtype decisions come before procurement. The filename is only a proposed return name if a raster is ultimately selected.

### WP-CORE-01 — dental-clinic/bonding

**Treatment:** reviewed-dental-illustration. **Proposed return name:** `wp-core-01-bonding.png`.

**Issue:** Hands holding each other; sentence says bonding repairs chipped teeth.

**Proposed example:** Dental bonding repairs chips.

A close view of a dental teaching model showing a chipped tooth beside its restored contour. Keep all tissue non-graphic. A dental reviewer must confirm the restoration depiction.

**Current locations and exact indexed text:**

- `use-13753` · `dental-clinic/dental-clinic-1/bonding` · vocabulary: Bonding
- `use-13754` · `dental-clinic/dental-clinic-1/bonding` · sentence: An extraction removes teeth, and bonding repairs chips.

**Current image:** https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/word-images/dental-clinic/bonding.avif

**SHA-256:** `a031faaa5c6849782e601b7be62122a7b2671b88dda0b034b9be1374ac6ea6ec`.

### WP-CORE-02 — dental-clinic/polisher

**Treatment:** reviewed-dental-illustration. **Proposed return name:** `wp-core-02-polisher.png`.

**Issue:** Full-size handheld orbital power polisher, rather than the lesson’s dental rubber-cup tool.

**Proposed example:** The dental polisher has a small rubber cup.

A clearly isolated dental polishing handpiece with a small rubber cup, beside a tooth teaching model. Show no use instructions; obtain dental review of the tool.

**Current locations and exact indexed text:**

- `use-13805` · `dental-clinic/dental-clinic-2/polisher` · vocabulary: Polisher
- `use-13806` · `dental-clinic/dental-clinic-2/polisher` · sentence: A rotary dental polisher uses a flexible rubber cup with fine prophylaxis paste to buff enamel surfaces smooth and glossy.
- `use-13807` · `dental-clinic/dental-clinic-2/polisher` · sentence: The hygienist finishes the cleaning appointment using the rubber-cup polisher.

**Current image:** https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/word-images/dental-clinic/polisher.avif

**SHA-256:** `a4d05970a7a8ac37f8979e48ab646bf424d72f01a6be0453439398b45ae258df`.

### WP-CORE-03 — dental-clinic/headgear

**Treatment:** reviewed-dental-illustration. **Proposed return name:** `wp-core-03-headgear.png`.

**Issue:** Decorative branching head ornament; intended context is orthodontics.

**Proposed example:** The lesson names orthodontic headgear.

A reviewed orthodontic headgear reference on a neutral teaching model, with the attachment system accurately drawn. Avoid a decorative costume or treatment instructions.

**Current locations and exact indexed text:**

- `use-13903` · `dental-clinic/dental-clinic-5/headgear` · vocabulary: Headgear
- `use-13904` · `dental-clinic/dental-clinic-5/headgear` · sentence: An expander widens palates, and headgear anchors arches.

**Current image:** https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/word-images/dental-clinic/headgear.avif

**SHA-256:** `9ca6d81c62f74144c48d64a99533e6223a3763ab0224313fa27b3805f9ffb75a`.

### WP-CORE-04 — dental-clinic/mold

**Treatment:** concrete-object. **Proposed return name:** `wp-core-04-mold.png`.

**Issue:** Fungal growth on a round dish; sentence specifies a plaster replica of teeth.

**Proposed example:** The dental mold is on the laboratory bench.

A pair of white plaster dental casts on a plain laboratory bench, tooth surfaces large and legible. Obtain a dental review of the cast geometry.

**Current locations and exact indexed text:**

- `use-13905` · `dental-clinic/dental-clinic-5/mold` · vocabulary: Mold
- `use-13906` · `dental-clinic/dental-clinic-5/mold` · sentence: A dental mold or plaster cast is a three-dimensional stone replica of a patient’s teeth poured from an impression.
- `use-13907` · `dental-clinic/dental-clinic-5/mold` · sentence: The lab technician studies the dental mold on the bench.

**Current image:** https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/word-images/dental-clinic/mold.avif

**SHA-256:** `e7b4645f27f155a721536c7c13a29fe1dd77be0df92e57acb1ce28451ac2a6c7`.

### WP-CORE-05 — dental-clinic/bracket

**Treatment:** reviewed-dental-illustration. **Proposed return name:** `wp-core-05-bracket.png`.

**Issue:** Large structural metal support bracket; sentence specifies a small orthodontic attachment.

**Proposed example:** The orthodontic bracket holds the archwire.

A reviewed close view of one orthodontic bracket on a tooth model, with the slot and archwire legible. Avoid construction hardware.

**Current locations and exact indexed text:**

- `use-13886` · `dental-clinic/dental-clinic-4/bracket` · vocabulary: Bracket
- `use-13887` · `dental-clinic/dental-clinic-4/bracket` · sentence: An orthodontic bracket is a small slotted metal or ceramic attachment bonded directly to each tooth surface to hold the archwire.
- `use-13888` · `dental-clinic/dental-clinic-4/bracket` · sentence: The orthodontist bonds a tiny bracket to the central incisor.

**Current image:** https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/word-images/dental-clinic/bracket.avif

**SHA-256:** `980455324ace339bf81bb3ede5af3283465e488a1337b8b9604c9937e4a8920a`.

### WP-CORE-06 — dental-clinic/gloves

**Treatment:** concrete-object. **Proposed return name:** `wp-core-06-gloves.png`.

**Issue:** Brown leather fashion gloves; lesson specifies clinical examination gloves.

**Proposed example:** These examination gloves are for the clinic.

Two unbranded disposable examination gloves on a clean neutral surface, with one cuff open and finger shape clear. The caption supplies material and intended clinical use.

**Current locations and exact indexed text:**

- `use-13987` · `dental-clinic/dental-clinic-7/gloves` · vocabulary: Gloves
- `use-13988` · `dental-clinic/dental-clinic-7/gloves` · sentence: Nitrile examination gloves protect dental personnel and patients against cross-contamination during clinical treatments.
- `use-13989` · `dental-clinic/dental-clinic-7/gloves` · sentence: The clinician pulls on a sterile pair of gloves before touching instruments.

**Current image:** https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/word-images/dental-clinic/gloves.avif

**SHA-256:** `6160ae72f11629535a673c861772432c42d821b520c3f6fc5e29dddd4e5942e0`.

### WP-CORE-07 — dental-clinic/mask

**Treatment:** sense-decision. **Proposed return name:** `wp-core-07-mask.png`.

**Issue:** Decorative rigid face mask. Current sentences mention both clinician face covering and a nasal mask, so subtype needs editorial selection.

**Proposed example:** Choose the mask subtype to match each sentence.

Select the intended mask subtype first. For a clinician face covering, show one plain medical mask with ear loops and separate accessible caption; for a nasal mask, use a distinct reviewed clinical reference. Do not combine them in one ambiguous asset.

**Current locations and exact indexed text:**

- `use-13990` · `dental-clinic/dental-clinic-7/mask` · vocabulary: Mask
- `use-13991` · `dental-clinic/dental-clinic-7/mask` · sentence: A mask covers the nose, and goggles shield eyes.
- `use-13992` · `dental-clinic/dental-clinic-7/mask` · sentence: A nitrous oxide system dispenses a controlled blend of nitrous oxide and oxygen gas through a nasal mask to provide conscious sedation.

**Current image:** https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/word-images/dental-clinic/mask.avif

**SHA-256:** `535bc41587807e90ca8e141fcfd8e1515c4fd7379a12942fbf8ddc3ce670e828`.

### WP-CORE-08 — graduation/major

**Treatment:** text-first. **Proposed return name:** `wp-core-08-major.png`.

**Issue:** Uniformed officer; lesson explicitly means a main university field of study.

**Proposed example:** His major was biology, his main field of study.

Use the existing biology-major example in an accessible text card. If a visual adds value, use an authored study-plan diagram identifying the primary field separately from a secondary field; author labels in the UI.

**Current locations and exact indexed text:**

- `use-15318` · `graduation/graduation-3/major` · vocabulary: Major
- `use-15319` · `graduation/graduation-3/major` · sentence: His major was biology, his main field of study.
- `use-15320` · `graduation/graduation-3/major` · sentence: Adam’s minor was history, a secondary field alongside his major.

**Current image:** https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/word-images/graduation/major.avif

**SHA-256:** `fb3d990b634211e0ebd1d22f0def72ff33b5ad0e474fe6f52471b4d6a296fdae`.

### WP-CORE-09 — graduation/minor

**Treatment:** text-first. **Proposed return name:** `wp-core-09-minor.png`.

**Issue:** Young child; lesson means a secondary academic field.

**Proposed example:** His minor was history, a secondary field alongside his major.

Use a study-plan example pairing a biology major with a history minor. Keep the hierarchy explicit in accessible text; do not attempt to infer study status from a portrait.

**Current locations and exact indexed text:**

- `use-15321` · `graduation/graduation-3/minor` · vocabulary: Minor
- `use-15322` · `graduation/graduation-3/minor` · sentence: Adam’s minor was history, a secondary field alongside his major.

**Current image:** https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/word-images/graduation/minor.avif

**SHA-256:** `31c070e28be291b92328d547a00985cdc959c631047336c3baf0ec7cb492c1c9`.

### WP-CORE-10 — graduation/gpa

**Treatment:** text-first. **Proposed return name:** `wp-core-10-gpa.png`.

**Issue:** Older man portrait; intended meaning is grade point average.

**Proposed example:** A GPA is a grade point average under an institution’s rules.

Use a clearly fictional accessible academic-record example with a labelled GPA and the institution-specific explanation. Do not imply a universal grading scale or certify an actual learner record.

**Current locations and exact indexed text:**

- `use-15323` · `graduation/graduation-3/gpa` · vocabulary: Gpa
- `use-15324` · `graduation/graduation-3/gpa` · sentence: His GPA is a grade point average, calculated under his institution’s rules.
- `use-15325` · `graduation/graduation-3/gpa` · sentence: His transcript is the official record listing courses and grades; a photograph cannot prove a GPA.

**Current image:** https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/word-images/graduation/gpa.avif

**SHA-256:** `fd61044b4c911a641b1b62217cf05d9408b2506ab1fa1ae1c114c2b2f6bd1d6e`.

### WP-CORE-11 — graduation/credit

**Treatment:** text-first. **Proposed return name:** `wp-core-11-credit.png`.

**Issue:** Payment card; intended meaning is credit for completed study.

**Proposed example:** The student receives credit for completed study.

Use an authored fictional course-record row showing course completion and earned academic credit, with text explaining that institutional rules determine credit. Avoid financial-card imagery.

**Current locations and exact indexed text:**

- `use-15339` · `graduation/graduation-4/credit` · vocabulary: Credit
- `use-15340` · `graduation/graduation-4/credit` · sentence: A graduate receives credit for completed study under the institution’s course rules.

**Current image:** https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/word-images/graduation/credit.avif

**SHA-256:** `1dfc095e94bf397d5acd41a072c87d9acc09e1f7ef936d5412edee6116ba69cc`.

### WP-CORE-12 — graduation/grateful

**Treatment:** captioned-scene. **Proposed return name:** `wp-core-12-grateful.png`.

**Issue:** Halved fig; text describes gratitude for a tutor’s support.

**Proposed example:** Omar feels grateful for his tutor’s support.

An adult learner thanking a tutor after receiving help, with an optional simple thank-you note. The caption states gratitude; expression alone must not be scored as proof of an internal feeling.

**Current locations and exact indexed text:**

- `use-15351` · `graduation/graduation-4/grateful` · vocabulary: Grateful
- `use-15352` · `graduation/graduation-4/grateful` · sentence: Omar feels grateful for his tutor’s support.

**Current image:** https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/word-images/graduation/grateful.avif

**SHA-256:** `6e55d9eeff91cdc66a1e0b1cd8945c292a7f7d717fa7db1ff3d99d3ef1b47a12`.

### WP-CORE-13 — drone-workshop/yaw

**Treatment:** authored-diagram. **Proposed return name:** `wp-core-13-yaw.png`.

**Issue:** Wooden boat; intended teaching group is aircraft movement in a simulator.

**Proposed example:** The simulator demonstrates yaw.

An accurately authored top view of a stationary drone with before/after heading outlines and a rotation arrow around its vertical axis. Add accessible labels separately; have an aviation educator review the axes.

**Current locations and exact indexed text:**

- `use-15727` · `drone-workshop/drone-workshop-2/yaw` · vocabulary: Yaw
- `use-15728` · `drone-workshop/drone-workshop-2/yaw` · sentence: A simulator demonstrates Throttle, Yaw, Pitch, and Roll.

**Current image:** https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/word-images/drone-workshop/yaw.avif

**SHA-256:** `ffecee9d3a493dd60887c5d7fd55613ca797ab9044f378da023139684272f8fa`.

### WP-CORE-14 — drone-workshop/pitch

**Treatment:** authored-diagram. **Proposed return name:** `wp-core-14-pitch.png`.

**Issue:** Baseball on a pitching mound; sentence describes aircraft nose movement.

**Proposed example:** Pitch tilts the aircraft’s nose up or down.

A side view of a drone or aircraft with two outlined nose attitudes and a rotation arrow around the side-to-side axis. Keep the axis distinct from the roll diagram; review geometry.

**Current locations and exact indexed text:**

- `use-15729` · `drone-workshop/drone-workshop-2/pitch` · vocabulary: Pitch
- `use-15730` · `drone-workshop/drone-workshop-2/pitch` · sentence: Pitch tilts the aircraft’s nose up or down around its side-to-side axis; Roll is rotation around its lengthwise axis.

**Current image:** https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/word-images/drone-workshop/pitch.avif

**SHA-256:** `a12ce49608aa5b4fb0b532fce166f3f833686e0cc9982910a4b3268f4fd918ee`.

### WP-CORE-15 — drone-workshop/roll

**Treatment:** authored-diagram. **Proposed return name:** `wp-core-15-roll.png`.

**Issue:** Bread roll; lesson describes aircraft rotation.

**Proposed example:** Roll is rotation around the aircraft’s lengthwise axis.

A front view of an aircraft or drone with level and banked outlines and a rotation arrow around the lengthwise axis. Review axis and direction; use accessible text.

**Current locations and exact indexed text:**

- `use-15731` · `drone-workshop/drone-workshop-2/roll` · vocabulary: Roll
- `use-15732` · `drone-workshop/drone-workshop-2/roll` · sentence: A simulator demonstrates Throttle, Yaw, Pitch, and Roll.
- `use-15733` · `drone-workshop/drone-workshop-2/roll` · sentence: Pitch tilts the aircraft’s nose up or down around its side-to-side axis; Roll is rotation around its lengthwise axis.

**Current image:** https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/word-images/drone-workshop/roll.avif

**SHA-256:** `66fb6b4049862ee7432a1ab2a5e38f0636871fd3812a3273c1e7725e54057f18`.

### WP-CORE-16 — drone-workshop/faa

**Treatment:** text-first. **Proposed return name:** `wp-core-16-faa.png`.

**Issue:** Rolled gold-colored ornament; source text names the US aviation authority.

**Proposed example:** In this US example, FAA names the civil aviation authority.

Keep the existing text naming the authority and its US scope. A neutral document/link card can accompany verified official information if needed. Do not invent a badge, seal, legal approval or flight permission.

**Current locations and exact indexed text:**

- `use-15808` · `drone-workshop/drone-workshop-4/faa` · vocabulary: Faa
- `use-15809` · `drone-workshop/drone-workshop-4/faa` · sentence: In a US example, the Faa is the civil aviation authority.

**Current image:** https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/word-images/drone-workshop/faa.avif

**SHA-256:** `fa035405de9757d4fab833f08be0d437a3d6e6bec6416dfff109bbef5f6dfc63`.

### WP-CORE-17 — smart-home/daylight

**Treatment:** authored-comparison. **Proposed return name:** `wp-core-17-daylight.png`.

**Issue:** Bowl of blueberries; source explicitly means a cooler white lamp setting.

**Proposed example:** Daylight is a cooler white light setting here.

Show the same neutral room and lamp under two white-light settings with exposure held consistent. Author Daylight and Warm white labels outside the artwork and provide text equivalents. Do not communicate the distinction by color alone.

**Current locations and exact indexed text:**

- `use-16004` · `smart-home/smart-home-2/daylight` · vocabulary: Daylight
- `use-16005` · `smart-home/smart-home-2/daylight` · sentence: The lamp offers Daylight as a cooler white color setting.
- `use-16006` · `smart-home/smart-home-2/daylight` · sentence: Daylight here names a light color, rather than the hours between sunrise and sunset.

**Current image:** https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/word-images/smart-home/daylight.avif

**SHA-256:** `89faf2e4c8401e29b5c1adb25bdae2118702818e7d2af3087bcbc9eff041bd1e`.

### WP-CORE-18 — smart-home/warm-white

**Treatment:** authored-comparison. **Proposed return name:** `wp-core-18-warm-white.png`.

**Issue:** Cream sculptural object; sentence describes a lamp’s warm white setting.

**Proposed example:** The lamp was set to warm white in the evening.

Use the paired same-room lighting comparison proposed for Daylight, so one coordinated asset may cover both targets. Avoid implying a fixed temperature specification unsupported by the lesson.

**Current locations and exact indexed text:**

- `use-16002` · `smart-home/smart-home-2/warm-white` · vocabulary: Warm White
- `use-16003` · `smart-home/smart-home-2/warm-white` · sentence: The lamp was set to warm white in the evening.

**Current image:** https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/word-images/smart-home/warm-white.avif

**SHA-256:** `06aca6c1a84d90d11f13b544e60b0321cc68a5398cd0ada2566002a924f5e0d1`.

### WP-CORE-19 — smart-home/casting

**Treatment:** authored-diagram. **Proposed return name:** `wp-core-19-casting.png`.

**Issue:** Abstract cast sculpture; source explicitly means sending or controlling media playback.

**Proposed example:** Casting sends or controls playback on a compatible receiving device.

Show a phone and compatible receiving screen displaying the same simple media thumbnail, linked by a clear directional connection. Accessible text explains playback; avoid invented platform logos.

**Current locations and exact indexed text:**

- `use-16081` · `smart-home/smart-home-4/casting` · vocabulary: Casting
- `use-16082` · `smart-home/smart-home-4/casting` · sentence: Casting sends or controls media playback on a compatible receiving device; it does not mean molding an object here.

**Current image:** https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/word-images/smart-home/casting.avif

**SHA-256:** `317e0301cbab126a4caf9f71a0056a4a7ef34ceab796431c8f7f6e4e4b4bf44b`.

### WP-CORE-20 — skeleton/scapula

**Treatment:** reviewed-anatomy-diagram. **Proposed return name:** `wp-core-20-scapula.png`.

**Issue:** Pelvis-shaped model labelled HUMAN SCAPULA. Structure and labels conflict with target.

**Proposed example:** The scapula is the shoulder blade.

Use an anatomically reviewed shoulder-blade reference with a small torso locator and clearly isolated target. Author labels outside artwork; do not repair this by relabelling the current pelvis-shaped drawing.

**Current locations and exact indexed text:**

- `use-16462` · `skeleton/skeleton-2/scapula` · vocabulary: Scapula
- `use-16463` · `skeleton/skeleton-2/scapula` · sentence: The clavicle is the collarbone, the scapula is the shoulder blade, and the humerus is the upper-arm bone.

**Current image:** https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/word-images/skeleton/scapula.avif

**SHA-256:** `269742380bc7e93f3ff353907609b08b2c2ab09e707fa0a7a59834bd7ac65613`.

### WP-CORE-21 — skeleton/rib

**Treatment:** reviewed-anatomy-diagram. **Proposed return name:** `wp-core-21-rib.png`.

**Issue:** Generic long-bone-shaped object; source asks the tutor to count curved ribs around the chest.

**Proposed example:** The tutor identifies one rib among the curved ribs.

Use a reviewed chest/ribcage diagram highlighting one rib with a non-color cue plus accessible identification. Preserve accurate shape and attachment context.

**Current locations and exact indexed text:**

- `use-16453` · `skeleton/skeleton-2/rib` · vocabulary: Rib
- `use-16454` · `skeleton/skeleton-2/rib` · sentence: The tutor counts one rib and then the curved ribs on both sides of the chest.

**Current image:** https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/word-images/skeleton/rib.avif

**SHA-256:** `e0ca617e60d2183d319702cbf1b08ed05b8adceae72d8692d8e596e4171fef1f`.

### WP-CORE-22 — telling-time/half-past

**Treatment:** authored-clock. **Proposed return name:** `wp-core-22-half-past.png`.

**Issue:** Caption HALF PAST 3 contradicts hands around 10:10; indexed sentence says half past nine.

**Proposed example:** The clock shows nine thirty, or half past nine.

Author a precise clock at 09:30: minute hand at 6, hour hand halfway between 9 and 10. Provide accessible text separately. Align every associated sentence occurrence before integration.

**Current locations and exact indexed text:**

- `use-19590` · `telling-time/telling-time-2/half-past` · vocabulary: Half Past
- `use-19591` · `telling-time/telling-time-2/half-past` · sentence: The clock shows nine thirty, or half past nine.

**Current image:** https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/word-images/telling-time/half-past.avif

**SHA-256:** `858a06d130a1438fca5b3f800bbf22c82cd36fdd5a9d6dc58e7778658d3ceddc`.

### WP-CORE-23 — telling-time/quarter-past

**Treatment:** authored-clock. **Proposed return name:** `wp-core-23-quarter-past.png`.

**Issue:** Caption QUARTER PAST 3 contradicts hands around 10:10; current sentences say quarter past nine.

**Proposed example:** The clock shows quarter past nine.

Author a precise clock at 09:15: minute hand at 3, hour hand one-quarter of the way from 9 toward 10. Keep the hand lengths distinct and verify numeric/text equivalents.

**Current locations and exact indexed text:**

- `use-19592` · `telling-time/telling-time-2/quarter-past` · vocabulary: Quarter Past
- `use-19593` · `telling-time/telling-time-2/quarter-past` · sentence: At quarter past nine, the teacher starts the first task.
- `use-19594` · `telling-time/telling-time-2/quarter-past` · sentence: Hani arrives at quarter past nine.

**Current image:** https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/word-images/telling-time/quarter-past.avif

**SHA-256:** `d230f0747f156bb6d5034163a006656986a2c96e89cfe13c70ec813383be36c2`.

### WP-CORE-24 — telling-time/quarter-to

**Treatment:** authored-clock. **Proposed return name:** `wp-core-24-quarter-to.png`.

**Issue:** Caption QUARTER TO 4 conflicts with hands; indexed sentence says quarter to ten.

**Proposed example:** The train leaves at quarter to ten.

Author a precise clock at 09:45: minute hand at 9, hour hand three-quarters of the way from 9 toward 10. Match the lesson’s quarter-to-ten wording.

**Current locations and exact indexed text:**

- `use-19595` · `telling-time/telling-time-2/quarter-to` · vocabulary: Quarter To
- `use-19596` · `telling-time/telling-time-2/quarter-to` · sentence: The train leaves at quarter to ten.

**Current image:** https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/word-images/telling-time/quarter-to.avif

**SHA-256:** `059f7a1166016450f6e8ba7f8126840d006031c193867012d34ea2ebe6e90259`.

### WP-CORE-25 — telling-time/five-to

**Treatment:** authored-clock. **Proposed return name:** `wp-core-25-five-to.png`.

**Issue:** Caption FIVE TO 4 conflicts with hands around 10:10. Vocabulary-linked sentence says five to nine, while usage scenario also discusses five to eight.

**Proposed example:** Hani arrives at five to nine.

For the indexed vocabulary-linked sentence, author 08:55: minute hand at 11 and hour hand just before 9. The separate usage passage requires 07:55; use another instance or parameterized clock. Never reuse one static clock for both times.

**Current locations and exact indexed text:**

- `use-19603` · `telling-time/telling-time-2/five-to` · vocabulary: Five To
- `use-19604` · `telling-time/telling-time-2/five-to` · sentence: Hani arrives at five to nine.

**Current image:** https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/word-images/telling-time/five-to.avif

**SHA-256:** `fc11c32affa5fac3e0dfa24c6de57fb5f1ace425ae0e2d2a43295f6ab04a59f7`.

### WP-CORE-26 — art-studio/mold

**Treatment:** concrete-object. **Proposed return name:** `wp-core-26-mold.png`.

**Issue:** Original depicts a mountain landscape; sentence specifies a two-piece silicone sculpture mold.

**Proposed example:** The artist uses a two-piece silicone mold for casting.

A clearly visible two-part flexible silicone sculpture mold opened beside a matching simple plaster cast on a studio bench. Make the negative cavity and positive cast correspond. No landscapes or invented writing.

**Current locations and exact indexed text:**

- `use-3119` · `art-studio/art-studio-2/mold` · vocabulary: Mold
- `use-3120` · `art-studio/art-studio-2/mold` · sentence: A two-piece silicone mold captures fine surface impressions of an original clay sculpture so identical plaster or resin copies can be cast.

**Current image:** https://pub-e84a3f9882a141ac9f33296bbad85e2a.r2.dev/images/v1/word-images/art-studio/mold.avif

**SHA-256:** `3b6ba6d4ea994b24eea05d7a85f883e9456f08662712b9c904d09cf69276c18b`.

## Acceptance and outstanding scope

Before selecting a candidate, confirm every sentence sense, inspect original and 160px rendering, and design accessible labels separately. Avoid text baked into generated artwork; actual signs, prices and reading tasks may appropriately contain text. Subject review is still required for anatomy, dental equipment and technical diagrams. No complete WCAG conformance claim is made.

Remaining work includes the other flagged originals, exact teaching/assessment stages, sentence/story media, final phone layouts, alternative-text equivalents, and further reuse searches. Unflagged contact-sheet tiles are not approvals. The necessary generation count remains unknown. The audit does not authorize R2 writes or mapping changes.

Verification completed in order: TypeScript passed; Vitest 213 files / 3,325 tests passed (192.54 seconds); lint passed. These are checkout checks, not semantic-image validation.
