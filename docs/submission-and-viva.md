# 502 Mobile Game — Submission and Viva Plan

**Status:** Preparation checklist; no source repository, screenshots, recording, builds, or passed checks are claimed by this file.  
**Course:** Software for Mobile Devices.  
**Demo dates supplied by the instructor:** **Tuesday, 1 December 2026** and **Thursday, 3 December 2026**, in class, by roll number. Confirm the group's assigned date/slot through the course announcement.  
**Team size:** One or two students. Fill in actual names, registration numbers, and repository URL before submission.

## 1. What must be handed in

| Deliverable | Definition of done | Evidence to keep |
| --- | --- | --- |
| Complete React Native/Expo source | All app source, configuration, assets, lockfile, Firebase rules/config instructions, and tests needed to reproduce the demonstrated version. No critical file exists only on a teammate's laptop. | Fresh clone/install/run performed using README steps and the submitted commit. |
| GitHub repository | Actual project pushed to the correct repository; URL submitted to Google Classroom/GCR as directed. | Open the URL in a signed-out browser or with the instructor's access level; verify final commit and README. |
| App screenshots | Captures of the **implemented app**, including Home, active table, a special-card/penalty state, round or match result, and Firebase History if bonus is claimed. | Original image files and the app/build version used. Do not present design mockups as app screenshots. |
| Gameplay screen recording | Real app showing start, human action, bot response, at least one special rule, score/result, and restart/replay; show History plus actual saved record for bonus. | Video plays fully, text is legible, no cuts that misrepresent an outcome. |
| Running app at viva | Prepared device/emulator launches and completes a playable path without unexpected errors. | Rehearsal on the same build/device/network setup shortly before demo. Instructor brief says **no marks if the app is not running**. |
| Printed, filled rubric | Hard copy with selected game `502`, student details, GitHub URL status, and honest self-assessment. | Physical printed sheet brought to class; instructor marks and signature left for instructor. |

If two people work on the project, both should understand the **entire** codebase and rules, not just their own files. The assignment specifically asks each student to open and understand the purpose/functionality of every file. Document the role of each retained source and config file in README; remove unused scaffold code rather than memorizing irrelevant files.

## 2. Repository and README checklist

The final README should include the actual game name and reference, the one-human/one-bot mode, Android/iOS support **as actually verified**, major rules, how to install dependencies and start Expo, required Node/Expo versions, Firebase setup and rules deployment, how to run tests, known limitations, asset credits, demo screenshots, and the responsibility of each top-level folder/source file. Include a short dependency table explaining why each non-template package is in `package.json`, particularly animation and Firebase.

Before pushing, verify:

- The repository contains `package.json` and lockfile; commands work from a fresh clone with an appropriate Node version. Use `npx expo install --check` or the current Expo compatibility command for the selected SDK, plus TypeScript and relevant test commands.
- Build configuration, app icon/splash assets, Firebase client configuration instructions, and deployed database rules correspond to the demonstrated project. Firebase web client config may be public; **service-account credentials, private keys, personal tokens, and signing secrets do not belong in Git**.
- No accidental `node_modules`, temporary build output, real private `.env` secrets, or unused starter screens/assets are committed. Provide `.env.example` only for values the student must set.
- The final GitHub commit is the one tested and recorded. Open the repository URL and inspect `package.json` during rehearsal because the instructor may ask to see it live.
- The project is not represented as having iOS verification merely because an Android or web run succeeded. State the actual iOS test device/simulator and build method, or mark iOS execution pending honestly.

Do not publish a repository URL placeholder in the rubric. The exact URL, members, package versions, and test commands become facts only when the project exists.

## 3. Practical demo sequence

Aim for a short, repeatable path that can be completed even if a random deal does not immediately show every special card.

1. **Launch:** Show Home, `Play vs Bot`, original mobile design, and a fresh seven-card deal. Identify human, bot, top discard, active suit, scores, and draw action.
2. **Normal play:** Tap a suit/rank match or draw one. Explain that drawing ends the turn even when a playable card exists; the drawn card cannot be played immediately.
3. **Special effect:** If a Jack, 2, A♠, 8, or 7♥ occurs, narrate the actual action and its response. A captured recording or prepared **development-only** seeded fixture can demonstrate hard-to-reach cases, labeled accurately. The live app must still use ordinary shuffled play.
4. **Results:** Show a round result with both `+ round points` and cumulative totals. Explain who starts the next round. Show final match result and **Play again**; use a prior honest recording if the live match has not reached 502 in the available demo time.
5. **Bonus:** Open History, show a previously completed result stored in Firebase and visible after reopening. If network fails, show truthful save/retry behavior; do not call local mock data “Firebase history.”
6. **Code:** Open `package.json`, the rule transition/score function, bot selector, and Firebase history adapter/rules. Explain each file's purpose and how a button reaches a validated state transition.

