# 502 Card Duel — Complete Beginner's Guide

Welcome! If you are new to the **502** card game, React Native, Expo, or Firebase, this guide explains **everything from scratch** in plain English: every rule, every term, every file in the project, and how all the pieces connect together.

---

## 1. What Is This App?

**502 Card Duel** is a mobile card game for **Android, iOS, and Web** built with **React Native + Expo**.

- You play **1-on-1 against a local AI Bot** (no internet required to play).
- A **Match** is made up of multiple **Rounds**.
- **Goal:** Keep your score as **low** as possible. At the end of each round, any cards still stuck in your hand add **penalty points** to your total. If your total reaches **502 or more**, you are **eliminated** and the other player wins the match!

---

## 2. Beginner Glossary (All Terms Explained)

| Term | Plain-English Meaning |
| --- | --- |
| **Standard 52-Card Deck** | 4 suits (`♣` Clubs, `♦` Diamonds, `♥` Hearts, `♠` Spades) × 13 ranks (`A, 2, 3, 4, 5, 6, 7, 8, 9, 10, J, Q, K`). No Jokers. |
| **Hand** | The cards you are currently holding. |
| **Draw Pile** | The face-down stack of cards you draw from. |
| **Discard Pile** | The face-up stack in the center of the table. You match the **top card** of this pile. |
| **Active Suit** | The suit you must match right now. Usually it is the suit of the top discard card—**except** after a **Jack**, when the player who played the Jack chooses a new Active Suit. |
| **Wild Card** | A card (`Jack` or `7♥`) that can be played on **any** normal turn regardless of suit or rank. |
| **Pending Effect** | A special attack (`2`, `A♠`, or `8`) waiting for the next player to either **counter** or **accept**. While an effect is pending, you cannot play ordinary cards or wilds. |
| **Round vs. Match** | A **Round** ends when one player empties their hand or plays `7♥`. A **Match** is the whole game across rounds until someone hits `502+`. |
| **Penalty Points** | Points added to your score for cards still in your hand when a round ends. **Lower is better.** |
| **Rules Engine (`engine.ts`)** | Pure TypeScript code that enforces every game rule, validates moves, and calculates scores. |
| **Expo Router** | The navigation system that turns files inside `app/` into screens (`/`, `/game`, `/rules`, `/history`). |
| **Anonymous Auth** | Firebase silently gives each app installation a unique user ID (`uid`) without requiring a login form, email, or password. |
| **Outbox (`outbox.ts`)** | A local saving queue on your phone (`AsyncStorage`). It saves finished match scores locally *before* uploading to Firebase so offline results are never lost. |

---

## 3. Complete Rules of 502

### A. Starting a Round
1. A fresh 52-card deck is shuffled.
2. Each player (**You** and **Bot**) is dealt **7 cards**.
3. One card is flipped face-up to start the **Discard Pile**.
   - **Opening filter:** If that first card is a **2, Jack, Ace, or 7♥**, it is tucked at the bottom of the draw pile and another card is revealed.
   - An opening **8** *is* allowed and does **not** skip anyone's turn.
