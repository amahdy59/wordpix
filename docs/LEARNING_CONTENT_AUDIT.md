# WordPix image and Arabic review

Use the running exercise as the source for what learners see. Keep review evidence for the exact prompt, answer, asset and locale. Keep previous decisions with the revision they were made against.

## Refresh the queue

Run these commands from the repository root. The first command reads the R2 object listing. The other commands read local application data and write local audit files.

```powershell
node scripts/build_media_catalog.mjs
node scripts/audit_specialist_visuals.mjs
node scripts/export-learning-content-audit.mjs
node scripts/probe-learning-image-audit.mjs output/learning-content-audit
node scripts/build-learning-image-review-sheet.mjs output/learning-content-audit bathroom 0 24
```

The exporter accepts an output directory. Reuse the same one to carry forward decisions. The output includes CSV and JSON for images and translations, plus a summary. The image inventory covers core vocabulary, contextual fills, sentence builder, approved usage scenes and phrases, and the existing specialist and story audit feeds. The translation export includes the core vocabulary and example display paths, core sentence questions, approved scenes and phrases, UI locale strings, paired Business and Conversation fields, and Hadith source pairs. Additional selectors, specialist activities, transient states and devices still need to be inventoried and verified.

The probe script checks each distinct remote URL, records the HTTP response and decoded image dimensions, hashes the served bytes, and saves one reference thumbnail per byte hash. Its JSONL journal survives interruption. A subsequent invocation continues with unprobed or failed URLs. A successful GET is delivery evidence only. The contact-sheet command groups decoded, pending images for a named unit, retaining every applicable question in the companion JSON. Review the corresponding full-resolution image when the thumbnail cannot establish the necessary detail.

The candidate-conflict export lists multiple original assets associated with identical word and sentence pairs. These alternatives are available for reuse only after their visible content has been verified. The existing runtime first-match policy cannot distinguish visually correct and incorrect alternatives.

## Record each decision once

- Use the row ID to find the exact use. Store decisions against its revision so a changed prompt, translation, image URL or description opens a new review. The visual review ID groups equivalent checks for the same subject, exercise type, wording, answer and image across lessons. Check each lesson's delivery path and apply the same visual observation only when the context and bytes match.
- In the review workbook, record an accepted, rejected, or needs-review verdict, the visible evidence or translation issue, and a proposed correction. Keep the original English and Arabic alongside the proposal. Apply unambiguous corrections to their owning source and carry the decision forward after checking the changed version.
- Save durable decisions in the audit directory's `decisions.json`, keyed by revision. Each entry can specify `status`, `evidence` and, for Arabic, `proposal`. Preserve prior entries when recording a new revision. The workbook is a review view over the queue and is not imported into the product.
- For Arabic, check the intended sense in the unit first. For sentences, verify meaning, negation, quantities, speaker roles, tense, register, names and terminology. A missing Arabic line in an English assessment may be intentional. Decide whether it belongs in optional support, answer feedback, or outside the assessment before proposing an addition.
- For images, test the primary, every fallback and each distinct responsive crop. Force primary failure in a browser to confirm the actual fallback order. Verify whether wording printed in the art gives away the answer. Store the key, capture date and ETag or byte hash with visual evidence where available. Reopen a decision if the bytes change under the same key.

## Repair and verify

Check existing R2 candidates first. Validate the candidate bytes, subject, required details, crop and any readable labels before using it. An image appropriate for a word can be used as a labelled vocabulary reference when it depicts only part of a sentence. Use the existing reviewed display decisions and holds to fix known defects. Preserve the source IDs, audio, original asset associations and R2 objects.

Report R2 listing, public delivery and semantic accuracy independently. Use listing reconciliation for all observed R2 paths and a bounded GET check for reviewed assets, recording response status, content type, origin headers and successful decode. The current default asset endpoint is an `r2.dev` development domain. A custom R2 domain is a separate production infrastructure change and would need checks for immutable URL parity, cache headers, CORS and offline behavior.

Close a batch once its candidates and fallback paths are checked, fixes pass the repository's verification ladder, and any visual or translation gaps are recorded. Catalog-wide coverage requires the same evidence for every reachable context, including paths outside the current exporter.