Record a second, shorter backup video that begins from a known working build if the complete live match takes too long. A video supplements the required running app; it does not substitute for it. Save media locally and in the actual submission location required by the instructor.

## 4. Rubric mapping and honest self-assessment

| Rubric line | Max | What to show | Self-score rule |
| --- | ---: | --- | --- |
| Game rules and logic | 25 | Full rules, special responses, scoring, elimination, match flow; `reference-rules.md` and G tests. | Deduct for missing or wrong mechanics; do not count a written rule as implemented. |
| UI/UX design | 20 | Original card room design, clear turn/action, responsive hand, accessible labels, readable results. | Assess real device UI, not sketches. |
| React Native implementation | 15 | React Native components, Expo project, styling/layout/navigation, Android/iOS runs. | State actual platform evidence. |
| Game logic and state management | 15 | One engine for human and bot, phase/penalty transitions, restart, invalid taps, conservation. | Show code path and test evidence. |
| Error handling and stability | 5 | Fresh launch, invalid actions, bot scheduling, empty piles, network error, no crash. | A running demo is the first gate. |
| Viva and code understanding | 20 | Explain how to play, purpose of every file, key functions, dependency reasons, design tradeoffs. | Each student must be ready individually. |
| Firebase score history bonus | +10 | Actual Firebase write/read, History list, deployed access rules, retry. | Claim only if fully implemented and demonstrated. |

The core rubric totals **100**, with **up to 10 bonus**. Fill the self-assessment column before the instructor's evaluation; leave instructor marks and comments for the instructor. False evaluation on the form can lead to negative marking per the supplied brief.

## 5. Rules to explain without hesitation

| Likely question | Short precise answer |
| --- | --- |
| What is 502? | A multi-round two-player shedding game. Scores are **penalty points left in hand**; lower is better. A round win and a match win are different. |
| What starts a round? | Shuffle 52 cards without jokers, deal seven each, reveal a filtered opening card. The human starts round one; later the player with fewer points in the previous round starts. |
| What can I play? | Normally match the active suit or the top card's rank. Jack and 7♥ are wild on normal turns. A player may instead draw one and end the turn. |
| What does a 2 do? | Makes the next player draw two or pass with **any 2**; stacked amount increases 2, 4, 6, 8. Drawing the penalty ends that turn. |
| What does A♠ do? | Five-card penalty. Another Ace passes it; it stays **five**, not ten. Other Aces are ordinary cards outside this response. |
| What does an 8 do in two-player mode? | Target may answer with any 8 or accept a skip; accepting draws **zero** cards, and the last 8 player gets the next normal turn. |
| What does Jack do? | It can be played wild; its player calls a suit. The active suit is that call, not necessarily the Jack's printed suit. A final Jack ends the round without a call. |
| Why can 7♥ be dangerous? | It wins the round immediately, but the player's other cards still score. The **playable reference AI game** eliminated a 7♥ round winner whose cumulative total reached 775; our implementation follows that observed game behavior. Its written rules and separate score sheet disagree, so we record the conflict. |
| How is a final 2 or A♠ scored? | The opponent draws the mandatory penalty **without a counter**, then both hands are scored. |
| How many points is A♠ + J♦ + 4♣ in hand? | 100 + 30 + 5 = **135**. A 7♥ left in hand also costs 100. |
| What if both cross 502? | The written rule awards the match to the lower final cumulative total. An exact tie uses the round winner as our documented fallback; that rare live outcome was not observed. |
| What if the deck runs out? | Recycle older discards while keeping the top visible. If none exist, the engine enforces the legal-play/pass fallback. If a penalty exceeds all drawable physical cards, draw what exists once and clear the shortfall; this is a project fallback, not an observed reference outcome. |

## 6. Architecture and code questions

