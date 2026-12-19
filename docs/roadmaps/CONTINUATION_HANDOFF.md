# Learning roadmap implementation and validation

Branch: `codex/learning-roadmap-modernization`. Changes are local and uncommitted. No deployment, push, R2 write or media mapping change has been made.

## Implementation

- The five-tab adult learning navigation, connected 200-unit path and focused next-five-unit view use the existing curriculum order and unit IDs.
- Mobile Practice controls, navigation, header and search fields were refined for larger text and Arabic layouts.
- Offline text readiness is checked after reopening. Settings distinguishes saved audio from clips that merely played.
- Story practice resumes from a saved checkpoint. Pronunciation state and image helpers, vocabulary preloading and voice preferences have shared modules.
- Profile shows recent saved practice separately from current strong vocabulary. Lesson results show the words answered correctly and the words to try again using the latest attempt in that session.
- Scenario data loads one bounded range for the selected unit. Study still opens if an optional scenario range fails.
- Bilingual version `0.1.131` release notes are prepared in canonical and generated history.

## Validation in this continuation

- Full Chromium suite passed 196 scenarios. Earlier failures came from stale heading expectations and now pass.
- Six browser/device-emulation matrix passed all 24 scenarios in English and Arabic, including WebKit. Physical devices are not represented by this emulation.
- Saved audio playback after browser restart while offline passed in both English and Arabic. No reliable browser-storage eviction assertion is claimed because the app has local and browser cache fallbacks.
- Forty cold/warm route observations for desktop and simulated mobile in both languages are in `output/performance-final/results.json`. The lesson route measured 807–857 KiB JavaScript cold on simulated mobile and 853–903 KiB in Arabic/English grouping; mobile first-useful content took 8.6–10.5 seconds under the configured 4x CPU, 100ms latency, 1.6Mbps profile. Warm route navigation took about 3.1–4.4 seconds on mobile. This identifies performance work still needed; it is not a midrange physical phone measurement.
- TypeScript passed; 3,384 Vitest tests passed in 215 files; lint passed with zero issues; production build passed. Two final summary unit tests passed.
- Scenario shard tests passed all 3 cases, including optional shard failure fallback.
- The WCAG 2.2 record in `docs/agent/reports/WCAG_22_CRITERION_STATUS.md` identifies 86 criteria and remaining manual evaluation. No AAA conformance claim is made.

## Checks requiring people or devices

- Physical iPhone and Android checks for audio, orientation, safe areas, hardware keyboard and assistive technology have not been established.
- Complete manual accessibility and educational image-equivalence review remain open.
- English and Arabic learner observation is required to establish whether progress, stage disclosures and rewards are meaningful.
- Weekly lesson completions need a coordinated persisted activity-type field and Supabase migration. Existing session records do not distinguish lessons from reviews or assessments, so the app does not invent a count.

## Release readiness

The local implementation and available automated tests are complete. On 2026-12-19, the pre-push gates passed TypeScript, 3,383 unit and integration tests, lint, recorded-audio readiness, full audio coverage, media integrity, shard consistency and the production build. The route budget now tracks `LibraryScreen.tsx` and passed at 501.4 KiB gzip against its 520 KiB limit. The full browser release suite passed 588/588 cases across mobile WebKit, desktop Chromium and mobile Chromium. Read-only R2 reconciliation found 96,522 available recordings, zero missing or broken references, and verified sampled public bytes and CORS. The initial browser launch met occupied local ports; the passing run used port 64921.

Release readiness still requires physical device, assistive technology, manual AAA criterion review and bilingual learner outcome evaluation. Do not describe this work as fully AAA compliant or validated on real phones.
