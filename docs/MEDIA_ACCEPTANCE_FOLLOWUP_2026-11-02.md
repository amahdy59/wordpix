# Audio, source and image acceptance follow-up

2 November 2026 · local work · no deployment

## Completed technical audio reconciliation

The coverage gate now passes against the current source digest. A fresh plan enumerated **96,358 playback transcripts**, and a fresh read-only R2 verification found:

- 96,358 recordings available; zero missing or unlinked recordings.
- 5,049 existing aliases, zero broken aliases.
- 18 special pronunciation references, zero broken references.
- Zero removed originals compared with the saved baseline.
- 12 sampled public recordings passed byte-count/checksum and CORS checks. This is a sample, not a GET/quality test of all 96,358 files.
- The browser played an actual CDN recording, saved nonempty audio to IndexedDB, reloaded, and played it offline via a blob URL. An offline guest study-status change also survived reconnection.

The only application source artifact changed in this follow-up is `src/app/generated/recordedAudioCoverage.json`: current input digest and verification timestamp. No clip, alias, content-to-media mapping or R2 object changed. The recorded upload count of 70,556 is historical receipt evidence, **not uploads performed in this task**.

The planner's direct `tsx` invocation failed on an SVG import. Running the same planner through Vite's SSR module loader resolved the tooling issue without editing its assessment scope or recording keys. The successful reproduction command was:

```js
const { createServer } = await import("vite");
const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, watch: null } });
try { await server.ssrLoadModule("/scripts/plan_recorded_audio.ts"); }
finally { await server.close(); }
```

Then run `node scripts/verify_recorded_audio.cjs --require-complete` and `node scripts/check_recorded_audio_readiness.cjs`. These commands use LIST/HEAD/GET and update local evidence only. Do not use the generation/linking/upload orchestration as a substitute.

Evidence is in `output/media-acceptance-2026-11-02/`: the previous report/plan are preserved alongside new logs; detailed current reconciliation is in `output/recorded-audio/verification.json`.

## What is not approved by an automated pass

The earlier 66-clip sample decoded successfully but contains **11 flagged entries**: three signal-level flags and eight ASR disagreements. Re-triage is saved in `audio-quality-triage.json`. For example, expected “Sixteen” versus ASR “16” is a representation difference, not proof of a bad recording. “Foam” versus “Phone”, and “ant” versus “and”, deserve contrast-sensitive listening; the ASR output alone cannot establish which sound was spoken. Quiet Arabic references also need listening at a consistent playback level.

This follow-up did not listen to or certify every recording, and it did not relabel ASR/signal checks as pronunciation or stress approval. No audio regeneration is justified solely by RMS or a recogniser's spelling. The 114-entry exact-key listening queue remains available for targeted auditory review.

## Source checks and actual limits

Selected new exercises were compared with the cited references for Hadith 8, 14, 34, 37, 38 and 41. Their provenance and findings are in `source-review-findings.json`. This is assistant source-consistency work, not independent religious authentication or a qualified legal/source sign-off.

**Specific exception found:** the local Hadith 34 translation contains the bracketed explanatory phrase “by lawful authority”. The [cited reference](https://sunnah.com/nawawi40/34) does not contain that phrase in its translation or Arabic wording. It must be identified as an explanatory annotation before anyone claims verbatim correspondence. The preserved canonical text and its existing recording were not silently edited to resolve this. The new reading exercise is based on the local annotated translation; it must not be claimed to quote the reference verbatim.

The reference for [Hadith 41](https://sunnah.com/nawawi40/41) includes an attributed assessment from al-Nawawi; that does not turn this audit into an independent authentication. The app should keep passage comprehension, historical attribution and qualified interpretation distinct.

Direct scripted requests to all 42 source pages were rejected with HTTP 403. The browser tool could access the selected references. No full 42-source textual reconciliation is claimed, and failed retrieval is not marked approved. No approval status in the editorial ledger was forged or silently promoted.

## Do we need more images?

**There is no evidence for a bulk image-generation batch.** The latest specialist inventory has 826 unassigned uses. I made an item-level purpose decision for each:

| Uses | Decision | Why |
| --- | --- | --- |
| 400 Business quiz prompts | Text first | Assess language, reading or workplace reasoning; additional pictures can distract or disclose the answer. |
| 400 Conversation quiz prompts | Text first | Assess language and source comprehension; unassigned does not mean a missing required picture. |
| 20 Hadith vocabulary uses | Text/context first | Abstract, figurative or religiously contextual meanings are not reliably represented by a literal picture. |
| 6 Hadith vocabulary uses | Review existing assets first | Fasting during Ramadan, mistake, forgetfulness, stranger, wayfarer and health have plausible reuse candidates or searchable existing assets. |

All 826 decisions are in `output/media-acceptance-2026-11-02/image-purpose-decisions.json`. **Zero new images are approved as necessary by this focused pass.** That is not a claim that the entire app needs zero further artwork: the older core-app inventory still has 1,808 unresolved uses and an unknown final generation count. Uses and unique images are different counts; these inventories overlap and must not be summed into an order.

I visually inspected six existing assets:

- Adult traveller with backpack at a station: plausible concrete support for “wayfarer”, with text explaining the metaphor in the source.
- Dates, water and calendar: usable Ramadan context, not independent visual proof of fasting.
- Child spilling classroom materials: unsuitable for the adult product when an appropriate adult scene can serve the same purpose.
- Adults spilling a drink onto office papers: a more appropriate existing “mistake” candidate; it was not reassigned.
- Handshake picture with a large “FORGIVE” sign: unsuitable for scored recognition because it prints the answer.
- Hugging adults labelled by filename as forgiveness: does not uniquely demonstrate forgiveness and must not be used to depict divine pardon.

These inspections identify reuse and rejection decisions, not automatic permission to remap. If the labelled/child-centred asset is retained for an adult scored task and no suitable existing alternative survives review, then commission a **small, task-specific replacement** with no answer text. Do not generate a generic picture for an abstract term simply to fill a frame.

No R2 object, original file, existing media URL mapping, source recording or canonical Hadith text was changed. Existing hard guardrails still apply to any later integration. New generation should follow a defined teaching objective, exact sentence/meaning, alternative-asset check, adult-appropriate brief, answer-leak check, mobile crop check and semantic acceptance before integration.

## Acceptance status

- Technical recorded-audio coverage/integrity and one real browser offline-playback flow: **passed**.
- Assistant triage and selected source-consistency checks: **completed with explicit findings**.
- Full auditory quality, independent religious/source approval, all-app semantic image approval: **not established**.
- New image generation: **none justified yet; targeted reuse/replacement review takes priority**.
