# 502 Mobile Game — UI and UX Specification

**Status:** Original mobile design direction and implementation acceptance criteria.  
**Platforms:** Android and iOS; portrait-first phone layout.  
**Sources of behavior:** [`reference-rules.md`](reference-rules.md), [`game-design.md`](game-design.md), and [`ai-opponent.md`](ai-opponent.md). The UI presents engine state; it never decides rules from colors, animation progress, or button text.  
**Design objective:** Understandable on first use, visually memorable, and lively without slowing a card game.

## 1. Concept: a bright card room

Build an original **midnight card room** look: a deep navy table, warm light card faces, vivid teal for the primary action, coral for a forced penalty, and gold for wins or score milestones. Use plenty of quiet space around the discard and active suit. This is a project direction, not a replica of the reference website's lobby or table.

The visual hierarchy is **current choice → top card and active suit → human hand → scores and bot state**. A player should be able to answer “Whose turn?”, “What can I play?”, and “What happens if I tap this?” without opening help. Cards remain the visual focus; avoid casino clutter, flashing backgrounds, persistent confetti, and multiple simultaneous badges.

**Working title:** `502`. A decorative subtitle such as “Card duel” can be used on Home, but do not rename the game in a way that obscures the selected assignment game.

## 2. Color and type tokens

| Token | Hex | Use and constraint |
| --- | --- | --- |
| `table` | `#10172B` | Main background. |
| `surface` | `#1D2841` | Score strip, bot area, panels; separate by shape or border as well as shade. |
| `card` | `#F7F4EC` | Card faces and light reading panels. |
| `lightText` | `#EAF0FF` | Main text on `surface`; `card` color may also be used for text on `table`. |
| `darkText` | `#10172B` | Text on light cards and vivid filled buttons. |
| `primary` | `#49E1D0` | Available primary action and active-turn emphasis; use dark text. |
| `penalty` | `#FF705E` | Forced-effect bar and its action; use dark text. |
| `reward` | `#FFD166` | Round win and match-result emphasis; use dark text. |
| `redSuit` | `#B52E42` | Heart and diamond marks on light cards; suit symbols and names remain visible. |

Calculated contrast for specified text pairs: light card text on table **16.20:1**; `lightText` on `surface` **12.85:1**; `darkText` on teal **10.99:1**, coral **6.55:1**, and gold **12.35:1**; red suit on `card` **5.56:1**. These calculations apply only to the exact solid-color pairs above, before opacity, gradients, images, or disabled-state changes. Recheck actual rendered pairs and large text in the final UI. Target at least **4.5:1 for ordinary text**, **3:1 for large text and meaningful UI boundaries**; avoid pale text over a patterned table.

Use a clear platform-available sans-serif or a bundled licensed font selected in `assets.md`; a new font is not required. Start with approximately **16 sp** body, **18–20 sp** action text, **24–30 sp** screen/result headings, and large, distinct card rank corners. Use responsive text scaling and reflow; these sizes are design starting points, not fixed pixels. Never shrink a score to illegibility to fit one line: show abbreviated labels or use two lines.

## 3. Navigation and screen designs

### Home

- Upper half: compact 502 wordmark, a simple original card motif, one-sentence promise: “Play 502 against the bot.”
- Primary large button: **Play vs Bot**. Secondary text buttons: **How to Play** and **History**. Keep the first play one tap away; no mandatory naming, account, settings, or tutorial carousel.
- If Firebase history is unavailable, starting the game still works. History shows a real loading/error/empty state rather than a made-up list.

### Game table

Top-to-bottom composition inside safe areas:

1. **Compact header:** back/menu, `Round 3`, human score and bot score toward 502. Use clear names `You` and `Bot`; avoid a progress bar that implies higher score is good. A short label says **Lower score wins** near scores or in help.
2. **Bot zone:** face-down card motif and an exact count such as `Bot · 5 cards`. No bot card ranks or accidental previews. During a bot turn, mark this zone with **Bot's turn** text.
3. **Table center:** one large top discard and one draw pile with count/availability; a distinct active-suit pill always says, for example, `Active suit: Diamonds ♦`. After a Jack, say `Bot called Diamonds ♦` or `You called Diamonds ♦`. The physical Jack keeps its printed suit on its face.
4. **Action/status strip:** one persistent, short event line and one dominant action. Typical `Your turn · Match suit or rank` plus `Draw 1`; during a pending 2, `Draw 4 or play any 2` plus `Draw 4`; during a pending 8, `Play any 8 or accept the skip` plus `Accept skip`. The action's label must match the engine's actual effect.
5. **Human hand:** face-up cards in a horizontally scrolling, nonoverlapping strip anchored near the bottom, with enough visible card width to identify each rank and suit. A hint such as `Swipe for more cards · 12 in hand` appears when it overflows. The strip can be swiped without triggering a card play. Leave the primary action reachable while browsing cards.

