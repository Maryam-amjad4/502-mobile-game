# 502 Mobile Game — AI Opponent

**Status:** Implementable bot behavior for one human versus one computer player.  
**Rule authority:** [`reference-rules.md`](reference-rules.md); this document selects a strategy among legal options and does not alter the game rules.  
**Target:** A fair, comprehensible local opponent that runs on Android and iOS without an AI service, network connection, model download, or API key.

## 1. What “AI” means here

The opponent is a **rule-based game agent**. On each of its turns it receives a restricted view of the current game, asks the shared engine for legal actions, chooses one with a small deterministic heuristic, and submits that action through the same state transition used for human actions. It does not generate rules or directly mutate the deck, hands, turn, or scores.

This is adequate for the assignment's human-versus-computer requirement and can be explained in a viva. It is not a claim to reproduce the reference site's undisclosed bot strategy or to be optimally difficult. **Matching reference rules and outcomes is mandatory; matching its move preference is not established by the available evidence.**

## 2. Fair information boundary

Define a bot observation type that contains only:

- Its own hand and its own player ID.
- The physical top discard and effective active suit, including a Jack's demanded suit.
- Current actor, phase, pending effect and amount, round number, and both public cumulative scores.
- The human's **hand count**, not its card identities.
- The legal actions returned by the rules engine for this actor.

The bot must not receive the human's hand cards, the draw pile order or next card, hidden deck contents, or a future shuffle seed. The engine necessarily holds the complete state to enforce rules; the bot selector receives a deliberately restricted projection. The screen displays the bot hand as card backs and its count. Firebase history and UI state never inform an in-progress move.

Avoid an agent signature such as `chooseMove(fullGameState)` or passing full state indirectly through a callback. Expose `chooseBotAction(observation, legalActions)` instead. The selector may use public scores and card counts; those are visible to the human too.

## 3. Action contract

The legal-action generator owns all choices permitted in the current phase. Its output uses stable card IDs and explicit action kinds, for example `PLAY_CARD(cardId)`, `DRAW_ONE`, `TAKE_PENALTY`, `ACCEPT_SKIP`, and `CHOOSE_SUIT(suit)`. The exact TypeScript type is chosen in `architecture.md`; do not rely on labels like “draw pile tapped” for rule meaning.

The selector returns **one member of the supplied legal-action list**. The engine validates that action again before committing it. An unexpected empty list or invalid result is a programming error to report, not a reason to invent a move or silently change rules. Only the no-draw/no-recyclable-discard fallback described in `reference-rules.md` may produce a no-card turn pass, and the **engine** supplies it.

Human and bot actions must both use the same engine transition. The bot cannot ignore a pending 2, A♠, or 8; it cannot play a just-drawn card; it cannot answer a final-card 2/A♠ because that mandatory draw occurs before the next turn.

## 4. Bot policy, in order

Evaluate the following only after obtaining legal actions. Once a branch selects an action, stop. A response such as `DRAW_ONE` differs from taking a penalty, and accepting a skip adds no card.

| Situation | Selection rule | Why |
| --- | --- | --- |
| A 2 penalty is pending | Play one of the legal 2s; if none, take the entire accumulated draw. | Counter if possible; engine handles stacking by 2. |
| An A♠ penalty is pending | Play one of the legal Aces; if none, draw five. | Pass the five-card penalty without increasing it. |
| An 8 skip is pending | Play one of the legal 8s; if none, accept skip. | Counter if possible; acceptance draws zero. |
| Jack suit choice is pending | Choose the suit with the most cards in the bot's remaining hand; resolve ties in fixed order **Clubs, Diamonds, Hearts, Spades**. | Improves the chance of a follow-up play without looking at hidden cards. |
| Normal turn, a play empties bot's hand | Play that card. If multiple candidate actions somehow empty the hand, use the tie-break below. | Immediate round win with zero cards remaining. |
| Normal turn, 7♥ is legal | Play it if its removal leaves at most **60 round points** in bot's hand **and** the resulting bot cumulative score is below 502; also play it if the human has at most two cards and bot would remain below 502. Otherwise retain it for now. | Avoid an early expensive round finish and the observed possibility that a 7♥ winner is eliminated. This is a strategy choice, not a rule. |
| Normal turn, other cards are legal | Rank legal plays by the deterministic score below; choose the highest. | Shed costly cards, with a small bonus for disruptive effects and a playable suit. |
| Normal turn, no selected card | Draw one when available. | Drawing is legal even when 7♥ was deliberately retained. |

If 7♥ is the bot's **last card**, it is covered by the empty-hand row. If the bot's projected score would reach 502, the policy does not choose an early 7♥ unless it also empties the hand. The policy cannot guarantee a match win because it does not know the human's cards or the future draw. The **engine**, not this heuristic, decides the actual round and match result.

### Deterministic ranking of ordinary plays

For each legal non-7♥ play, compute:

`rank = 10 × cardPenaltyPoints + 12 × remainingSameSuitCount + effectBonus`

`remainingSameSuitCount` counts cards of the played card's suit in the bot hand after removing it; cap this count at seven so the bonus stays modest. For a Jack, evaluate the chosen suit with the largest count instead of its printed suit. `cardPenaltyPoints` uses the scoring table in `reference-rules.md` (it is the cost of leaving the card in hand, not a points award). `effectBonus`: 8 gets 35, a 2 gets 25, A♠ gets 20, Jack gets 10, and other cards get zero. These weights favor shedding expensive cards while still supporting a follow-up suit; they are a **project strategy**, not inferred from reference play.

