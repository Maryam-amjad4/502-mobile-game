# 502 Mobile Game — Game Design

**Status:** Product and interaction specification for a two-player mobile game.  
**Platforms:** Android and iOS, built with React Native/Expo.  
**Behavioral authority:** [`reference-rules.md`](reference-rules.md). If this document seems to disagree with the rule specification, the rule specification wins.  
**Scope authority:** [`assignment-scope.md`](assignment-scope.md).

## 1. Player promise

Play a full 502 match against a computer opponent on a phone, with every move, penalty, score change, and result understandable at a glance. The presentation should feel lively without making cards harder to read or requiring the player to wait through decoration. A first-time player should be able to start quickly, learn actions as they become relevant, and replay immediately after a match.

The target is the reference site's **playable AI game**, including its observed elimination of a round winner at 502 or more. The reference's written pages and separate score calculator disagree on that outcome; the distinction and rare-state fallbacks are recorded in `reference-rules.md`. Do not silently change gameplay for perceived fairness or conventional card-game expectations.

## 2. Design pillars

| Pillar | Observable design requirement |
| --- | --- |
| Know what to do | Show whose turn it is, the active suit, top card, available primary action, and any pending response. The player should never need to memorize a hidden mode. |
| Make progress feel rewarding | Give brief, readable feedback for a card play, suit demand, draw, counter, skip, round score, and match result. Keep transitions short and interruptible by reduced-motion settings. |
| Trust the opponent | Hide the bot's hand faces; show its card count and publicly visible actions. The bot uses the same legal-move engine and has no access to the human's hand for strategy. |
| Keep the game learnable | Provide small contextual explanations for special cards and a concise in-app rules view. Let experienced players dismiss tips. The rules view is this app's own content, not a port of the website guide. |

## 3. Player-facing surfaces

| Surface | Purpose | Essential content and actions |
| --- | --- | --- |
| Home | Start with minimal friction | 502 identity, **Play vs Bot**, **How to Play**, **History**. Show an optional resume action only if unfinished-match persistence is later deliberately implemented and tested. |
| Game table | Main interaction | Bot's concealed hand/card count, current player, both cumulative scores, round number, visible top discard, draw pile/action, active suit, human hand, and contextual effect/turn message. A menu provides restart and rules. |
| Suit choice | Complete a human Jack play | Four clearly labeled suit choices and a confirm action; turn cannot advance without a valid choice. If the Jack was the final card, the round ends without this step. |
| Round result | Explain scoring, then continue | Round winner and reason (empty hand or 7♥), each player's round points and new cumulative total, any threshold outcome, and **Next round** if the match continues. |
| Match result | State the actual winner | Winner, final totals, concise reason for elimination or both-threshold comparison, **Play again**, and access to **History**. Avoid calling a 7♥ round winner the match winner if the threshold eliminates them. |
| History | Satisfy selected Firebase bonus | List stored past match results with date, winner, both final scores, and rounds played. Empty, loading, failed, and retry states must be legible. The data model and access policy belong in `score-history-firebase.md`. |
| How to Play | Quick reference | Goal, ordinary play/draw, each special card, round scoring, 502 threshold, and difference between round win and match win. Use original phrasing and illustrations if useful. |

These are conceptual surfaces; `ui-ux.md` will define exact visual layout, navigation, type sizes, contrast, component states, and screen behavior on small devices. Do not add an account or sign-in screen merely to support history without a deliberate Firebase identity decision.

## 4. Match journey

1. **Start:** Tap **Play vs Bot**. Create a new match at zero cumulative points; deal seven cards each and a valid opening discard. The human has the first turn in round one. An opening 8 creates no skip.
2. **Read the table:** See human cards face up, bot cards face down, top discard, both scores, turn owner, and active suit. Highlight the current response requirement through text and the available action, not color alone.
3. **Act:** On an ordinary human turn, tap a legal card or **Draw 1**. A voluntary draw is allowed even when a playable card is held, and the drawn card cannot be played this turn. Invalid taps leave the state unchanged and explain the mismatch briefly.
4. **Resolve an effect:** Replace the ordinary action with its specific choice: **Draw N** or **Play a 2**; **Draw 5** or **Play an Ace**; **Accept skip** or **Play an 8**; or **Choose a suit** after a Jack. The engine, not the screen, determines legality. A skipped player draws no card.
5. **Observe the bot:** Show a brief bot-turn cue and its visible move. If the bot draws, reveal that it drew one card but not its identity; if it counters or demands a suit, state that effect. The player may read the last event without needing to catch a fast animation.
6. **Finish a round:** When a hand empties or 7♥ is played, resolve any mandatory final 2/A♠ draw, calculate both hands, update totals, then show the round result. No tap during transition may trigger a second action.
7. **Continue or finish:** If neither player is eliminated, **Next round** starts with the lower scorer of the previous round. The previous round winner starts on an exact round-score tie per documented project fallback. If one or both reach 502, apply the match resolution order in `reference-rules.md` and show the match result.
8. **Replay and history:** **Play again** starts a fresh match with zero totals. A completed match is eligible for one Firebase history record. Saving failure must not prevent seeing the local result or replaying; show a truthful pending/failed/retry state and avoid duplicate records.

