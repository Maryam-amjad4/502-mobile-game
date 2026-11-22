# 502 Mobile Game — Test and Verification Plan

**Status:** Acceptance plan with executed implementation results in [implementation-status.md](implementation-status.md). Expectations below are **not** independently claims of passing tests.  
**Rule oracle:** [`reference-rules.md`](reference-rules.md), including observed playable-game behavior and labeled fallbacks.  
**Other contracts:** [`ai-opponent.md`](ai-opponent.md), [`ui-ux.md`](ui-ux.md), [`architecture.md`](architecture.md), and [`score-history-firebase.md`](score-history-firebase.md).  
**Priority:** A running Android/iOS game with correct rules takes precedence over cosmetic tests or extra features.

## 1. Verification method

Use small, deterministic engine fixtures with known hands, deck order, discard, scores, actor, and pending effect. A test should assert **legal actions, resulting hands and piles, next actor/phase, round points, cumulative totals, winner, and card conservation**, as applicable. Random deals are for general playtesting, not proof of a rare rule. Use a fixed seed for integration replay and fresh randomness in ordinary play.

Keep engine tests in plain TypeScript and run them with the test runner compatible with the chosen Expo SDK (Expo documents `jest-expo`). Use React Native Testing Library for a few user-visible action/state checks, then verify actual touches, safe areas, and accessibility on both operating systems. Firebase rules tests belong in the Local Emulator Suite once the database product and identity model are chosen. Do not take a snapshot of every screen merely to mirror component markup.

Each test ID below is a scenario to implement **only when the corresponding feature exists**. Maintain a simple evidence log with `ID | automated/manual | device or fixture | result | commit | notes`. A `PASS` requires a real executed assertion or observed device run, not a written expectation. A failed or blocked test remains visible until corrected or honestly reported.

## 2. Engine rules matrix

