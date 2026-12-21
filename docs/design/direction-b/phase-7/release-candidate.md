# Direction B release candidate review

This is a review of the local draft branch. It does not authorize a production release or claim WCAG 2.2 AAA conformance.

## Verified locally

- The sampled bilingual lesson audit opened 22 routes in three modes (66 openings) without document overflow, selected axe findings, or visible nowrap clipping. It did not exercise every lesson outcome.
- The cross-app scan opened 13 routes in four modes (52 openings), plus four compact, release-note, and forced-colors openings, with no findings in its selected checks.
- Focused Playwright tests passed 10/10 for selected-unit cached text offline, invalid saved-route recovery, failed lesson-download recovery in English and Arabic, and RTL/dark responsive views.
- Native Edge at actual 200% browser zoom showed Home actions stacked on the rebuilt candidate. Keyboard Tab reached Review with a visible focus outline above fixed navigation. A 640 px equivalent viewport check confirmed the reference action could scroll into a hit-tested position.
- The ordered TypeScript, 3,409-test Vitest, ESLint, audio-coverage, image-safety, media-integrity, content-consistency, production-build, and bundle-budget checks passed. The 597-case Playwright matrix exited successfully: 594 passed on first attempt and three Chromium page-setup timeouts passed on retry. All three also passed in an isolated, one-worker run with retries disabled. These were browser setup timeouts before app assertions, not observed product failures. A final full prepush hook run remains required before push.
- A read-only recorded-audio plan and R2 verification matched all 96,522 playback transcripts. Missing recordings, unlinked recordings, broken aliases, broken pronunciation references, and removed originals were all zero. No media object or content-ID mapping changed.
- The English and Arabic 0.1.133 release-history entries match the generated public release notes. Secret hygiene passed; dependency audit reported four moderate advisories and no high or critical findings.

## Open acceptance

- Test VoiceOver, TalkBack, and a desktop screen reader with English and Arabic lessons, dialogs, focus return, and language switching.
- Test keyboard operation and 200% browser zoom across longer lesson flows and destinations beyond Home. Complete a criterion-by-criterion WCAG 2.2 AAA review; automated scans alone do not establish conformance.
- Test real-device touch, safe-area reflow, microphone permissions, speaker/audio behavior, and offline cold-start recovery.
- Test a disposable signed-in account across devices, including save, offline queue, reconnect, conflict display, and guest migration. Mocked account-sync tests do not establish live Supabase behavior.
- After an approved merge, verify the deployed English/Arabic release notes and representative learning routes. Main auto-deploys, so this remains outside the draft branch review.

## Decision

Keep the pull request in draft while the open human/device checks are scheduled. A green automated gate supports review of the candidate, not production sign-off.
