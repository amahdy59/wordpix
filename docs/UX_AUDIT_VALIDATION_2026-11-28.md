# UX audit validation — 28 November 2026

This review compares the supplied UX, IA, visual design, robustness and performance
audit with the pending v0.1.122 changes. The release is a set of correctness and
accessibility improvements; **the full audit roadmap is not complete**. No WCAG
conformance claim follows from the automated checks described here.

## Corrections included

| Area                      | Current release behavior                                                                                                                                                                                                                                   |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1: review completion     | Daily Review returns to Practice or Home; it does not offer a C1 next lesson.                                                                                                                                                                              |
| F2: Browse Words          | Close carries the current unit identity.                                                                                                                                                                                                                   |
| F3/F7: study return paths | Study navigation carries its origin and persists a validated `from` hash parameter across reloads.                                                                                                                                                         |
| F4: skill exits           | Skill suites and the generic skill runner return to Practice.                                                                                                                                                                                              |
| F5: first-step Back       | The exercise shell requests exit confirmation before leaving the first step.                                                                                                                                                                               |
| F6: Listen & Repeat       | Back from later lesson steps dispatches the previous-step action. An undefined variable in the pending change was fixed.                                                                                                                                   |
| F8: Settings Back         | Back uses a validated internal history origin when present and falls back to Profile for a direct link.                                                                                                                                                    |
| F9: mastery filters       | Library stage groups render only matching units and expand filtered results.                                                                                                                                                                               |
| Quiz keyboard             | Arrow/Home/End keys move focus without submitting; Enter, Space, clicks and number shortcuts activate an answer. Horizontal navigation respects RTL.                                                                                                       |
| Quiz timing               | Correct answers respect Auto-advance being off, with Continue available. Study practice, Business recall and pronunciation honor the same preference.                                                                                                      |
| Quiz resilience           | Repeated ordering tokens remain available by count; quiz position survives layout breakpoint changes; empty quiz percentages avoid division by zero.                                                                                                       |
| Feedback                  | Story feedback uses existing success/error tokens; Hadith image fallback does not reveal the answer.                                                                                                                                                       |
| Motion                    | The in-app preference reaches CSS and the shared hook used by animated exercise controls and the update prompt.                                                                                                                                            |
| Modals                    | The shared stack limits Escape and focus trapping to the top dialog, locks scrolling, and preserves background inertness. Mobile vocabulary and Study navigation use that behavior.                                                                        |
| Settings                  | All categories appear initially; the daily goal can be edited; search has one clear button.                                                                                                                                                                |
| Search                    | Library loads its index once and keeps failures stable until retry instead of restarting from status changes.                                                                                                                                              |
| Sync                      | Successful account migration/restoration signals the learner provider to reload local persisted state; v0.1.123 adds returning-account core progress pull (`profiles`, `word_memory`, `session_history`) and session/assessment word-memory delta uploads. |
| Auth & recovery           | v0.1.123 completes English/Arabic localization, schema validation, and password reset (`resetPasswordForEmail`) in `AuthModal`.                                                                                                                            |
| Home & review batching    | v0.1.123 adds a cross-curriculum Home continuation card for active specialist courses and unifies default review batch sizes (10 words) across Home, Practice, and Schedule.                                                                               |
| Audio & font payload      | v0.1.123 checks IndexedDB before background audio caching without forcing `cache: "reload"`, and trims `@fontsource-variable` CSS to Latin, Latin-Ext, and Arabic subsets.                                                                                 |
| Content and loading       | Literal translation keys are checked against both locales; selected topic/status colors are corrected; predictive audio metadata loads dynamically and the unused Query provider is removed.                                                               |

The focused regression run passed 237 tests in 11 files; follow-up focus and navigation checks passed another 59 tests. Full release-gate and
deployment results are recorded below when those operations finish.

## Work still open from the supplied roadmap

- **Account synchronization:** the new state-refresh notification does not implement
  general core-progress pulls on every sign-in, word-memory delta uploads, or the
  broader persistence/store redesign. Authenticated multi-device behavior still
  needs dedicated validation.
- **Information architecture:** legacy route aliases and differing review batch
  sizes remain. Global language controls, specialist search in Library and a
  cross-curriculum Home continuation card are not completed by this release.
- **Onboarding:** the four-step flow, including `PartnersWelcome`, remains. The
  two-step adaptive placement redesign and complete editable motivation settings
  remain open. Hash routes and a Back control improve the existing flow.
- **Forms and primitives:** `SettingsModal`, multiple word-detail views, custom
  selects and multiple quiz engines remain. The full Auth form localization,
  schema validation and password-recovery flow remain open.
- **Visual system:** selected contrast regressions are corrected, but a complete
  criterion-by-criterion audit, control-border migration, typography/token
  consolidation and raw-control lint enforcement are still needed. Automated
  contrast checks do not establish conformance across all rendered states.
- **Performance:** `useAudio` still includes a post-playback `fetch` with
  `cache: "reload"`, and fonts still import their full packages. The single quiz
  engine, context/store split, three-layout architecture and the aspirational
  300 KiB initial / 400 KiB route targets remain ongoing work.
- **Manual validation:** real assistive-technology sessions, physical-device
  testing and authenticated sync recovery cannot be substituted by browser
  automation. The browser matrix provides a narrower, reproducible check.

## Asset safety

R2 objects, uploads and content-to-media mappings remain read-only. Recording
planning and reconciliation use existing LIST/HEAD/GET operations and refresh
local verification evidence only. They do not generate, upload, delete, rename
or relink media.

## Release evidence

The complete `pnpm run verify:prepush` ladder passed on the release source:

- Strict TypeScript: zero errors.
- Unit/integration: 208 files, 3,346 tests passed.
- ESLint: zero errors.
- Recorded audio: 96,522 transcripts reconciled; zero missing recordings,
  unlinked recordings, broken aliases, broken pronunciation references or removed originals.
- Generation safety, media-review integrity and curriculum/search shard checks passed.
- Production build and all current bundle budgets passed.
- Initial JavaScript closure: 445.3 KiB gzip across nine files (490 KiB limit).
  Library: 498.0 KiB; pronunciation: 643.6 KiB. These pass current gates but
  remain above the audit's aspirational targets.
- Browser matrix: all 573 tests passed across mobile WebKit, desktop Chromium
  and mobile Chrome, including accessibility, RTL/dark mode, text scaling,
  offline recovery, explicit answer activation and return navigation.
- Secret hygiene and the high-severity dependency gate passed; the audit reports
  one moderate advisory.
- Existing production health checks passed before publishing. This is a baseline,
  not evidence that the new revision is deployed.

Screenshots inspected locally include desktop Home and mobile Arabic dark-mode
Home/Settings at 150% text. Production publication and exact-SHA verification
follow the successful local release gates; their outcome is reported in the
release chat rather than inferred from a pre-existing live build.