| ID | Constructed situation/action | Required assertion |
| --- | --- | --- |
| G01 | Initialize with 52 unique cards, deal one round. | Seven per player, one opening discard, 37 in draw pile; all 52 IDs occur exactly once. Human starts first round. |
| G02 | Opening candidate is any 2, Ace, Jack, or 7♥; separate fixture opens with 8♦. | Disallowed candidate moves to bottom and reveal continues. Opening 8♦ remains top with **no** pending skip. |
| G03 | Normal top 9♣; human holds 4♣, 9♦, unrelated 4♦, Jack, 7♥. | Suit and rank matches plus two wilds are legal; 4♦ is rejected without mutation. A 2 or 8 of unrelated suit is not automatically legal. |
| G04 | Human has a playable card but chooses Draw 1. | Exactly one card moves to hand; turn passes; drawn card cannot be played in the same turn. Scores unchanged. |
| G05 | Human taps on bot turn, taps a card no longer held, or repeats a committed action. | State and card locations remain valid; no second draw/play or turn advance; return useful rejection. |
| G06 | Human plays Jack on an unrelated top and selects Diamonds. | No bot action before suit confirmation; Jack remains physical top; effective suit is Diamonds. A following diamond, Jack, or 7♥ is permitted as specified; unrelated ordinary suit is rejected. |
| G07 | Human plays a final Jack. | Hand empties; round ends immediately without suit-selection or extra turn. |
| G08 | Legal 2, then any 2 as response, then penalty acceptance. | Amount becomes 4; accepting player draws 4 once and ends turn. Normal draw and unrelated cards are unavailable while pending. |
| G09 | A♠ followed by another Ace, then acceptance. | Penalty remains **5**, never 10; any Ace may respond regardless of suit; accepting draws 5 and ends turn. |
| G10 | 8 played; target has 8 and responds; subsequent target accepts skip. | Counter passes skip to other seat; accepting adds **zero** cards and next normal turn belongs to player who played the last 8. |
| G11 | Target holds an 8 but chooses Accept skip. | This legal choice still adds zero cards; it is not auto-forced to counter. |
| G12 | Pending 2, Ace, and skip in separate fixtures; player holds Jack and 7♥. | These wilds cannot bypass any pending effect; illegal tap leaves state unchanged. |
| G13 | Final card is 2 or A♠. | Opponent draws full applicable penalty **without countering**, then hands score. No intermediate opponent turn; a final 2 is +2, a final A♠ is +5. |
| G14 | Final card is 8. | Round ends by empty hand; no skip response or bot turn after the result. |
| G15 | 7♥ played with two other cards still held. | 7♥ leaves hand, round ends instantly, player is round winner, remaining two cards count; no opponent response. |
| G16 | Score each category and sample hand A♠ + J♦ + 4♣. | 7♥/A♠ = 100, 2/8/J = 30, other Aces = 20, 10/Q/K = 10, others = 5; sample is **135**. Scores update once at round end only. |
| G17 | Round points are human 160, bot 35, both totals remain under 502 after a human 7♥ win. | Bot starts next round despite human round victory. A tied round score uses prior round winner as the documented fallback. |
| G18 | Human wins with 7♥ but own final cumulative is 775; bot final cumulative 280. | Human is eliminated and **bot wins match**, reproducing the live AI game rather than the written score-sheet protection rule. |
| G19 | Exactly one player reaches 502; separate fixture both reach it with unequal totals; separate fixture both equal. | Remaining player wins in first case; lower final cumulative wins in second; round winner wins exact-total tie as labeled project fallback. |
| G20 | Draw pile empties with older discards present. | Top discard stays fixed, only older discards shuffle into draw; card IDs conserved. |
| G21 | No draw cards and only one discard top; current player has legal play. Separate fixture has none. | Draw unavailable when a legal play exists. Otherwise turn passes without card/score change; other player has a legal play by the documented deck invariant. |
| G22 | A pending penalty requests more cards than draw pile plus older discards can provide. | Recycle older discards at most once, draw every available physical card once, preserve top discard, clear remainder, and end turn. If final-card effect, score after partial draw. Report requested versus actual draw; **fallback, not observed reference behavior**. |
| G23 | Next round then Restart match from active game. | Next round preserves cumulative totals and changes starter appropriately. Restart gets fresh round one, zero totals, no old pending effect, new match ID. |
| G24 | Long controlled action sequence with multiple recycles and specials. | After every accepted transition, exactly 52 unique card IDs, no negative pile length, valid actor/phase, no score change before finalization, and legal next-action set. |

For G22, use a reachable constructed deck distribution. Example: all 37 initial draw cards have moved into hands through voluntary draws, leaving only the initial discard outside the hands. A matching 2 is played from hand, so the old opening discard can supply only **one** card toward the two-card penalty. The fallback draws that card once and clears the remaining one. Never fabricate a second card or repeatedly reshuffle the same one.

## 3. Bot and scheduling matrix

| ID | Situation | Required assertion |
| --- | --- | --- |
| B01 | Same bot observation and legal list twice. | Same action and Jack suit choice both times. |
| B02 | Two full states differ only in human hidden hand or draw order. | Restricted bot observation and selected action are identical. |
| B03 | Bot faces 2, A♠, or 8 and holds the legal response rank. | Responds with 2, Ace, or 8 according to `ai-opponent.md`; otherwise takes penalty/accepts skip. |
| B04 | Bot holds a final playable card, or 7♥ under the policy threshold. | Finishes round; engine, not policy, computes scores and match outcome. |
| B05 | Bot holds risky early 7♥ and another legal card, or only risky 7♥. | Uses ranked alternative, or voluntarily draws if 7♥ is the only playable card and drawing is available. |
| B06 | Batch of seeded valid states covering normal and pending phases. | Every bot return is a member of engine-provided `legalActions`; bot never reads full state. |
| B07 | Bot task scheduled; restart or leave occurs before dispatch. | Old task cannot alter new/abandoned match; no double move after rerender or resume. |
| B08 | Bot plays 8, human accepts skip; next actor is bot. | One new bot decision from new revision; no recursive render loop or duplicate action. |