Use a compact layout on narrow/short phones: reduce decorative gaps and bot-card decoration first; keep top discard, active suit, action, and hand present. A hand can grow well beyond seven from penalties. Do not compress a 20-card hand into tiny overlapping targets; scroll and retain individual hit areas. If a card list is virtualized, preserve accessible order, stable card IDs, and selection after scrolling. Portrait is the baseline; support landscape only if it can be verified and does not distort the table.

### Suit choice after Jack

Show a focused sheet or dialog with title **Choose a suit**, four separate options labeled `Clubs ♣`, `Diamonds ♦`, `Hearts ♥`, `Spades ♠`, and a **Call [suit]** confirmation. Identify the selected option with shape/checkmark and accessible state, not color alone. No bot move starts until confirmed. If the Jack emptied the hand, show the result directly and do not open a sheet.

### Round result and match result

The round result is a full readable view, not a vanishing toast. Headline `You won the round` or `Bot won the round`; subline `7♥ ended the round` or `Hand emptied`. Show a two-row score breakdown:

| Player | This round | Total |
| --- | ---: | ---: |
| You | +160 | 475 |
| Bot | +35 | 280 |

These numbers are **illustrative UI data only**; the engine supplies actual values. If both remain below 502, say who starts next because they scored fewer points, then offer **Next round**. If the threshold ends the match, proceed to an explicit match result with final totals and the actual winner. A 7♥ round winner may be eliminated by their own cumulative total, as observed in live reference play; explain that in plain text rather than showing conflicting trophies. For both at or above 502, state that the lower final total wins; exact equal-total fallback is documented in `reference-rules.md`.

The final screen includes **Play again**, **History**, and a save status such as `Saving result…`, `Saved to history`, or `Could not save · Retry`. A failed network save does not erase the result or block replay. Avoid duplicate history entries on retry; implementation belongs in `score-history-firebase.md`.

### History and How to Play

History lists actual completed matches with date, winner, `You` and `Bot` totals, and round count. Use a simple latest-first list, a helpful empty state, visible retry on failure, and no claim of cloud sync until a save is confirmed. Exact identity and database ownership are deferred to the Firebase spec.

How to Play is a concise in-app reference with collapsible or short sections: **Goal**, **Your turn**, **Special cards**, **Round scores**, **Winning a match**. Highlight `7♥` versus a full match win and `Accept skip` versus drawing. It is original explanatory text for the mobile game; it does not recreate the website guide or add voice/chat.

## 4. Interaction state matrix

| Engine state | Primary action label | Card affordance | Persistent message |
| --- | --- | --- | --- |
| Your normal turn | `Draw 1` | Mark legal cards with a small outline/dot; do not hide other cards. | `Your turn · Match suit or rank` |
| Pending 2 | `Draw N` | Only 2s are actionable, regardless of suit. | `N-card penalty · Play any 2 or draw N` |
| Pending A♠ | `Draw 5` | Only Aces actionable. | `Ace penalty · Play any Ace or draw 5` |
| Pending 8 | `Accept skip` | Only 8s actionable. | `Play any 8 or skip this turn · No cards drawn` |
| Jack suit choice | `Call [suit]` after selecting | Hand and draw action unavailable until choice. | `Choose the next active suit` |
| Bot turn | No human action | Human cards remain visible but inactive. | `Bot's turn`, followed by its last visible action. |
| Round or match ended | `Next round` or `Play again` | Table interaction unavailable. | Result remains readable until player proceeds. |

An unavailable card can remain tappable for a short explanatory message (`Not a suit or rank match` / `Answer with a 2 or draw 4`) if that improves discoverability, but it must not change game state. Prevent rapid double taps by accepting one committed action for a state version; visual disabling is secondary to engine validation. A voluntary ordinary draw remains possible even if some cards are playable. If the draw pile is empty and cannot be recycled, show the engine's legal play/pass fallback rather than a dead button.

## 5. Motion and feedback plan

