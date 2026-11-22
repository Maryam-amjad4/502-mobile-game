# 502 — Reference Rules and Verification Specification

**Project mode:** One human versus one AI; Android and iOS.  
**Behavioral source:** [SuitSaga Arena 502 rules](https://502-game.vercel.app/rules), [FAQ](https://502-game.vercel.app/faq), [house rules](https://502-game.vercel.app/house-rules), [score sheet](https://502-game.vercel.app/score-calculator), and observed play at [SuitSaga Arena](https://502-game.vercel.app/).  
**Purpose:** Define game behavior for the engine and tests. This file does not specify the app's visual design or the bot's strategy.  
**Evidence labels:** **WRITTEN** = stated on a linked reference page; **OBSERVED GAME** = seen in a two-player AI match; **OBSERVED SCORE SHEET** = exercised in the site's separate score calculator; **FALLBACK** = deterministic handling of a rare state the source does not describe. When these conflict, the **playable AI game** is the implementation target for this assignment. Observations are examples, not proof of every possible state.

## 1. Match and round model

- One match is a sequence of rounds between the same human and AI. Each round uses a newly shuffled standard **52-card deck**, with four suits and ranks A, 2–10, J, Q, K; no jokers. **WRITTEN**
- Deal **seven cards** to each player in every round. Put one card face up as the discard pile top; the remaining cards form the draw pile. **WRITTEN**
- Opening discard filter: if the candidate is **any 2, any Jack, any Ace, or 7♥**, put it at the bottom of the draw deck and reveal another. The reference calls the chosen card neutral, though it does not exclude 8s. **WRITTEN**
- An **8♦ was the opening discard** in an observed match. The human started normally, with no pending skip. Therefore an opening 8 is allowed and its skip effect is **not activated as a newly played card**. **OBSERVED**
- The first player to join the table starts round one. In this project, with a single human and one bot, the human occupies that seat. The reference's AI mode started with the human in observed matches. **WRITTEN + OBSERVED**
- Subsequent round starter: choose the player with the **fewest points added in the immediately previous round**, not the lowest cumulative total. The [FAQ](https://502-game.vercel.app/faq) clarifies that this player is **normally**, rather than always, the previous winner. In live round 3, the human played 7♥ and won but took **160** points while the bot took **35**; the bot started round 4 and played a Jack before the human's first turn. **WRITTEN + OBSERVED GAME.** If round points are tied, use the previous round winner as a deterministic tie choice; this tie is a **FALLBACK**, not observed behavior.
- Turn order is fixed; there is no reverse card. In a two-player match, the next seat is the other player, except when a skip makes the same player act again. **WRITTEN + OBSERVED**

## 2. Normal turn

When no special effect is pending and the round is active, the current player chooses exactly one action:

1. **Play one card** from hand if its suit matches the effective active suit or its rank matches the top discard's rank. Special wild-card exceptions are below.
2. **Draw one card** from the draw pile, even if the hand contains a legal play. The turn ends immediately; the drawn card cannot be played until a later turn.

Examples: on 9♣, an ordinary 4♣ or 9♦ is legal. An unrelated 4♦ is not. **WRITTEN**

The game must reject a tapped card that is not legal in the current state without removing it, advancing the turn, or changing score. During the AI turn, the human cannot play or draw. These are implementation consequences of the reference's turn and legal-move rules.

## 3. Wild and special cards

| Played card | Legal play and effect | Pending response |
| --- | --- | --- |
| **Jack of any suit** | Wild: may be played on any top discard in a normal turn. Player chooses an active suit before the next player acts. | Next player may play a card of the chosen suit, another Jack, 7♥, or draw one. A matching rank on a Jack is another Jack. **WRITTEN** |
| **7♥** | Wild: may be played on any top discard in a normal turn. Immediately ends the round and makes the player the round winner, even if cards remain in their hand. Remaining cards still incur points. | No response; round is already over. **WRITTEN** |
| **2 of any suit** | When legally played on a normal turn, creates a two-card draw penalty for the next player. | That player may play **any other 2**, passing on a cumulative penalty of 4, then 6, then 8, or accept the total draw. The player who draws ends their turn. **WRITTEN** |
| **A♠** | When legally played on a normal turn, creates a five-card draw penalty. | The next player may play another Ace to pass on **five**, or accept the five-card draw. The penalty does **not** increase. The player who draws ends their turn. **WRITTEN** |
| **8 of any suit** | When legally played on a normal turn, threatens to skip the next player's turn. | The targeted player may play **any 8** to pass the skip back; otherwise that player loses the turn **without drawing**. **WRITTEN** |
| **A♥, A♦, A♣** | Have no special effect when played normally; ordinary suit/rank matching applies. | Can pass on a pending A♠ five-card penalty. **WRITTEN** |

An 8, 2, or A♠ must first be a **legal ordinary play** when there is no effect pending. Only its specifically permitted response ignores ordinary suit matching when its own effect is pending. A Jack and 7♥ are wild only in a normal turn and **cannot cancel a pending 2 penalty, Ace penalty, or skip**. **WRITTEN**

### Pending-effect priority

- With a **2 penalty** pending, actions are only `play a 2` or `draw the entire pending amount`; no ordinary play or ordinary one-card draw. A player may take the penalty despite holding a 2. **WRITTEN**
- With an **Ace penalty** pending, actions are only `play another Ace` or `draw five`; no ordinary play or ordinary one-card draw. A player may take the penalty despite holding an Ace. **WRITTEN**
- With an **8 skip** pending, actions are only `play an 8` or accept the skip. Accepting a skip draws no cards; play goes to the following seat. The rules allow the 8 answer when held; they do not prescribe whether the UI must show an explicit “Accept skip” button or process a player with no 8 automatically. **WRITTEN**

### Two-player observations

- Human played **8♦**; the bot answered **8♣**; the human had no 8 and was skipped. Bot then played **8♠**, the human was skipped again, and bot took another normal turn. Thus, an 8 response passes the skip to the other seat; an unanswered skip lets the 8's player take the next normal turn. **OBSERVED**
- Human played **2♦**; bot answered **2♣**; the human was shown a **four-card** penalty. Tapping the draw pile added four cards and ended the human turn. **OBSERVED**
- Human played **J♥**, selected **Diamonds**, and confirmed the suit; the bot then played **Q♦**. Suit choice is a distinct action before turn handoff. **OBSERVED**
- In another two-player round, the human held an **8** while facing the bot's 8. Tapping the draw-pile control **accepted the skip without drawing a card**; the bot took the next turn. The reference UI says “draw to accept”, but the action is a no-draw skip. Our mobile UI should label this action **Accept skip** rather than imply that a card will be drawn. **OBSERVED GAME**

## 4. Effective suit after a Jack

Track both the **top physical card** and the **active demanded suit**. After a Jack, use the demanded suit for ordinary suit matching until the next legal play establishes the normal suit again, or another Jack demands a new suit. Another Jack and 7♥ remain playable as wild cards in a normal turn. Do not treat the Jack's printed suit as the demanded suit. **WRITTEN**, with suit choice and next play **OBSERVED**.

An unconfirmed suit selection must not end the turn; the user must make a valid choice. The AI must select a suit as part of its Jack play. This is the implementation interpretation needed to prevent a Jack with no effective suit; verify the exact reference UI behavior for cancellation if the app offers canceling a selection.

## 5. Ending a round

The round ends immediately when a player plays their **last card**, or when they play **7♥**, even if their hand is not empty. Record how it ended and who won the round. **WRITTEN**

**Exception to immediate scoring:** If the final card that emptied a hand was a **2** or **A♠**, the other player draws the full resulting penalty before scores are computed. They do **not** get to answer with another 2/Ace. This can increase their round points. **WRITTEN**

An 8 or Jack as the final card ends the round by empty hand; no later skip or suit selection is needed to choose a round winner. The page only specifies deferred resolution for a final 2 or A♠. The exact UI after a final Jack was not observed; implement the defined end-of-round result without creating an extra turn. **WRITTEN inference, not OBSERVED**.

For 7♥, remove the played 7♥ from the winner's hand before scoring. If it was their last card, their remaining-hand score is zero. The rule that **remaining cards** score makes this a direct consequence of the written text.

## 6. Scoring

Each player's **round points** are the sum of cards still in their hand after any mandatory final-card draw. Add round points to that player's cumulative match total. A player whose hand is empty scores zero for that round. **WRITTEN**

| Card still in hand | Penalty points per card |
| --- | ---: |
| 7♥ or A♠ | 100 |
| Any 2, 8, or Jack | 30 |
| A♥, A♦, or A♣ | 20 |
| Any 10, Queen, or King | 10 |
| Any 3, 4, 5, 6, 9, or 7 other than 7♥ | 5 |

For example, A♠ + J♦ + 4♣ still in hand adds **135** points. A player who wins with 7♥ may nonetheless add a nonzero total, possibly crossing 502. **WRITTEN**

## 7. Match end and elimination

- Match totals persist across rounds. At a round's end, eliminate a player whose cumulative total is **502 or more**, **including the round winner**. This differs from the written rule and score sheet but is directly observed in the playable game. In live round 7, the human played 7♥, won the round, added **320** points to reach **775**, and was immediately eliminated. The bot had **280** and won the match. **OBSERVED GAME; contradictory WRITTEN source**
- The written [rules](https://502-game.vercel.app/rules), [FAQ](https://502-game.vercel.app/faq), and [score sheet](https://502-game.vercel.app/score-calculator) say the round winner is protected from elimination that round. The separate score sheet also behaved that way in a synthetic test: it kept a marked winner at 520 and eliminated a loser at 510. **Do not transfer that score-sheet behavior to AI gameplay**: the live game eliminated the round winner at 775. **WRITTEN + OBSERVED SCORE SHEET, contradicted by OBSERVED GAME**
- The match continues while both human and bot remain eligible. When only one remains, that player is match winner. With two players, one eliminated player ends the match. **WRITTEN**, adapted to the selected two-player mode.
- If **both players cross 502 in the same round**, the written rule says the player with the **lower cumulative total** wins. This exact dual-threshold outcome was **not reached in live play**, so implement the stated tie-break as a written rule, not as a claimed gameplay observation. If cumulative totals are equal, use the round winner as a documented deterministic **FALLBACK**; this exact tie is not specified by the site.
- **Deterministic match-resolution order for the app:** finalize any mandatory last-card draw; add both round scores to cumulative totals; if both totals are below 502, continue; if exactly one is at least 502, the other wins; if both are at least 502, the lower cumulative total wins; if both cumulative totals are equal, the player who won this round wins. The last step is a project tie policy. This order reproduces the observed elimination of a 7♥ round winner and specifies every two-player terminal state.
- A **round win is distinct from match victory**. The round result must show both players' added and cumulative points; offer continuation when the match is still active, and replay/reset when it is over.

## 8. Draw pile recycling

When the draw pile is exhausted, keep the current top discard fixed, shuffle all earlier discarded cards, and use them as the new draw pile. Cards currently held by either player never enter this reshuffle. **WRITTEN**

**Penalty larger than all available cards:** It is possible to have fewer drawable cards in the draw pile plus older discards than a pending 2/A♠ amount. For example, after repeated voluntary draws leave the initial discard as the only card outside both hands, playing a matching 2 makes that initial discard recyclable but supplies just **one** card toward a two-card penalty. The site specifies recycling but does not say how to fulfill the remainder. Draw every available card at most once, preserve the current top discard, then clear the unfulfilled remainder and end the penalized player's turn. For a final-card 2/A♠, score after this partial draw. Show the actual number drawn and the originally requested amount. This is a **FALLBACK for an undocumented, physically constrained state**; do not invent cards, draw the top discard, or loop a recycle of the same cards. Card conservation takes precedence over the nominal draw count when the physical deck cannot supply it.

If the draw pile is empty **and there are no older discards to recycle**, all 51 cards other than the top discard are in the two players' hands. This state cannot have a pending 2/A♠/8 or an active Jack demand: each would require a played special card above an older opening discard. For an ordinary top card, **15 of the other 51 cards match its suit or rank** (12 of its suit and three of its rank), so at least one player has a legal play. Handle this boundary as follows: if the current player has a legal play, disable the unavailable draw action and ask them to play; if they have no legal play, pass their turn to the other player without drawing or scoring. The other player necessarily has a legal play. This is a **FALLBACK proved from the deck invariant**, not a site-observed rule. Do not fabricate cards, reshuffle the top discard, score a stalemate, or loop.

## 9. Resolved ambiguities and evidence

| ID | Ambiguity | Why it matters | Current disposition |
| --- | --- | --- | --- |
| R1 | Next-round starter: “fewest points collected” versus “winner always starts.” A 7♥ winner may score more. | Changes the first turn of the next round. | **RESOLVED in playable game:** human won round 3 with +160; bot took +35 and started round 4. Equal round points use a labeled fallback. |
| R2 | Written winner protection versus live elimination at 502. | Determines the match winner after a 7♥ finish. | **RESOLVED for this app by playable game:** the round winner at 775 was eliminated and bot at 280 won. The score sheet disagrees. For both players crossing, use the written lowest-total tie-break; exact case not observed. |
| R3 | Draw requested with no draw cards and no older discards. | No card is available to draw. | **RESOLVED as a boundary fallback:** require a legal play if current player has one; otherwise pass without drawing. The other player must hold a matching card, so no stalemate scoring is needed. |
| R4 | Starting 8: text says opening card must be “neutral” but exclusion list omits 8. | Could mistakenly reject 8 or apply a skip at setup. | **RESOLVED by observation:** 8♦ opened a round; first human turn was normal. |
| R5 | Two-player 8 and 2 exchanges. | Passing effects back must not be mistaken for a third seat. | **RESOLVED by observation:** repeated 8s skipped the opponent; stacked 2s made the human draw four. |
| R6 | Pending penalty exceeds all cards available to draw, including recycled older discards. | A literal full draw would duplicate cards or loop. | **RESOLVED as a physical-deck fallback:** draw each available card once, clear the remaining penalty, end turn or score a final-card effect. Not observed in the reference. |

R1 and R2 now have **direct gameplay evidence**. The site's pages and score sheet conflict with the playable game on R2; preserve that distinction in viva notes. The R1 tie and R3/R6 draw shortages are project fallbacks. The exact both-cross-502 and equal-total outcomes were not observed in live play; the former uses the written lowest-total rule, and the latter uses a labeled fallback. Do not claim these rare outcomes were verified in gameplay.

### Decision boundary for unobservable cases

There is no public in-game control for supplying a predetermined deck, starting totals, or both players' hidden cards. Ordinary random play cannot reliably force these rare cases. The [FAQ](https://502-game.vercel.app/faq), [house rules](https://502-game.vercel.app/house-rules), and [score sheet](https://502-game.vercel.app/score-calculator) provide no rule for **equal round points**, **exactly equal totals above 502**, or **an unfillable draw penalty**; the score sheet already contradicts the playable AI mode about winner protection. Thus the implementation decisions above are complete, but **exact equivalence for these undocumented states cannot be established from the reference UI**. In the viva, describe them as documented project policies, not as observed behavior.

## 10. Required rule verification scenarios

Use deterministic, controlled hands/decks in game-engine tests where possible; do not rely on random deals to reach special cards. A feature is complete when the expected state, legal actions, next actor, cards held, and scores match the rule.

| Scenario | Expected result |
| --- | --- |
| Opening 2, Jack, Ace, or 7♥ candidate | Put candidate at bottom and reveal again; opening 8 is allowed and has no pending skip. |
| Normal matching and voluntary draw | Match by suit/rank; invalid card does nothing; drawing one ends the turn even if it was playable. |
| Jack played on unrelated card | Player selects a suit; next player follows it, plays another Jack/7♥, or draws. |
| 2 followed by 2, then accepted | Penalty is 4; receiving player draws four once, then turn advances. |
| A♠ followed by another Ace | Penalty passes as five, not ten; accepting it draws five. |
| 8 unanswered and 8 countered in two-player mode | Unanswered target loses a turn without drawing; answering 8 passes skip back. |
| 8 pending while target holds an 8 | Target can decline to counter and accept the skip; no card is added despite the reference UI's “draw to accept” wording. |
| Jack or 7♥ attempted during any pending effect | Rejected; only the permitted response/acceptance applies. |
| Final 2 or A♠ | Opponent draws its penalty without countering; then both hands are scored. |
| 7♥ played with cards remaining | Round ends, played card removed, winner's remaining cards score, no response turn. |
| Draw deck exhausted with earlier discards | Preserve top discard; shuffle older discards into draw pile. |
| Pending draw exceeds draw deck plus recyclable older discards | Draw each available card only once, clear remainder, end turn; if it was a final-card penalty, score after that partial draw. Label the requested and actual amounts. **Fallback, not observed.** |
| Total reaches 502, even for 7♥ round winner | Eliminate that player after scoring, matching the live game; if the opponent remains below 502, opponent wins. |
| 7♥ winner scores more round points than opponent | Opponent with fewer points starts the next round if both remain active. A tie uses the prior winner as the documented fallback. |
| Both totals cross 502, round winner has higher total | Written tie-break gives match win to the player with the lower cumulative total; exact live game case not observed. |
| Draw pile empty, only top discard remains, current player has no legal card | Pass to other player without drawing or changing score; other player can play a legal card. |
| Restart | New match resets both cumulative scores, deck, hands, round counter, and pending effects. |

**Implementation invariant:** At every point, each physical card is in exactly one location: a player's hand, draw pile, or discard pile. There are exactly 52 cards per round. Scores change only when a round is finalized. Pending effects resolve before normal turn actions. These invariants make rule defects observable and prevent accidental card duplication or missing cards.
