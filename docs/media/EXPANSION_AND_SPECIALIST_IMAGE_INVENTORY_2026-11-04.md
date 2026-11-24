# WordPix Expansion and Specialist Image Inventory — 4 November 2026

This document registers the pre-uploaded expansion assets hosted on Cloudflare R2 and details guidelines for specialist anatomical and fashion media.

---

## 1. Pre-Uploaded Expansion Units (99 Assets on Cloudflare R2)

The 4 November 2026 intake included verified, high-resolution WebP images for curriculum modules outside the active 200 core units (`src/app/data/curriculumSequence.ts`). All files are compressed (Quality 88 WebP, max edge 1280px, sRGB), uploaded with conditional create-only headers, and validated via public GET and CORS checks.

### Job Interview Unit Candidates
These assets are ready to link immediately upon authoring the `job-interview` unit or professional extension:

| Term | Target Concept | R2 Public Object Key |
| :--- | :--- | :--- |
| `resume` | Professional CV / resume document | `question-images/v3/shared/supplied-20261104/350202ecce399952a5a70aa89ad00523230999b132f3ffed61698679ad565b52.webp` |
| `cover-letter` | Formal job application letter | `question-images/v3/shared/supplied-20261104/e834ee044cc073d817b57183c12b7ac298901a6ada599a6a9396ba8a342f408f.webp` |
| `reference` | Professional reference letter / contact | `question-images/v3/shared/supplied-20261104/d554e74b0434678371374d3ef1324bb9ee8843ac34f20ced737d9dc58ae065e0.webp` |
| `salary` | Compensation statement / figure | `question-images/v3/shared/supplied-20261104/240202b7843ff513aa9b024ea18ae2fed20e09118572e76ea2bc75adfaceb551.webp` |
| `benefits` | Employment benefits package overview | `question-images/v3/shared/supplied-20261104/0d4d8b14d470844cd9d26cc646b0f65b01fefebff9faf4bae1d029785fba965b.webp` |

### Music Venue Unit Candidates
These assets are ready to link immediately upon authoring the `music-venue` unit:

| Term | Target Concept | R2 Public Object Key |
| :--- | :--- | :--- |
| `encore` | Performer returning to stage | `question-images/v3/shared/supplied-20261104/64921e157bb7742a0870fe0ba2a62966a3098b7f8036712314f8269cfa465648.webp` |
| `setlist` | Stage song order paper taped to stage floor | `question-images/v3/shared/supplied-20261104/615d94d354ecce4b72d1296db281e585df235839d6158be57f897e9610ffd957.webp` |
| `merchandise` | Concert apparel and souvenirs stall | `question-images/v3/shared/supplied-20261104/e5657bce80842fe0fc536955c80b1e215ed3570f7225310f72e5df3d39dc4973.webp` |
| `opening-act` | Supporting band performing before main act | `question-images/v3/shared/supplied-20261104/27e817db1a648e2a3793bf166b9baaa76fb6d000f2ee415c1db47aef4e58cf05.webp` |
| `soundcheck` | Audio engineer testing microphones before concert | `question-images/v3/shared/supplied-20261104/d6fda6202544783cb6fe28f90ef9b372bc408f0dbf4ba1313e32b48b8956257d.webp` |

---

## 2. Guidelines for Specialist Medical & Anatomical Diagrams

To comply with **WCAG 2.2 Level AAA (1.4.6 Contrast, 1.4.10 Reflow, 2.4.12 Focus)** on mobile screens (390px):
1. **No Embedded Small English Labels:** Avoid diagrams with baked-in text callouts (e.g., `sclera`, `fovea`, `duodenum`, `ileum`). They scale down to sub-8px text on mobile devices, becoming unreadable and failing accessibility audits.
2. **Highlight Callouts:** Render the complete anatomical organ or system with the specific target structure visually highlighted using a clean, contrasting accent color or glow against a neutral grayscale backdrop.
3. **Programmatic Labeling:** Let the WordPix UI and screen-reader alt text provide the vocabulary word and phonetics programmatically rather than relying on embedded raster text.

---

## 3. Cultural Modesty Guidelines for Fashion & Media Prompts

WordPix is designed for adult English learners worldwide, with significant learner engagement in the Middle East and North Africa (MENA). To ensure universal comfort:
1. **Apparel & Staging:** In fashion, theatrical, and lifestyle units (`runway-show`, `theater`, `barbershop`), prompts must avoid swimwear, bare shoulders, or revealing garments.
2. **Composition Focus:** Emphasize the craft, garment tailoring, fabrics, or professional staging:
   * *Example:* For `designer`: *"A fashion designer adjusting a tailored wool blazer on a dressmaker's mannequin in a studio."*
   * *Example:* For `actress`: *"A performer in structured period theater costume delivering a monologue under stage lights."*