4. **Who starts?**
   - In **Round 1**, **You** always go first.
   - In **Round 2+**, the player who gained **fewer points in the previous round** goes first (even if they didn't win that round!). If tied, the previous round winner starts (project fallback).

### B. Normal Turn (No Pending Effect)
On your turn, you do **one** of two things:
1. **Play 1 legal card:**
   - Its **suit** matches the **Active Suit**, **OR**
   - Its **rank** matches the **top discard card's rank**, **OR**
   - It is a **Wild Card** (`Jack` or `7♥`).
2. **Draw 1 card (`Draw 1`):**
   - You can draw voluntarily **even if you have a playable card**.
   - Drawing **immediately ends your turn**—you cannot play the card you just drew until your next turn.

### C. Special Cards
| Card | When Played | What Happens Next |
| --- | --- | --- |
| **2** (any suit) | Must match suit/rank on a normal turn. | Creates a **+2 draw penalty**. Next player can either play **any other 2** (stacking the penalty: `2 → 4 → 6 → 8`) or tap **Draw N** to take all cards and end their turn. |
| **A♠** (Ace of Spades) | Must match Spades or Ace on a normal turn. | Creates a **fixed +5 draw penalty**. Next player can pass it with **any Ace** (`A♥, A♦, A♣`), keeping the penalty at **5** (it does *not* become 10), or tap **Draw 5** and end their turn. *(Other Aces are normal cards outside of countering `A♠`.)* |
| **8** (any suit) | Must match suit/rank on a normal turn. | Threatens a **Skip**. Next player can counter with **any 8** to bounce the skip back, or tap **Accept skip**—which draws **0 cards** and gives the turn back to the player who played the last 8. |
| **Jack** (any suit) | **Wild** on a normal turn. | You **choose the next Active Suit** (`♣`, `♦`, `♥`, `♠`) before the Bot can play. *(If a Jack is your very last card, the round ends immediately with no suit choice.)* |
| **7♥** (7 of Hearts) | **Wild** on a normal turn. | **Immediately ends the round** and makes you the **round winner**, even if you still have cards left in your hand. *(Those remaining cards still add points to your score!)* |

> **Important:** Pending effects (`2`, `A♠`, `8`) override normal turns. You **cannot** play a `Jack` or `7♥` to cancel a pending penalty or skip.

### D. Ending a Round & Scoring
A round ends as soon as a player:
- Plays their **last card** (`Hand emptied`), **OR**
- Plays **7♥**.

**Final-card exception:** If your very last card is a **2** or **A♠**, the opponent **must draw the penalty** (`+2` or `+5`, or any stacked amount) *without countering* **before** scores are counted!

**Penalty Points (for cards still in hand at round end):**

| Cards Still in Hand | Points Each |
| --- | ---: |
| `7♥` or `A♠` | **100** |
| Any `2`, `8`, or `Jack` | **30** |
| `A♥`, `A♦`, `A♣` | **20** |
| Any `10`, `Q`, or `K` | **10** |
| Any `3`, `4`, `5`, `6`, `9`, or `7♣ / 7♦ / 7♠` | **5** |

*Example:* Holding `A♠ + J♦ + 4♣` at the end of a round adds `100 + 30 + 5 = 135` points.

### E. Winning the Match (502 Elimination)
- After adding round points to each player's total:
  - **Both under 502:** Match continues to the next round.
  - **One player ≥ 502:** That player is eliminated and the **other player wins**.
  - **Important edge case:** Even if you **win the round** with `7♥`, if your own remaining cards push your total to **502+**, **you are eliminated** and lose the match (matching the live reference game).
  - **Both ≥ 502 in the same round:** The player with the **lower** total wins. (If tied, the round winner wins—project fallback.)

### F. Running Out of Cards
- If the Draw Pile runs empty, the **top Discard card stays on the table**, and all older discards are shuffled into a new Draw Pile.
- **Fallback if no cards exist to recycle:** If a penalty asks for more cards than exist outside hands, the player draws every available card once and the remainder clears. If an ordinary draw is impossible, you must play a legal card or pass without drawing.

---

## 4. Full Folder Tree & What Each File Does

```text
502-mobile-game-main/
├── .env                        # (Local only, gitignored) Your 4 Firebase web config keys
├── .env.example                # Template showing the 4 EXPO_PUBLIC_FIREBASE_* variable names
├── .gitignore                  # Tells Git to ignore node_modules/, .env, .expo/, dist/, etc.
├── AGENTS.md                   # Engineering rules and guardrails for AI coding assistants
├── BEGINNER_GUIDE.md           # This beginner-friendly guide
├── README.md                   # Project overview, setup commands, dependencies, and viva notes
├── app.json                    # Expo app name ("502 Card Duel"), icon, dark style, bundle IDs
├── firebase.json               # Points Firebase CLI/emulators to firestore.rules and ports
├── firestore.rules             # Cloud Firestore security rules (owner-only, validated, immutable)
├── package.json                # Project scripts (start, test, typecheck) and all dependencies
├── package-lock.json           # Exact locked versions of every npm package
├── playwright.config.mjs       # Browser end-to-end test configuration (Microsoft Edge, 390×844)
├── tsconfig.json               # TypeScript strict-mode compiler settings
│
├── app/                        # Expo Router screens (each file = a route/screen)
│   ├── _layout.tsx             # Root wrapper: SafeAreaProvider, StatusBar, MatchProvider, Stack
│   ├── index.tsx               # Home screen ("/" — Play vs Bot, How to Play, History)
│   ├── game.tsx                # Main game screen ("/game" — Table, Hand, Suit Picker, Results)
│   ├── rules.tsx               # How to Play screen ("/rules" — concise rules reference)
│   └── history.tsx             # Match History screen ("/history" — pending + Firebase matches)
│
├── src/                        # Application logic, UI components, and Firebase integration
│   ├── components/
│   │   └── ui.tsx              # Reusable UI: colors, Button, Panel, Card, Motion, DrawFeedback
│   ├── game/
│   │   ├── engine.ts           # Pure 502 rules engine (deck, shuffle, legalActions, applyAction, scoring)
│   │   ├── bot.ts              # AI Bot: observe() hides human cards; chooseBotAction() picks moves
│   │   └── MatchProvider.tsx   # React controller: state, version guard, bot timer, save trigger
│   └── history/
│       ├── outbox.ts           # Local AsyncStorage queue ("502-outbox-v1") + serialized retry logic
│       ├── firebase.ts         # Firebase JS SDK setup (Anonymous Auth + Firestore read/write)
│       └── firebase-auth.d.ts  # TypeScript declaration for getReactNativePersistence
│
├── assets/
│   └── icon.png                # App launcher icon
├── scripts/
│   └── create-icon.ps1         # PowerShell script that generated assets/icon.png
│
├── tests/                      # Automated verification suite
│   ├── engine.test.ts          # Deterministic tests for G01–G23 rules & edge cases
│   ├── bot.test.ts             # Tests for bot fairness (B01–B08) + 100 full simulated matches
│   ├── history.test.ts         # Tests for local outbox persistence, retries, and UID binding
│   ├── firestore.rules.mjs     # Firebase Emulator security rules test (owner vs unauthorized)
│   └── browser/
│       ├── game.spec.mjs       # Playwright full-match UI clickthrough & replay test
│       └── accessibility.spec.mjs # Reduced-motion, double-tap, and Rules-pause test
│
└── docs/                       # Detailed specifications and captured browser evidence
    ├── assignment-scope.md     # Course rubric, scope boundaries, and deliverables
    ├── reference-rules.md      # Authoritative 502 rules & observed vs fallback evidence
    ├── game-design.md          # Player journey and interaction design
    ├── ai-opponent.md          # Bot information hiding and scoring heuristic design
    ├── ui-ux.md                # Colors, typography, layout, accessibility, and motion spec
    ├── architecture.md         # Module boundaries and state-version architecture
    ├── assets.md               # Asset provenance and originality notes
    ├── testing.md              # G/B/U/F test matrix
    ├── submission-and-viva.md  # Viva questions, demo steps, and rubric checklist
    ├── score-history-firebase.md # Firestore schema, Anonymous Auth, and outbox spec
    ├── implementation-status.md # Log of executed checks and remaining native/cloud checks
    └── evidence/               # Browser screenshots and WebM gameplay backup video
```

---

## 5. The Most Important Files (And Why They Matter)

If someone asks you to explain the project in a viva or code walkthrough, focus on these **7 core files**:

1. **`src/game/engine.ts` — The Brain (Pure Rules)**
   - Has **zero** React, UI, or Firebase imports.
   - `deal(matchId, seed)` creates 52 cards, shuffles deterministically, deals 7 each, and filters the opening discard.
   - `legalActions(state, actor)` returns every legal move right now (so neither human nor bot can ever make an illegal move).
   - `applyAction(state, actor, action, expectedRevision)` validates the turn, updates hands/piles, resolves `2`/`A♠`/`8`/`J`/`7♥`, computes `handPoints()`, and checks `502` elimination. It returns a brand-new immutable `State` (never mutates old state).

2. **`src/game/bot.ts` — The AI Opponent (Fair & Deterministic)**
   - `observe(state)` creates a restricted `Observation` containing **only** the bot's own hand and public table info (top card, active suit, human card count, scores). It **never** sees the human's cards or draw pile order, so it cannot cheat.
   - `chooseBotAction(obs)` scores each legal play (preferring high-penalty cards, matching suits, and holding `7♥` until safe) and returns one legal `Action`.

3. **`src/game/MatchProvider.tsx` — The Match Controller (Glue Layer)**
   - Connects React screens to `engine.ts`, `bot.ts`, and `firebase.ts`.
   - Uses `version(state)` (`matchId:round:revision:actor`) to reject stale or double-tap actions.
   - Schedules the bot's move after a `650ms` delay, and **cancels** it if you navigate away (e.g., to Rules) or background the app.
   - When `state.phase === "match"`, it freezes `completedAt` and triggers `history.enqueue()` + `retry()`.

4. **`app/game.tsx` — The Game Table & Result Views**
   - Renders the HUD (`Round`, `Menu`, `You X · Bot Y`), Bot pill, center `DISCARD` / `DRAW PILE` mat, `Active suit` pill, status card, and horizontally scrolling hand.
   - Handles the **Match menu** modal, **Choose a suit** modal, Android hardware Back confirmation (`BackHandler`), and **Round / Match Result** screens.

5. **`src/components/ui.tsx` — The Design System & Animations**
   - Holds the Midnight Card Room `colors` palette, `Card` component (corner indices, special pills, playable glow, card back), `Button`, `Panel`, `Announce` (screen-reader announcements), and Reanimated `Motion` / `DrawFeedback`.
   - Animations **only observe** committed state changes (`event={token}`) and respect system **Reduced Motion** (`useReducedMotion()`).

6. **`src/history/outbox.ts` + `src/history/firebase.ts` — Score History & Offline Reliability**
   - `outbox.ts` stores finished match summaries in `AsyncStorage` under `"502-outbox-v1"` before trying to upload, binds each record to one `ownerUid`, and prevents duplicate concurrent writes.
   - `firebase.ts` lazily initializes Firebase Auth + Firestore, signs in anonymously once, writes to `users/{uid}/matches/{matchId}`, and reads the latest 50 matches.

7. **`firestore.rules` — Database Security**
   - Enforces on Firebase's servers that only the logged-in anonymous user (`request.auth.uid == userId`) can read/create their own matches, validates all 8 fields and score ranges (`0..10000`), allows identical retries, and blocks all deletes.

---

## 6. How Navigation Works (`Expo Router`)

Expo Router uses **file-based routing** inside the `app/` folder:

- `app/_layout.tsx` wraps the entire app in `<SafeAreaProvider>` and `<MatchProvider>`, then renders `<Stack screenOptions={{ headerShown: false, gestureEnabled: false }} />`.
  - Because `MatchProvider` sits in `_layout.tsx`, **your match state stays alive** when you switch screens!
- `app/index.tsx` → `/` (**Home**): Tapping **Play vs Bot** calls `restart()` and `router.push("/game")`.
- `app/game.tsx` → `/game` (**Game**):
  - Uses `useFocusEffect` to call `setActive(true)` when focused and `setActive(false)` when you open **How to Play** (`/rules`) mid-match—pausing the bot cleanly without losing your game!
  - Uses `BackHandler` on Android to show a *"Leave match?"* confirmation alert before discarding an active game.
- `app/rules.tsx` → `/rules` (**How to Play**): `router.back()` returns right back to your paused match or Home.
- `app/history.tsx` → `/history` (**Match History**): Fetches saved records and pending local records, then `router.back()` returns.

---

## 7. How Gameplay Flows (Step-by-Step)

1. **You tap a playable card** in `app/game.tsx`.
2. `game.tsx` calls `send({ type: "play", card })` → `MatchProvider.dispatch("human", action, token)`.
3. `MatchProvider` checks `version(s) === token`, then calls `applyAction(s, "human", action, s.revision)` in `engine.ts`.
4. `engine.ts` verifies the move is in `legalActions()`, moves the card to `discard`, applies any special effect (`2`, `A♠`, `8`, `J`, `7♥`), increments `revision`, and returns the new `State`.
5. `MatchProvider` updates React state (`setState(result.state)`).
6. **UI & Animations react:** `Motion` sees the new `token` / `top` card and plays a short slide/scale animation (skipped if Reduced Motion is enabled).
7. **Bot's turn:** If `state.actor === "bot"` and the screen is active & foregrounded, `MatchProvider` waits `650ms`, calls `chooseBotAction(observe(state))`, and dispatches the bot's move through the **exact same** `applyAction()` function!

---

## 8. How Firebase Score History Works

1. **No login screen:** The first time Firebase is needed, `uid()` in `src/history/firebase.ts` checks for a saved anonymous user (`AsyncStorage` on mobile, `browserLocalPersistence` on web). If none exists, it calls `signInAnonymously(auth)` silently.
2. **Match ends:** `MatchProvider` detects `state.phase === "match"` and builds a `MatchRecord` (`schemaVersion: 1`, `matchId`, `completedAt`, `winner`, `humanScore`, `botScore`, `roundCount`).
3. **Save locally first:** `history.enqueue(record)` saves it to `AsyncStorage` (`502-outbox-v1`). Even if you have no internet, the match is **not lost**.
4. **Upload to Firestore:** `history.retry(matchId)` writes the document to:
   ```text
   users/{anonymousUid}/matches/{matchId}
   ```
   - Using `setDoc` with the fixed `matchId` (instead of `addDoc`) means retrying never creates duplicate documents.
   - `firestore.rules` checks `request.auth.uid == userId` and verifies all 8 fields are valid.
   - Only after Firestore confirms the write does `outbox.ts` remove the item from `AsyncStorage`.
5. **History screen (`app/history.tsx`):** Shows **Not yet synced** (items still in `AsyncStorage`) separately from **Saved in Firebase** (top 50 server records sorted newest-first), with a **Refresh / Retry pending** button.

---

## 9. Quick Commands Reference

| What you want to do | Command |
| --- | --- |
| Start on phone via **Expo Go** (works on campus Wi-Fi) | `npx expo start --tunnel --clear` |
| Start on laptop **web browser** | `npm run web` |
| Run all **15 unit & simulation tests** | `npm test` |
| Run **TypeScript strict type check** | `npm run typecheck` |
| Run **Firestore security rules tests** (local emulator) | `npm run test:rules` |