| Likely question | What the student should demonstrate in code |
| --- | --- |
| Why a rules engine instead of deciding moves in a screen? | One typed `legalActions` and `applyAction` path validates human and bot actions and can be tested with known decks; UI only displays state/events. |
| Is the bot really AI? | It is a local rule-based agent with a deterministic heuristic, using only its hand and public information. It chooses from engine-legal moves; no network, LLM, or hidden human cards. |
| How do you prevent cheating? | Bot input is a restricted observation; human hand identities and draw order are excluded. Test two full states with the same public/bot view. |
| How do you avoid double plays? | Domain validation plus a match/round/revision guard for scheduled bot actions. React rerenders and animations cannot commit a second move. |
| How do you avoid losing or duplicating cards? | Each of 52 unique IDs occupies exactly one hand/pile at a time; every move/recycle updates those locations once; tests assert the invariant. |
| How are scores calculated? | On a round finish, apply any required final-card draw, sum remaining cards by category, add to cumulative totals once, then resolve 502. |
| What is the role of Firebase? | Only completed match history is saved and listed. It never decides gameplay. Explain the selected database, path, identity, security rules, retry and idempotent record ID from the actual implementation. |
| Why this animation package? | Explain Reanimated and its required `react-native-worklets` dependency in `package.json`; demonstrate a committed card traveling to discard, Expo compatibility, and reduced-motion fallback. |
| What if the network fails? | Core match and local result continue; save status says pending/failed, retry uses the same logical match ID, and History does not falsely claim cloud success. |
| What does each file do? | Open every file retained in the repo. State its inputs/outputs and connection to another file; include tests, app config, theme, Firebase rules, and assets. |

Use the **actual code** to answer these in the viva. If the implementation differs from `architecture.md`, update docs and practice the real path. Avoid memorizing function names or behavior that the project does not contain.

## 7. Dry-run and day-of checklist

### Before the first presentation date

- Confirm the group's roll-number order, room, and assigned date from the instructor. Plan to arrive with the printed rubric and a charged device.
- From the final GitHub commit, install and launch the app using README commands. Run the relevant tests and perform a full human-versus-bot match on the intended demo device.
- Run an iOS session on a real iPhone or simulator and an Android session on device/emulator; write down exact evidence. An Android-only run does not prove iOS support.
- Verify Firebase project access, deployed rules, online save/read, and a history row that will still be visible during the demo. Check an offline failure path separately.
- Open screenshots and screen recording from the submission folder and confirm they match the final build and are readable without editing tricks.
- Print and fill the correct rubric. Rehearse showing `package.json` and opening **every** repository file with a one-sentence purpose.

### In class

- Launch the app before your turn if permitted; confirm the device has battery, appropriate network, and the exact build/Expo runtime needed. Have the project, GitHub URL, rubric, screenshots, and video immediately accessible.
- State clearly that the app is **502, one human versus one bot**, with an original mobile UI. Show real play first, then evidence for rare branches and Firebase bonus.
- If a live random draw does not reach a rare special or 502 within the slot, explain the rule using the tested code/fixture or an honest gameplay recording. Do not manufacture a screenshot or claim an unrun case passed.
- Hand over the filled hard-copy rubric as directed. Leave the instructor's marks/signature fields untouched.

## 8. Final status template

Fill this only after implementation; keep unknowns as `PENDING` rather than assuming success.

| Item | Status | Evidence location |
| --- | --- | --- |
| GitHub URL and final commit | Private repository created; final push/hash in handoff | [Maryam-amjad4/502-mobile-game](https://github.com/Maryam-amjad4/502-mobile-game); `git rev-parse HEAD` |
| Android launch/full match | PENDING; no device or AVD available | Android bundle export passed; this is not a device run |
| iOS launch/full match | PENDING; no simulator/phone available | iOS bundle export passed; this is not a device run |
| Engine and bot tests | PASS: 15 pure tests, 100 complete simulations / 33,874 actions | `npm test`, plus strict types and Expo compatibility pass |
| Firebase real save/read/rules | Real project/save/read/deployment PENDING; local security test PASS | No authenticated Firebase account/config; Java 21 emulator denies unauthorized/invalid changes |
| Screenshots and recording | Browser-only captures exist; native course media PENDING | [Evidence inventory](implementation-status.md#captured-browser-evidence) |
| Printed rubric | PENDING | Physical copy |
| Every file reviewed by each student | PENDING | File-purpose checklist |

## Research basis

- [Expo Build](https://docs.expo.dev/build/introduction/) and [Android APK builds](https://docs.expo.dev/build-reference/apk/) describe practical demo build routes.
- [GitHub repository best practices](https://docs.github.com/en/repositories/creating-and-managing-repositories/best-practices-for-repositories) supports a useful README and safe repository hygiene.

The assignment text supplied by the user is the authority for marks, deliverables, and presentation dates. Expo and GitHub documentation inform the implementation/submission workflow; current build rules must be checked when the project exists.