## 5. Interaction contracts for the coding agent

| State | Human can do | Visible feedback |
| --- | --- | --- |
| Normal human turn | Play a legal card or Draw 1 | Current turn, active suit, selected card/action, next actor. |
| Pending 2 | Play any 2 or Draw accumulated amount | Running draw amount and why ordinary moves are unavailable. |
| Pending A♠ | Play any Ace or Draw 5 | Five-card amount remains five across Ace responses. |
| Pending 8 | Play any 8 or Accept skip | Explicitly say skip adds **zero** cards. |
| Jack suit choice | Select one suit; confirm | Demand remains visible until another play changes it. |
| Bot turn | Inspect table/rules; no human play/draw | Bot action and resulting effect or turn. |
| Round result | Read score breakdown; Next round if eligible | Winner of round and whether match has ended. |
| Match result | Play again; inspect History | Match winner and final totals. |

Cards may be visually hinted as legal, but a hinted card must still be validated by the engine at dispatch. Disabled actions need explanatory labels when useful. A repeated tap, delayed animation callback, background/resume event, or navigation transition must not repeat a committed action. If the app offers **Restart match** while playing, distinguish it from **Next round** and require an in-app confirmation because it discards the current match. Restart resets scores, hands, pending effects, and round number.

There is no undo requirement. Do not add a move timer, energy system, daily reward, forced ad, difficulty selector, online room, or human-versus-human mode; each would expand the assignment or change the reference flow. A bot pacing cue can be short and must never determine legality or lock the game if an animation fails.

## 6. Teaching and attention

The first match can show a dismissible, one-line hint near the relevant control: “Match suit or number, or draw one.” Explain special cards when first encountered; for example, “2s stack: play a 2 or draw 4” and “7♥ ends the round, but cards left in your hand still score.” The exact copy must reflect the current state. Keep the **How to Play** reference reachable from Home and the game menu without taking the player into the reference website.

Use celebratory feedback at meaningful boundaries such as a won round or completed match, while leaving the table calm enough to scan. Never rely on confetti, motion, sound, color, or a transient toast alone to explain a penalty or outcome. Preserve a persistent short event message until the next meaningful change, and keep the current forced choice visible until resolved.

## 7. Accessibility and device behavior

- Use readable rank and suit labels; a suit symbol must be accompanied by a name in suit-choice and accessibility text. Color cannot be the only sign of a legal card, player turn, or warning.
- Make primary actions and individual card hit areas generous and separated. On Android, target at least **48 dp** for controls; verify card selection on real small-screen devices when cards overlap.
- Respect safe areas, larger text where feasible, and screen reader labels such as “Seven of Hearts, play card” or “Draw four cards to accept penalty.” Focus and announcements should make result changes understandable.
- Honor reduced motion: replace nonessential card travel, pulsing, and celebration with immediate state updates. Any animation must be cosmetic, and there must be no gameplay dependence on its completion.
- Design and test both Android and iOS; device-specific navigation, font rendering, card overlap, and screen reader behavior may differ.

## 8. Completion evidence

The game design is implemented when a player can start and finish a full match, understand the active choice in every pending-effect state, observe the bot without hidden information leakage, read separate round and match outcomes, replay, and view saved Firebase match history. Controlled engine scenarios in `reference-rules.md` verify the mechanics; `testing.md` will define device and UX checks. A screen that looks correct without corresponding legal transitions or score history is incomplete.

## 9. Decisions to carry forward

| Decision | Current position | Owner document |
| --- | --- | --- |
| Rule conflicts and rare ties | Playable AI game takes precedence; explicit fallbacks remain labeled. | `reference-rules.md` |
| Bot tactic and response priorities | Specified with the shared legal engine and restricted observation. | `ai-opponent.md` |
| Palette, screen composition, card art, motion examples | Design direction and motion targets are specified; create assets and validate in the actual app. | `ui-ux.md`, `assets.md` |
| Animation package | **Decided:** Reanimated plus `react-native-worklets`; no instructor-mandated animation website. | `ui-ux.md`, `architecture.md` |
| Firebase database, identity, access, retries | **Decided:** Firestore, anonymous UID, owner-scoped records, and pending-save outbox; deployment/testing remain. | `score-history-firebase.md` |
| Working game name | “502” is a placeholder title; no new brand is required to develop gameplay. | `ui-ux.md` |

## Research basis

- [Apple: Designing for games](https://developer.apple.com/design/human-interface-guidelines/designing-for-games) — learn in context and respect device/accessibility settings.
- [Apple: Onboarding](https://developer.apple.com/design/human-interface-guidelines/onboarding) — keep teaching fast, optional, and near the relevant UI.
- [Apple: Motion](https://developer.apple.com/design/human-interface-guidelines/motion) — use motion for understandable feedback.
- [Android: Accessibility](https://developer.android.com/design/ui/mobile/guides/foundations/accessibility) — touch-target and accessibility guidance.

These platform references guide presentation and accessibility. They do not override the game's rules, which are specified in `reference-rules.md`.
