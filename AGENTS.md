# Coding Agent Instructions — 502 Mobile Game

This file is for the agent implementing the **React Native/Expo 502 mobile app**. Read it **and the referenced specifications** before editing code. These instructions govern implementation workflow; they do not replace the rule specification.

## Mission

Build and verify an original, responsive **Android and iOS** app for exactly **one human versus one AI bot**. Match the reference site's playable 502 rules and outcomes. Include restart/replay and the selected Firebase score-history bonus. Deliver understandable source code, a runnable app, screenshots, gameplay recording, GitHub repository, and viva preparation. The instructor may ask to see `package.json` and explain **every file**.

Do not build Rang, human-versus-human play, online rooms, voice, chat, or the reference site's guide. A concise original **How to Play** screen is in scope. Do not clone the reference UI or use its artwork.

## Read in this order

1. `docs/assignment-scope.md` — assignment, constraints, rubric, and deliverables.
2. `docs/reference-rules.md` — **authoritative game behavior**, evidence labels, rare-case fallbacks, and test scenarios.
3. `docs/game-design.md` — player journey, surfaces, and interaction contracts.
4. `docs/ai-opponent.md` — restricted bot information and strategy.
5. `docs/ui-ux.md` — original mobile design, exact action copy, accessibility, and motion.
6. `docs/architecture.md` — module boundaries, proposed tree, state/version guards, and integration approach.
7. `docs/assets.md` — reusable card design, originality, and asset provenance.
8. `docs/testing.md` — acceptance IDs and evidence requirements.
9. `docs/submission-and-viva.md` — repository, media, demo, rubric, and code walkthrough.
10. `docs/score-history-firebase.md` — **read before implementing the Firebase adapter**; it selects Firestore, anonymous Auth, owner-scoped rules, and pending-save retry semantics.

Use relative links/names when these documents are copied into the project repository. If a file in this list is absent, say which specification is missing and proceed only with work it does not block. If any two documents conflict on game behavior, `docs/reference-rules.md` wins; update the other document after confirming the discrepancy. User instructions and newly observed reference behavior take priority over stale project docs, but record changes and their evidence.

## Nonnegotiable rule fidelity

- A standard 52-card deck, seven cards each, filtered opening discard; an opening 8 is allowed and causes **no** skip.
- A normal play matches effective suit or rank; Jack and 7♥ are wild. An ordinary draw is voluntary and ends the turn even if a card was playable; the drawn card cannot be played immediately.
- A 2 penalty stacks by two; A♠ passes a **fixed five** through another Ace; an 8 can be countered with another 8 or accepted as a **no-draw** skip. Pending effects override ordinary play; Jack/7♥ cannot cancel them.
- A Jack demands a suit before play continues unless it empties the hand. A played 7♥ immediately wins the **round** but remaining hand cards still score. A final 2 or A♠ forces the opponent's draw before scoring with no counteraction.
- Scores are penalties for cards remaining in hand and accumulate across rounds. The player with fewer **previous-round** points starts the next round. **A round winner can lose the match:** the playable reference eliminated a 7♥ winner at 775; follow that live behavior at 502+, despite its written pages and separate score sheet disagreeing.
- Both-cross-502, exact ties, an unavailable normal draw, and a penalty exceeding all physical cards have documented policies in `docs/reference-rules.md`. Label them as project fallbacks where appropriate; do not claim they were observed in live reference play.

Never alter a rule to make a UI, bot move, or demo easier. If a rule remains unclear, investigate the reference and record **WRITTEN / OBSERVED GAME / FALLBACK** evidence; do not invent an unstated reference rule.

## Implementation order

