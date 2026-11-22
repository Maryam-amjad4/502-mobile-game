# 502 Mobile Game — Assignment Scope

**Status:** Scope baseline with recorded project decisions; no app implementation is claimed here.  
**Course:** Software for Mobile Devices — React Native mobile app project  
**Reference:** [SuitSaga Arena 502](https://502-game.vercel.app/) and its [502 rules](https://502-game.vercel.app/rules)  
**Selected mode:** One human player versus one computer opponent  
**Presentation dates supplied by instructor:** Tuesday, 1 December 2026, and Thursday, 3 December 2026, in class, in roll-number order.

## 1. Objective and boundary

Build a mobile application for **Android and iOS** in **React Native with Expo** that plays the reference site's **502** card game. Implement only a **two-player match: one human and one AI bot**. The reference website's Rang game, rooms, human-versus-human play, voice, chat, and website guide are outside scope. Create an original mobile interface rather than copying the website's visual design.

The reference's rules and outcomes are the behavioral authority. This document records the assignment and project boundary; `reference-rules.md` will specify every rule, edge case, and observation needed by the implementation. If a behavior is unclear, mark it **UNVERIFIED** and resolve it by checking the reference before coding that behavior. Do not silently choose a house rule.

## 2. Required player experience

1. Launch the app and start a 502 match against exactly one AI opponent.
2. See the information needed to play: whose turn it is, the human's hand, the visible discard, the draw pile/action, the active suit when a Jack changes it, card counts, and both running scores.
3. Make legal choices using touch controls; receive an understandable explanation when an action is unavailable.
4. See each special-card effect, the result of each round, score additions, and the final match result.
5. Continue into another round when the match is not over; restart or replay a completed match.

The AI must use legal moves and follow the same game rules as the human. A sophisticated or unbeatable strategy is **not** an assignment requirement. The game must stay usable on a phone screen, without relying on website-style side panels.

## 3. Rule fidelity checklist

The implementation must reproduce the reference behavior for:

- A 52-card deck without jokers; seven cards dealt to each active player; neutral opening discard.
- Legal moves: matching suit or value, voluntary draw, and the rule that a drawn card cannot be played on that same turn.
- Special cards: 2 stacks and draws; Ace of Spades five-card penalty and Ace responses; 8 skip and 8 response; Jack as wild with suit choice; 7 of Hearts as an immediate round winner.
- Priority of pending penalties over ordinary play; behavior in the exact two-player mode.
- Ending a round by emptying a hand or playing 7 of Hearts, including scoring remaining cards and resolving a final-card penalty before scoring.
- Recycling the discard pile when the draw pile is exhausted.
- Carrying scores across rounds, elimination at the 502 threshold, and the playable reference's match-ending behavior. The live AI game eliminated a 7♥ round winner at 775 points, even though its written rules and separate score sheet describe winner protection. Follow the **playable game** for this assignment and keep the discrepancy documented in `reference-rules.md`.

These are topics to specify precisely in `reference-rules.md`, **not** a replacement for that specification. In particular, a win at the end of one round must not be mistaken for winning the whole match. Source: [reference rules](https://502-game.vercel.app/rules).

## 4. Original UI and UX requirements

- Make the current state and next valid action immediately apparent. Use concise labels such as “Your turn”, “Draw 4”, and “Choose a suit”.
- Use a distinct, visually engaging mobile style with catchy but controlled accent colors; keep cards, scores, and actions legible.
- Make card taps and primary controls comfortably sized and separated. Do not communicate legal moves or outcomes through color alone.
- Give immediate feedback for a played card, a draw, an AI turn, a penalty, and round/match completion. Animations must clarify transitions and must not delay or obscure gameplay.
- Support different phone sizes, safe areas, and accessibility labels. A short optional rules/help view may teach this app's game; it must not implement the website's guide.
- The visual design may change the presentation, but it may not change legal moves, timing/order of effects, scoring, or win/loss conditions.

The instructor did not mandate a specific animation website. The project uses **React Native Reanimated** for original card and game feedback; animation remains cosmetic and respects reduced motion.

## 5. Technical and stability requirements

- React Native/Expo project, with an inspectable `package.json` and a runnable demonstration build or development setup.
- Separate game rules/state transitions from screen rendering so the same logic governs both players and can be verified independently.
- Handle invalid taps, repeated taps during a transition, missing/empty draw piles, bot turns, pending effects, and round/match boundaries without crashes or inconsistent state.
- Provide a restart/replay path. Distinguish starting a new round from resetting the entire match.
- Keep dependencies necessary and explainable. The team must understand the purpose of every source file and any added animation package.
- Do not claim a feature works merely because its UI renders: verify rules and transitions with actual play and appropriate checks.

Implementation libraries, exact folder layout, state persistence, and animations are decisions for `architecture.md` after checking current Expo compatibility. No specific package is mandated by this scope document.

## 6. Firebase score history — selected bonus requirement

The instructor offers **up to 10 bonus marks** for storing game score history in **Firebase Realtime Database or Cloud Firestore**, with a history screen showing results and scores of past games. **The group has chosen to implement this bonus.** `score-history-firebase.md` now selects Cloud Firestore, anonymous Auth, owner-scoped rules, and a pending-save outbox. An offline-only local history would not satisfy the specified Firebase bonus.

Build and verify the core game first, then integrate Firebase and verify that a completed game's result is saved and displayed on the history screen. Expo's Firebase JS SDK supports Firestore on Android and iOS without requiring custom native code for this service: [Expo Firebase guide](https://docs.expo.dev/guides/using-firebase/). Durable Firestore offline persistence is not supported by the JS SDK in React Native; the dedicated spec covers pending saves separately.

**Decision made:** Cloud Firestore with persisted anonymous Auth. Actual Firebase project, deployed rules, and device verification remain to be completed during implementation.

## 7. Deliverables and demo

| Required item | Completion evidence |
| --- | --- |
| Complete source | All project files needed to install and run; no uncommitted essential code. |
| GitHub repository | Repository URL submitted to GCR; repository contains the complete project and setup instructions. |
| App screenshots | Screens showing actual gameplay and key results, captured from the developed app. |
| Gameplay screen recording | Demonstrates starting, legal play, special effects, round result, score progression, and replay or final result. |
| Running app at viva | App launches and plays on the presentation day; a broken app receives no marks per brief. |
| Printed, filled rubric | Both student details if applicable, selected game, submitted URL status, honest self-assessment, and hard copy for the instructor. |
| Code understanding | Student(s) can explain gameplay, every project file's purpose, state transitions, AI decision path, dependencies, and error handling. |

The group may have **one or two students**. Late or missed demos carry negative marks per the supplied brief.

## 8. Rubric traceability

| Criterion | Points | Evidence we must prepare |
| --- | ---: | --- |
| Game rules and logic | 25 | Rule matrix, complete match, scoring examples, special-card and end-condition demonstrations. |
| UI/UX design | 20 | Original layouts, readable controls, responsive screens, clear feedback, consistent visual design. |
| React Native implementation | 15 | Native components, layout and styling, appropriate Expo integration, package explanation. |
| Game logic and state management | 15 | Legal transitions, turns, scores, replay, penalty handling, edge cases. |
| Error handling and stability | 5 | Repeatable launch and play; invalid actions handled safely. |
| Viva and code understanding | 20 | File-by-file walkthrough and ability to explain rules, architecture, and important functions. |
| Optional Firebase history | +10 | Database records plus a working history screen showing prior results and scores. |

Core total: **100 marks**, with **up to 10 bonus**. Self-assessment must reflect what was actually implemented and verified.

## 9. Scope and evidence guardrails for the coding agent

1. Treat `reference-rules.md` as the sole implementation specification for game behavior once verified. Never simplify a rule to make coding easier without an explicit project decision.
2. Implement only human-versus-AI 502. Do not add Rang, multiplayer rooms, chat, voice, or website guide features.
3. Treat UI as original design work; do not clone the reference layout, art, or styling.
4. Keep bot strategy separate from legal-move enforcement. The bot cannot see the human's hidden cards to choose its move.
5. Track whether each behavior is specified, implemented, and tested. Report what remains unverified instead of asserting completion.
6. Prioritize a complete, stable core match before Firebase integration or cosmetic polish; the selected bonus remains part of the final delivery target.
7. Update the relevant documentation when a verified reference behavior or agreed project decision changes.

## 10. Decisions, working assumptions, and pending inputs

| Topic | Current position | When it must be resolved |
| --- | --- | --- |
| Game and players | **Decided:** 502, one human versus one AI, no human-versus-human or Rang. | Settled. |
| Platform | **Decided:** Android **and** iOS. Build and test both; do not claim iOS support based only on Android tests. | Settled. |
| Animation resource | **Decided:** React Native Reanimated and its required `react-native-worklets` dependency; no instructor-mandated animation website. | Verify SDK-compatible versions and Android/iOS behavior during implementation. |
| Firebase bonus | **Decided:** implement Cloud Firestore score history and a history screen after core gameplay is stable; anonymous UID and access policy are in `score-history-firebase.md`. | Configure, deploy, and verify during implementation. |
| Names and repository URL | **Administrative placeholders:** add actual group member details and final GitHub URL when known. | Before final README, rubric, and submission. |
| Ambiguous reference behavior | Reference-game observations and explicitly labeled fallbacks are documented in `reference-rules.md`; implement from its current version. | Recheck if the reference changes or a test exposes a discrepancy. |

The animation package decision is settled. Implementation still requires the actual Expo/Firebase setup, Android and iOS testing, and submission details.
