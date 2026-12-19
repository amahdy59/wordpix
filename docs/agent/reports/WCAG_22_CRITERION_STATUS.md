# WCAG 2.2 criterion status

This is a criterion-by-criterion status record covering 86 active criteria, not a conformance claim. Reference [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/). Criterion 4.1.1 is obsolete in WCAG 2.2 and excluded. Focus obstruction and focus appearance are tracked separately under 2.4.12 and 2.4.13.

The evidence consists of automated browser scans, geometry assertions and keyboard interactions in the local build. No screen-reader user study or physical-device validation has been established. A clean scan only clears automatically detectable issues in the sampled states.

| Criterion | Status                    | Evidence or remaining check                                                                                                             |
| --------- | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| 1.1.1     | Partial evidence          | Automated name/alternative checks on sampled routes. Educational image equivalence needs a content audit.                               |
| 1.2.1     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 1.2.2     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 1.2.3     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 1.2.4     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 1.2.5     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 1.2.6     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 1.2.7     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 1.2.8     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 1.2.9     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 1.3.1     | Partial evidence          | axe structure checks, semantic lists, labels and progress bars on sampled routes.                                                       |
| 1.3.2     | Partial evidence          | Mirrored Arabic layouts and numbered sequence checked. Screen-reader reading order remains a manual check.                              |
| 1.3.3     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 1.3.4     | Partial evidence          | Viewport reflow sampled. Real-device orientation remains unverified.                                                                    |
| 1.3.5     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 1.3.6     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 1.4.1     | Partial evidence          | Journey state uses text and check marks as well as color.                                                                               |
| 1.4.2     | Partial evidence          | Playback controls and interruption tests. Native mobile codec behavior remains device-specific.                                         |
| 1.4.3     | Partial evidence          | Automated contrast checks across sampled themes. Solid mobile header addresses the observed dark-mode defect.                           |
| 1.4.4     | Partial evidence          | App 100%, 125% and 150% settings measured. Real browser 200% resize needs a separate pass.                                              |
| 1.4.5     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 1.4.6     | Partial evidence          | Enhanced contrast target retained. Automated scans do not establish every state and content combination.                                |
| 1.4.7     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 1.4.8     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 1.4.9     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 1.4.10    | Partial evidence          | Viewport checks from 320px to desktop and internal radio-label containment. Complete application content still needs manual inspection. |
| 1.4.11    | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 1.4.12    | Partial evidence          | Text-spacing override requires manual inspection across all activity types.                                                             |
| 1.4.13    | Partial evidence          | Dialog and disclosure tests provide sampled evidence. Hover and magnification behavior still needs manual evaluation.                   |
| 2.1.1     | Partial evidence          | Keyboard recovery, radio arrows and journey Enter activation tested.                                                                    |
| 2.1.2     | Partial evidence          | Modal focus tests provide sampled evidence. Screen-reader combinations remain unverified.                                               |
| 2.1.3     | Partial evidence          | Keyboard coverage is sampled, not every interaction in the catalog.                                                                     |
| 2.1.4     | Partial evidence          | Character shortcut preference is respected by story quiz controls.                                                                      |
| 2.2.1     | Partial evidence          | Timed drills require criterion-specific review.                                                                                         |
| 2.2.2     | Partial evidence          | Media pause/replay and reduced-motion checks provide partial evidence.                                                                  |
| 2.2.3     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 2.2.4     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 2.2.5     | Partial evidence          | Authenticated expiration and reauthentication need a test account flow.                                                                 |
| 2.2.6     | Partial evidence          | Story checkpoints and offline restart preserve tested state; full timeout review remains pending.                                       |
| 2.3.1     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 2.3.2     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 2.3.3     | Partial evidence          | Story scrolling honors reduced motion. Whole-app animation review remains pending.                                                      |
| 2.4.1     | Partial evidence          | Skip link exists and has a focused minimum target. Assistive-technology verification remains pending.                                   |
| 2.4.2     | Partial evidence          | Route titles checked by existing routing tests.                                                                                         |
| 2.4.3     | Partial evidence          | Keyboard order checked in recovery and sampled learning flows.                                                                          |
| 2.4.4     | Partial evidence          | Navigation labels tested in both languages.                                                                                             |
| 2.4.5     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 2.4.6     | Partial evidence          | Headings and control names scanned on sampled routes.                                                                                   |
| 2.4.7     | Partial evidence          | Visible focus styles and keyboard tests provide partial evidence.                                                                       |
| 2.4.8     | Partial evidence          | Connected units, unit numbers and current-step state provide location cues.                                                             |
| 2.4.9     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 2.4.10    | Partial evidence          | Main screens use section headings; full catalog audit pending.                                                                          |
| 2.4.11    | Partial evidence          | Bottom navigation height is measured and reserved. Focus obstruction testing remains sampled.                                           |
| 2.4.12    | Partial evidence          | Full absence of focus obstruction has not been established for every screen.                                                            |
| 2.4.13    | Partial evidence          | 3px focus outlines are present; area and adjacent-color measurements need a separate audit.                                             |
| 2.5.1     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 2.5.2     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 2.5.3     | Partial evidence          | Accessible names and visible labels tested in sampled flows.                                                                            |
| 2.5.4     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 2.5.5     | Partial evidence          | 44px targets measured for Practice controls and navigation. Whole-app exceptions need manual evaluation.                                |
| 2.5.6     | Partial evidence          | Keyboard, pointer and touch emulation tested. Real concurrent devices remain unverified.                                                |
| 2.5.7     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 2.5.8     | Partial evidence          | Target geometry sampled; full content coverage remains pending.                                                                         |
| 3.1.1     | Partial evidence          | English/Arabic page direction and language checks run in the matrix.                                                                    |
| 3.1.2     | Partial evidence          | English outcomes have explicit language/direction inside Arabic UI.                                                                     |
| 3.1.3     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 3.1.4     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 3.1.5     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 3.1.6     | Partial evidence          | Recorded pronunciation is available; audible content quality needs human review.                                                        |
| 3.2.1     | Partial evidence          | Focus movement does not select a unit; activation is explicit.                                                                          |
| 3.2.2     | Partial evidence          | Radio arrow selection is explicit and tested.                                                                                           |
| 3.2.3     | Partial evidence          | Five destinations retain consistent ordering and names.                                                                                 |
| 3.2.4     | Partial evidence          | Voice and preload controls share behavior between settings surfaces.                                                                    |
| 3.2.5     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 3.2.6     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 3.3.1     | Partial evidence          | Offline download error and recovery tested on the routed Settings page.                                                                 |
| 3.3.2     | Partial evidence          | Search and download controls are labelled in both languages.                                                                            |
| 3.3.3     | Partial evidence          | Failed preparation offers retry and confirms incomplete state.                                                                          |
| 3.3.4     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 3.3.5     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 3.3.6     | Partial evidence          | Data reset uses confirmation. All other applicable submissions need evaluation.                                                         |
| 3.3.7     | Manual evaluation pending | No criterion-specific conclusion established by this automated review.                                                                  |
| 3.3.8     | Partial evidence          | Authentication has not been exercised with a real account in this review.                                                               |
| 3.3.9     | Partial evidence          | Authentication has not been exercised with a real account in this review.                                                               |
| 4.1.2     | Partial evidence          | Automated name/role/value scans across sampled routes.                                                                                  |
| 4.1.3     | Partial evidence          | Download, audio and save statuses use live status messaging; screen-reader announcements need manual testing.                           |

## Manual completion requirements

Evaluate every partial or pending row against the official criterion, across full pages and complete learner processes. Include VoiceOver on iOS, TalkBack on Android, browser zoom and text spacing, authentication, timed drills, audio alternatives, authored video, error recovery and focus visibility in each theme.

Keep this record separate from the implementation checklist. No AAA conformance statement is authorized by the current evidence.