1. **Inspect the workspace and toolchain.** Identify actual project files and any existing code before generating a new Expo app. Select the current stable Expo SDK compatible with the installed Node environment; use TypeScript strict mode and SDK-compatible package installs. Record versions in README.
2. **Implement the plain TypeScript engine first.** Define cards, phases, pending effects, legal actions, transitions, seeded shuffle/recycling, scoring, round/match outcomes, and explicit invalid-action results. Preserve exactly 52 unique cards in hands/piles. Keep the engine independent of React, Firebase, timers, and animation.
3. **Prove the mechanics.** Create deterministic fixtures for the G cases in `docs/testing.md`, especially final-card effects, 7♥ elimination, two-player skip, active suit, round starter, both-cross tie, and draw shortages. Do not wait for random deals to exercise rare conditions.
4. **Add the bot.** Give it only its own hand and public state; choose from the engine's legal-action list. Apply its actions through the same transition. Guard scheduled bot work with match ID, round, and state revision; cancel stale work on restart/leave.
5. **Build the original mobile UI.** Follow `docs/ui-ux.md`. Keep scores, top card, active suit, pending response, human hand, and turn obvious. A 20+ card hand must scroll without tiny overlapping targets. Implement accessible labels, safe areas, large text, reduced motion, and readable persistent results. Motion observes committed events and never decides rules.
6. **Integrate Firebase according to `docs/score-history-firebase.md`.** Use Cloud Firestore, persisted anonymous Auth, the documented path/schema, deployed security rules, and idempotent local outbox. Save only completed matches; core gameplay must work offline. Test a real cloud write and read, not a mock list.
7. **Verify on both platforms and deliver.** Run relevant automated checks, play a full match on Android and iOS, capture actual screenshots/video, inspect `package.json` and every retained file, push the tested commit, and complete the honest rubric/evidence checklist.

Work in small changes. After each meaningful step, state what changed, what command/device check ran, and what remains. Do not report a test, build, Firebase write, iOS run, or screenshot as complete unless it actually happened.

## Boundaries in code

| Area | Owns | Must not own |
| --- | --- | --- |
| Game engine | Legal actions, card movement, turn/phase, effects, scoring, result | UI rendering, navigation, Firebase, animation timing |
| Bot selector | Choice among legal actions from restricted observation | Human hidden cards, deck order, direct state mutation |
| Match controller | Dispatch, bot scheduling, revision guard, completed-result save trigger | Reimplementing legal moves in component handlers |
| Screens/components | Presentation, touch targets, local unconfirmed selection, accessibility | Independent copies of hands/scores or rule decisions |
| History repository | Completed-match save/list/retry and database adapter | Changing in-progress match outcome |

The engine validates all actions even if a card is highlighted or a button is disabled. Repeat taps, stale timers, navigation, background/resume, and animation failures must not produce duplicate moves. Use stable IDs for cards and matches; retries for a completed match reuse the same history record ID.

## Dependency and asset guardrails

- Install only packages used by the finished app and supported by the chosen Expo SDK. Do not include multiple animation packages to satisfy the assignment superficially.
- The user selected **React Native Reanimated** plus its required `react-native-worklets` dependency; the instructor did not mandate an animation website. Install versions compatible with the chosen Expo SDK. Keep a static/reduced-motion path, animate committed events only, and never let animation completion dispatch or gate a rule action.
- The Firebase bonus is **selected** and its design is settled in `docs/score-history-firebase.md`: Cloud Firestore, anonymous Auth, UID-scoped immutable records, and a local pending-save outbox. Actual project setup/deployed rules remain to be implemented. Do not ship permissive `allow read, write: if true` rules or an Admin/service-account key in the client.
- Draw original card faces from data and use original/licensed visual assets. Record external font/animation provenance and license in the actual repository as `docs/assets.md` describes.
- Keep source files few, named by purpose, and explainable. Remove unused Expo starter code and assets. Make a file-purpose list in README after the implementation tree is real.

## Acceptance and reporting

The app is **not done** when it merely renders a table. Completion requires the G/B/U/F checks in `docs/testing.md` to the extent of implemented scope, a playable full match, clear round versus match results, restart/replay, actual Firebase history, and actual Android **and** iOS runs. An unavailable iOS device/build route is a reported gap, never an implied pass. Keep the app runnable before adding polish.

For any changed interpretation of the reference, report: prior claim, new evidence, affected transition/test, and doc update. Preserve the explicit distinction between **observed game behavior** and **project fallback** in code comments, tests, and viva notes. If blocked by a missing decision, finish independent work and report the precise blocker and impact.

Before handoff, give the team: run commands, platform test evidence, test result summary, Firebase project/rules setup without secrets, screenshots/video locations, GitHub commit/URL if actually pushed, and a concise explanation of each project file. Follow `docs/submission-and-viva.md` for the final printed rubric and live demo.