The numerical heuristic is a **project tactic**, not a fidelity check against the reference bot's unseen decision process. A strategic loss to the human is not a test failure. Illegal moves, hidden-information access, or a stuck turn are failures.

## 4. UI, accessibility, and resilience matrix

| ID | Manual or component scenario | Evidence of pass |
| --- | --- | --- |
| U01 | Fresh launch and Home → Play vs Bot. | App starts without error; round one human turn, visible discard, both scores and bot count. |
| U02 | Hand with seven cards, then 20+ cards on a narrow phone. | Rank/suit readable; horizontal scroll does not accidentally play; individual targets remain usable; main action visible. |
| U03 | Every pending-effect state. | Exact `Draw N`, `Draw 5`, or `Accept skip` copy; active suit and last action remain understandable. |
| U04 | Jack suit picker, final Jack, 7♥ result, final 2/A♠. | No premature turn; correct result screen; special-card feedback matches engine events. |
| U05 | Round winner differs from match winner at threshold. | Headlines, scores, and celebration reflect **actual match winner**; no conflicting trophy. |
| U06 | Invalid/rapid card taps, navigation during bot cue, background/resume. | No crash, duplicate move, stale bot dispatch, or lost committed turn. |
| U07 | Restart and Android hardware Back mid-match. | Confirmation appears; cancel preserves state; confirm resets/leaves; no abandoned match recorded as completed. |
| U08 | VoiceOver/TalkBack, larger text, reduced motion. | Card rank/suit/action, penalty, active suit, and result can be understood; no key control clipped; reduced-motion path remains playable. |
| U09 | Disable network before and during play. | Core match still works; Firebase failure is visible, does not block result or replay. |
| U10 | Home, table, result, history, rules at target phone sizes. | Original design, safe-area support, readable text, no overflow on Android and iOS. |

Test real interactions: a screen rendering with the right text does not prove tapping it causes the correct transition. React Native documents accessibility labels and platform screen-reader behavior; verify on a device or emulator with TalkBack/VoiceOver enabled where available.

## 5. Firebase bonus matrix

Use the finalized `score-history-firebase.md`: Cloud Firestore at `users/{uid}/matches/{matchId}`, persisted anonymous Auth, owner-scoped rules, and AsyncStorage pending outbox. Use the Firestore and Auth Local Emulator Suite services and the matching rules harness.

| ID | Scenario | Required assertion |
| --- | --- | --- |
| F01 | Complete a real match online. | One record with stable match ID, both final scores, winner, completion time, and round count exists in Firebase; History lists it. |
| F02 | Reopen History after app restart and refresh. | Past record loads from Firebase for the intended identity; latest-first ordering and empty state work. |
| F03 | Save fails or network drops, then Retry is tapped more than once. | Truthful pending/failure/saved status; same logical record ID, no duplicate match rows. |
| F04 | Unauthorized identity attempts another identity's history, invalid payload, or forbidden operation. | Deployed rules deny it. Emulator tests use the **client** rules path, not Admin SDK, which bypasses security rules. |
| F05 | Local result exists while Firebase is unavailable. | Match result/replay still work; History does not falsely say it was saved. |

The Firebase spec requires the pending outbox and anonymous credentials to survive ordinary app restarts; it does **not** claim durable JS Firestore cache on React Native. Test rules in the emulator and spot-check the **deployed** rules/project used in the demo. Reinstall/app-data clearing may lose the anonymous UID and previous private history.

## 6. Android and iOS run matrix

