# Phase 7 keyboard and reflow review

This is a focused local review of the current unshipped Direction B build. It is evidence for selected journeys, not a WCAG 2.2 conformance claim.

## Keyboard journeys

- [Tab trace](keyboard-tab-trace.json) records 30 Tab steps from a fresh page at each of Home, Learn, Practice, Library and Profile at 390 px. No focused control was outside the viewport or hidden. The browser body appears at tab-cycle boundaries. Library search uses a visible focus outline on its containing search bar, so the input itself reports no outline. This trace does not establish focus visibility at 200% zoom.
- [Dialog checks](keyboard-dialogs.json) opened sign-in and onboarding placement with Enter. Focus entered each dialog. Escape closed it and returned focus to the triggering button. Settled open-state scans reported no selected axe findings. An immediate scan during the sign-in entrance animation caught a transient 6.84:1 contrast reading; a settled scan passed. This timing and animation need visual review with real assistive technology.

## Reflow

- [CSS zoom proxy measurements](keyboard-and-zoom.json) use `zoom: 2` at a 640 px browser viewport to expose layout pressure similar to a 320 px effective content width. This is a diagnostic proxy. A later native Edge check used the browser's actual 200% zoom at a 1280 px window.
- The initial pass found squeezed specialist-course names on Home and Learn and truncated Library collection headings. A later screenshot exposed a clipped Home reference action. The course grids now fit columns to their container, Library headings wrap, and the Home action row wraps. [Home before the action-row fix](en-home-csszoom200-before-actions.png) and [Home after](en-home-csszoom200.png) show that specific change.
- After those fixes, the proxy reported no document overflow on six sampled pages and no text-width excess on the Home and Learn course controls or Library headings. The hidden skip link and screen-reader-only headings are excluded from visible clipping findings. A keyboard Tab to Home's reference action initially left it behind the fixed bottom navigation. Its scroll margin now moves the focused control above that navigation. [Before focus clearance](en-home-csszoom200-before-focus-clearance.png) and [focused after](en-home-csszoom200-focused-reference.png) show the result. The focused control measured 405–494 px vertically, above the navigation starting at 714 px.
- The first native Edge 200% check exposed another Home action problem: the two actions shared one row and the fixed navigation covered their lower edge. After rebuilding, the second native Edge 200% check showed the actions stacked. Keyboard Tab reached the Review row with its focus outline fully above the fixed navigation; the reference action was visible above it. A separate 640 px viewport check confirmed the stacked action row and that scrolling the reference action brought its centre into the hit-tested viewport. These observations cover Home only, on one desktop browser and window size.

## Remaining review

Check 200% browser zoom across other destinations and both languages, keyboard use of longer lesson flows, focus appearance and obstruction against every applicable criterion, desktop screen-reader announcements, real-device reflow, and physical input/audio. Review the sign-in entrance transition under normal and reduced motion. Keep the release decision open until the remaining Phase 7 acceptance work is recorded.