| Event | Small visual treatment | Required nonvisual/readable treatment |
| --- | --- | --- |
| Valid card tap | Lift/tilt about 100–140 ms; committed card glides to discard in about 240–320 ms with a small turn and scale settle. | Top card, hand count, and event line update immediately from engine state. |
| Draw | Card-back travels from draw pile to hand in about 220–300 ms; never reveal a bot draw. | `You drew 1` or `Bot drew 1`; penalty amount when applicable. |
| 2/A♠ response | Penalty badge springs once as the amount changes; an Ace draw-five has one brief impact pulse. | Explicit `Draw N` or `Draw 5` and the current response choice remain visible. |
| 8 response | Skip status slides into place once; countered 8 gets a matching short cue. | `Play any 8 or skip this turn` or `Skip accepted · 0 cards`. |
| Jack | Suit choice confirms with a short pill color/label transition, about 180–240 ms. | Named demanded suit persists until changed by play. |
| 7♥ and round result | One restrained red/gold accent, then a score-card entrance; no trophy unless the match winner is actually known. | Persistent round breakdown, even if the 7♥ player still has points. |
| Match result | A single short celebratory flourish, about 500–800 ms; no perpetual confetti. | Match winner and final scores are visible immediately and stay readable. |

These times are design targets, not rule timers. Animate transform/opacity on the cards and badges; avoid relayout of a full hand each frame. Allow multiple card counts, but limit simultaneous visual effects to the acted-on card and one status cue. Do not chain animations to decide the next actor or delay a screen reader's access to the result. Respect system reduced motion: skip travel, pulses, and celebration, show the final state immediately, and preserve all labels. Cancel stale effects on restart, navigation, or backgrounding. Sound and haptics are optional, off by default unless deliberately designed and tested; text always carries the information.

**Animation decision:** use **React Native Reanimated** for this app's component-built motion. The instructor did not mandate a particular animation website, and the user chose the option with the strongest control over polished card movement. Use Reanimated's shared values and animated styles for visual state only; the game engine commits first, and the resulting event triggers motion. Start with Reanimated and its required `react-native-worklets` dependency; add another runtime or external animation asset only for a proven design need. Explain these two dependencies and one card effect during the demo.

## 6. Accessibility details

- Target at least **48 × 48 dp** touch areas for controls and individual cards on Android; use the same comfortable target as a cross-platform design baseline. Preserve spacing so adjacent cards cannot trigger each other accidentally.
- Label a card accessibly with rank, suit, status, and action, for example `Seven of Hearts, playable, double tap to play`. The visual card shows a conventional rank and suit icon; suit name appears in the active-suit and selection UI.
- Announce turn changes, demanded suit, penalty amount, and round/match results. Avoid announcing the bot's hidden card identity when it draws. Focus should move to the suit-choice title when opened and the result heading when a round ends.
- Do not communicate actionability or wins by teal/coral/gold alone: use words, shapes, outlines, and checks. Keep a visible focus/pressed state and screen reader states for selected suits.
- Test large text, VoiceOver, TalkBack, reduced motion, and narrower screens. Text can wrap; critical controls must not be clipped behind safe areas or the system navigation bar.
- Error and save messages remain visible long enough to read. A transient toast cannot be the only way to understand an invalid action or failed history save.

## 7. UX acceptance checks

1. A first-time player can find **Play vs Bot** and identify who starts in one glance.
2. With seven cards and with 20+ cards, individual cards remain readable, selectable, and scrollable without accidental play.
3. In each pending state, the exact forced choice and draw amount are visible, and `Accept skip` adds no card.
4. After a Jack, the physical card and demanded active suit are both unambiguous; the turn waits for a human suit choice.
5. A 7♥ winner with cards remaining sees their own nonzero round points and, if applicable, a distinct losing match outcome at 502+.
6. A bot turn reveals only public action and hand count; repeated/fast taps cannot trigger an out-of-turn move.
7. Round score addition, new total, next-round starter, and final match result are readable without waiting for an animation.
8. Firebase history offers loading, saved, empty, failure, and retry states; core gameplay remains usable offline.
9. The main screens work on a narrow Android phone and an iPhone, with safe areas, larger text, screen reader, and reduced motion checked on both.
10. Review screenshots against the reference website: layout, colors, controls, and decorative assets should clearly be an original mobile design.

## Research basis

- [Apple: Designing for games](https://developer.apple.com/design/human-interface-guidelines/designing-for-games/) and [Onboarding](https://developer.apple.com/design/human-interface-guidelines/onboarding) favor quick, contextual learning and device-aware game interfaces.
- [Apple: Motion](https://developer.apple.com/design/human-interface-guidelines/motion) and [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility) inform status feedback, reduced motion, and persistent information.
- [Android: Accessibility](https://developer.android.com/design/ui/mobile/guides/foundations/accessibility) specifies the 48 dp touch target guidance.
- [W3C: WCAG 2.2 contrast minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) provides the 4.5:1 ordinary and 3:1 large text thresholds. [WCAG non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) informs meaningful UI boundaries.

The palette, timings, layout, and copy are **project design choices**. Validate them in the rendered React Native app, not solely in this specification.