For equal ranks, choose the action with the smallest stable card ID under a documented order of suit then rank. If multiple legal 2/Ace/8 responses exist, use this same ranking and tie-break among those response cards, with no assumption that their normal suit must match. For a played Jack, choose its demanded suit using the remaining hand **after** removing the Jack; if it is the final card, skip suit selection because the round has ended.

An implementation may refine numerical weights after playtesting only if this document and its expected bot tests are updated. Do not let a UI animation, timer, or Firebase response select moves.

## 5. Timing and state safety

The UI may briefly display “Bot thinking” so the move is legible. This delay is presentation only: compute a move from one committed game-state version, then dispatch at most once for that version. On restart, new round, navigation, or unmount, cancel a stale scheduled dispatch. Before submission, verify that the actor and phase still match the observed version; the engine rejects anything stale.

An 8 can cause the bot to take consecutive turns after the human is skipped. Schedule each new bot turn separately after its preceding action commits, using the new state; do not recursively run the entire round in a render function or fire multiple timers for one turn. Rendering, strict-mode rerenders, and animation callbacks must not produce duplicate draws or plays. A long bot chain must remain understandable through the persistent event text and must eventually yield control or finish by the ordinary game rules.

If the app is backgrounded, pause or invalidate pending visual timers; resume from the committed state. The bot may act when its turn is valid even if animations are disabled or reduced motion is enabled. The chosen strategy should be a pure, synchronous function of the observation and legal actions; it does not make network calls.

## 6. Verification scenarios

Use fixed hands, piles, scores, and player IDs rather than waiting for random deals. Test both the selector and the **selector → engine** integration. The engine scenarios in `reference-rules.md` remain the authoritative rules tests.

| Scenario | Expected bot behavior |
| --- | --- |
| Bot has no legal play | Draw one if available; end turn without playing the drawn card. |
| Bot has a normal matching card and a wild Jack | Return one legal action according to ranking; if Jack is chosen, demand the most common remaining suit. |
| Bot has 2 under a pending 2 penalty | Counter with 2; accumulated amount changes through engine. |
| Bot has Ace under A♠ penalty | Counter with Ace; penalty stays five. |
| Bot has 8 under pending skip | Counter with 8; human becomes target. Without an 8, accept skip with no draw. |
| Bot holds Jack or 7♥ during pending penalty | Neither is selected unless it is the explicitly permitted rank; engine list excludes them. |
| Bot can empty hand with a final 2 or A♠ | Play it; engine forces opponent's draw before scoring. |
| Bot has 7♥ and 30 remaining penalty points, projected cumulative total <502 | Finish round immediately with 7♥. |
| Bot has 7♥ and 130 remaining penalty points, human count >2 | Prefer another ranked legal card, or draw if 7♥ is the only legal card. |
| Bot's 7♥ would take its own total to 502+ with cards remaining | Retain it; a later match result still follows the actual engine rule if circumstances change. |
| Jack leaves equal counts in two suits | Pick the first in the fixed suit order. |
| Identical observation and legal list repeated | Return exactly the same action; never inspect hidden state. |
| Bot action scheduled, then match restarted | Old action cannot alter the new match. |
| Bot plays 8 and human is skipped | Bot gets one new turn from the committed state; no duplicate dispatch. |

Also test the information boundary by constructing two full engine states with identical bot observation and different hidden human cards/draw order. The selector's output must be identical. Verify legal membership for every selected action across a batch of seeded, valid states; separately check that each engine transition preserves the 52-card invariant and phase/score rules.

## 7. Viva explanation

“The bot does not use a language model. The rules engine first lists legal moves for the current state. The bot sees only its own cards and public information, then picks a legal move with a deterministic heuristic: answer penalties, finish an empty hand, sometimes use 7♥, otherwise shed costly cards and preserve a useful suit. The engine validates and applies its move exactly as it does for a human move. A bot strategy can change without changing the game's rules.”

Be ready to demonstrate a pending 2, Ace, or skip exchange, a Jack suit demand, a final-card effect, and why a 7♥ round win need not be a match win. Explain that the reference bot's internal tactic is unavailable, so this project's heuristic is independently designed.

## 8. Research basis and limits

- [React: Extracting state logic into a reducer](https://react.dev/learn/extracting-state-logic-into-a-reducer) supports testable state transitions separated from rendering.
- [React: Keeping components pure](https://react.dev/learn/keeping-components-pure) supports choosing actions outside the render path and avoiding side effects during rerenders.
- [Expo: Unit testing with Jest](https://docs.expo.dev/develop/unit-testing/) provides a supported route for deterministic TypeScript game-logic tests.
- [Heuristic optimization of AI agents for Dhumbal](https://www.nature.com/articles/s41598-026-68206-1) studies rule-based and other agents in a different imperfect-information card game. It motivates treating a transparent heuristic as a valid baseline; its performance figures and best strategy **do not transfer to 502**.

The ranking and 7♥ threshold above are project design choices to make the opponent fair, repeatable, and explainable. They must not be represented as observed reference AI behavior.