| Platform | Minimum practical run | Specific risks to inspect |
| --- | --- | --- |
| Android | Expo Go or appropriate development build during development; an installable/demo-ready run before viva. | Back behavior, system navigation bar/safe area, scrolling card strip, font/suit glyphs, TalkBack, offline recovery. |
| iOS | Run in a compatible iOS simulator or signed development build on an iPhone; verify the actual demo path before claiming support. The App Store Expo Go version may lag the latest Expo SDK, so check its SDK compatibility rather than assuming it will launch the project. | Notch/home indicator, suit glyphs/font weights, sheet focus/VoiceOver, card taps, reduced motion, Firebase JS SDK behavior. |

An iOS simulator/phone run is required to claim iOS runtime verification; Android success alone is insufficient. EAS can build both platforms, but signing and device availability are separate practical concerns. Record which device/simulator, OS, Expo SDK, build type, and commit actually ran. Do not promise an installable iOS IPA until the required signing/test path exists. The instructor's “no marks if app is not running” makes a repeatable launch and complete match on the demo device a release blocker.

## 7. Test execution order and gates

1. **Engine first:** G01–G24 and card conservation. Fix every gameplay mismatch before polishing motion.
2. **Bot integration:** B01–B08 with the shared legal engine; verify no out-of-turn or hidden-card access.
3. **Phone UI:** U01–U10, especially narrow screens and pending effects; run a complete match with real taps.
4. **Firebase bonus:** F01–F05 under the selected product/rules, then real backend save and history load. A mock-only history screen does not earn the specified bonus.
5. **Final regression:** type check, relevant automated tests, Expo dependency check, Android/iOS launches, offline core play, actual screenshot/video capture, and a human file-by-file walkthrough.

Stop optional test expansion once the specified risks are covered; add a regression scenario when a real bug is found. Keep the test suite repeatable and small enough that the team can explain each case. Do not mark any criterion complete solely because the code looks correct or because a screenshot shows the right layout.

### Release-blocking failures

- App fails to launch or complete a match on the demo device.
- Illegal move accepted, lost/duplicated card, wrong penalty/turn/scoring, or wrong match winner.
- UI dead end after Jack, skip, empty draw pile, or round end; stale bot timer changes a restarted match.
- Android or iOS support claimed without an actual corresponding run.
- Bonus claimed as complete when a real Firebase write/read or rules check has not succeeded.

## 8. Rubric evidence log template

| Rubric area | Evidence to retain | Actual result |
| --- | --- | --- |
| Rules and logic (25) | G IDs and a played full match, including round versus match outcome | **Fill after execution** |
| UI/UX (20) | Android/iOS screenshots and U IDs, original design comparison | **Fill after execution** |
| React Native (15) | `package.json`, run/build logs, platform device checks | **Fill after execution** |
| State management (15) | Engine tests, B IDs, restart and phase/turn checks | **Fill after execution** |
| Stability (5) | U06/U07/U09 and fresh launch before demo | **Fill after execution** |
| Viva understanding (20) | File-by-file purpose and explanation of key transitions | **Fill after execution** |
| Firebase bonus (+10) | F IDs, database record, History screen, deployed rules | **Fill after execution** |

Self-assess honestly against executed evidence. The rubric and final submission checklist belong in `submission-and-viva.md`.

## Research basis

- [Expo: Unit testing with Jest](https://docs.expo.dev/develop/unit-testing/) and [Expo Router testing](https://docs.expo.dev/router/reference/testing/) for the test environment.
- [React Native: Accessibility](https://reactnative.dev/docs/accessibility) for screen-reader labels and device verification.
- [Firebase: Security Rules unit testing](https://firebase.google.com/docs/rules/unit-tests) and [Local Emulator Suite](https://firebase.google.com/docs/emulator-suite/install_and_configure) for database access tests.
- [Expo: Build introduction](https://docs.expo.dev/build/introduction/) for Android/iOS build paths; it does not replace a real platform run.

The test cases are project acceptance criteria. Any case labeled **fallback** is a documented local decision, not evidence that the reference game was observed in that state.
