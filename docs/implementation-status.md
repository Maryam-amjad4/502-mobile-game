# Implementation and evidence log

Date: 22 November 2026. This records executed checks separately from source-level features. The original acceptance matrix remains in [testing.md](testing.md).

## Implemented source

- Pure engine: stable 52-card IDs; seeded shuffle and opening filter; legal actions and explicit rejection; normal draws; pending 2/Ace/8 responses; Jack suit phase; final effects; 7♥; scoring; round starter; 502 resolution and documented shortage/tie policies.
- Restricted deterministic bot, state revision guards, focus/background timer cancellation, restart/leave confirmation and replay.
- Original midnight table, horizontally scrolling nonoverlapping hand, named suits, persistent results, score breakdown, Home/Rules/History, accessible labels and reduced-motion Reanimated path.
- Firestore anonymous Auth adapter, owner-scoped immutable rules, local outbox before network save, frozen IDs/timestamps, UID binding, serialized retry and truthful pending/server distinctions.

## Executed checks

| Check | Actual result |
| --- | --- |
| Toolchain | Windows, Node 24.18.0, npm 11.16.0, Git 2.54.0; system Java 17 unchanged. Portable Java 21.0.13.1 used for local emulator tests. |
| Expo version | npm registry reports stable Expo 58.0.26, compatible with installed Node. |
| Pure tests | `npm test`: **15 passed, 0 failed**. Includes 100 complete simulated matches / 33,874 committed actions; invariant/legal membership checked at every action. |
| Strict types | `npm run typecheck`: **pass**, using Expo-compatible TypeScript 6.0.3. |
| Expo dependency compatibility | `npx expo install --check`: **Dependencies are up to date**. |
| Platform bundles | `npx expo export --platform all`: **pass**, Android and iOS Hermes bundles plus web output. This is not a signed native build/device launch. |
| Local Firestore security | `npm run test:rules` with Java 21: **1 test passed**, covering owner get/list/create, identical update, changed update/delete denial, foreign/unauthenticated denial and invalid schema denial. Expected denied requests appear in emulator logs. |
| Browser UI | Full-match test: **1 passed (2.9 minutes)**, installed headless Microsoft Edge, 390×844 viewport plus a 320×640 primary-action visibility assertion. Final recorded random match: **6 rounds, 89 human UI moves, 6 suit calls, 13 penalty/skip choices**; actual final scores You 555 / Bot 290, Bot won. Replay, zeroed fresh scores, missing-config status and pending-history reload passed. No page errors. |
| Focused browser lifecycle | `npm run test:web -- --grep 'reduced motion'`: **1 passed (12.8 seconds)**. Emulated reduced motion, rapid double draw adds exactly one card, bot pauses on Rules and resumes on return. This does not verify native TalkBack/VoiceOver or OS background/resume. |
| Android access | Android SDK adb ran: no attached devices. Emulator `-list-avds` returned no configured AVDs. **No Android runtime run.** |
| iOS access | Windows host; no iPhone or simulator made available. **No iOS runtime run.** |
| Firebase | No project client configuration supplied. Console requires Google sign-in; CLI reports no authorized accounts. **No real cloud write/read or deployment.** |
| GitHub | Local Git initialized; private repository created at [Maryam-amjad4/502-mobile-game](https://github.com/Maryam-amjad4/502-mobile-game). Final push status is recorded in README/handoff. Instructor needs access to this private repository. |
| Icon | PNG generated from original geometry and visually inspected; launcher mask preview pending. |
| Clean GitHub clone | Fresh temporary clone of pushed app commit `287c6e621fbfec6320750a4a8ae164d45271f89f`: **`npm ci`, all 15 tests and strict types pass**. Its separate Expo server launched on port 8082; headless Edge verified Home → new seven-card match → Draw 1 adds one card, with no page errors. Temporary validation server then stopped. |
| Recording playback | Final saved WebM played to completion in headless Edge: **171.36 seconds**, 368×800 video, `ended: true`, no media error. |
| Dependency audit | Patched transitive gRPC using a same-major override; security emulator passes with it. Latest `npm audit --omit=dev`: **3 moderate, 0 high/critical**, originating from Expo fingerprint/minimatch tooling. Full install audit reports 16 moderate. Automatic proposed Expo 52 downgrade was not applied to SDK 58. |

A simulated match and a browser clickthrough are not native device playthroughs. Local outbox test doubles and emulator writes are not real cloud Firebase bonus evidence. The first browser run completed a match but its test failed on an ambiguous text selector; after fixing that selector, recording prerequisites and restarting Metro after dependency changes, the complete browser test passed. Final review also fixed the Jack caller label persisting across voluntary draws; its regression test and recaptured UI match pass. No gameplay interpretation changed.

## Acceptance coverage and limitations

G01–G23 have deterministic assertion groups, and G24 has seeded simulation. B01–B06 cover observation, choice and legality. B07 version rejection and the B08 skip-return sequence are tested; **actual native route/lifecycle timer behavior remains pending**. Do not promote guard-unit assertions to lifecycle/device passes. Local outbox recreation/retry/UID tests use in-memory storage; the browser also verifies its actual AsyncStorage adapter retains pending metadata over page reload. Native AsyncStorage restart and Auth restoration still need device checks.

Browser Home/table/results, invalid move, ordinary/special play, suit confirmation, replay and pending-history UI are exercised. U01–U10 **native** checks, TalkBack/VoiceOver, 20+ cards on phones, large text, reduced motion, hardware Back and real offline native behavior still need evidence. F01–F08 real-project checks require credentials and native access; emulator assertions alone cannot prove deployment.

## Captured browser evidence

All media below shows the implemented app in headless Edge, **automated through visible human controls**, with an ordinary shuffled deck. It is browser-only backup evidence, not Android/iOS screenshots or a human device recording. Screenshot capture waits for cosmetic animation to settle.

| File | Actual content |
| --- | --- |
| [web-home.png](evidence/web-home.png) | Original Home and start/help/history actions. |
| [web-table.png](evidence/web-table.png) | Round-one table, active suit, zero scores, seven-card hand and draw action. |
| [web-suit.png](evidence/web-suit.png) | Human Jack suit dialog with labeled choices. |
| [web-effect.png](evidence/web-effect.png) | Actual pending special-card response encountered during the match. |
| [web-round.png](evidence/web-round.png) | Persistent round result and score breakdown. |
| [web-match.png](evidence/web-match.png) | Final Bot match victory, You 555 / Bot 290, and truthful unsaved state. |
| [web-history-pending.png](evidence/web-history-pending.png) | One locally pending result and explicit missing-Firebase configuration message; no cloud row claimed. |
| [web-gameplay.webm](evidence/web-gameplay.webm) | Continuous recorded browser clickthrough, including real match, result, replay and pending-history reload checks. |

## Submission checklist (honest status)

| Deliverable / rubric area | Status / next evidence |
| --- | --- |
| Rules 25 / state 15 | Automated mechanics and browser full match pass; native human full-match demonstration still required. |
| UI/UX 20 / React Native 15 | Source implemented; Android and iOS launches/layout/accessibility/full match pending. |
| Stability 5 | Automated invalid actions/invariants/outbox checks pass; native interruption/offline/repeat-tap verification pending. |
| Viva 20 | README has file/dependency walkthrough; each student's rehearsal still required. |
| Firebase +10 | Adapter/outbox implemented and local client security rules pass; bonus **not claimed** before deployed project/write/read evidence. |
| Screenshots and recording | Browser captures above exist; native screenshots/video and real cloud History evidence remain pending. |
| GitHub/GCR | Private repository exists; final source push and hash are in handoff. Grant instructor access and submit URL to GCR. |
| Printed rubric | Need student names/registration numbers, actual URL, honest self-scores and physical print. |

No gameplay interpretation changed during implementation. Observed elimination of a 7♥ winner remains distinct from written both-cross behavior and project tie/draw-shortage fallbacks.
