# 502 Card Duel

Original React Native / Expo game for **one human versus one local bot**. Rules follow [the playable reference](https://502-game.vercel.app/) and [the authoritative specification](docs/reference-rules.md). No reference artwork is used.

The engine, bot, screens, Reanimated feedback and Firestore/outbox adapter are implemented. A full browser UI match/replay test passes. **Native device and real Firebase verification remain pending.** See [execution evidence](docs/implementation-status.md); do not treat source completion as completed course evidence.

Repository: [Maryam-amjad4/502-mobile-game](https://github.com/Maryam-amjad4/502-mobile-game), private. Grant the instructor access before GCR submission. The workspace began without Git; it now has a `main` branch and `origin` remote.

The pushed app source was verified from a **clean GitHub clone**: `npm ci`, all 15 tests, strict types, and a fresh Expo web launch with actual start/draw interaction passed. The later verification-documentation commit does not change app code.

## Install and run

Developed on Windows with Node **24.18.0**, npm **11.16.0**, Expo **58.0.26**, React **19.3.0**, React Native **0.88.1**. Expo 58 supports Node `^22.13.0 || ^24.3.0 || ^26.0.0 || >=27.0.0`.

```sh
npm ci
npm start
npm run android
npm run ios
npm run web
```

Use a compatible Expo Go app or development build with the QR code from `npm start`. Android launch requires a running emulator or USB-debugging phone. The `ios` shortcut needs macOS/Xcode; on Windows use a real iPhone connected through Expo. Check that Expo Go supports SDK 58. No signed native build or EAS account setup is claimed. The web target is a development check, not native platform evidence.

```sh
npm test
npm run typecheck
npx expo install --check
npx expo export --platform all
npm run test:rules
npm run test:web
```

Tests use Node's native TypeScript stripping/test runner for the independent engine, bot and outbox. **Executed:** 15 pure tests passed, including 100 simulated complete matches / 33,874 actions; strict TypeScript 6.0.3 passed; Expo dependency check passed; Android/iOS/web exports passed; local Firestore security test passed; browser full-match/replay/history test passed (6 rounds, 89 human moves, 6 suit calls, 13 special responses). A separate reduced-motion/double-tap/Rules-pause browser test also passed. Exports do not prove native execution, and emulator tests do not prove deployed cloud behavior.

Active matches live in memory: process death discards unfinished play; pending completed results survive through AsyncStorage. Rules can be opened without resetting play. Leaving/restarting asks before discarding the active match. The web test uses installed Microsoft Edge and requires `npx playwright install ffmpeg` for recording. Restart Metro after installing/changing dependencies if its server becomes unresponsive.

## Firebase configuration and verification

1. Create a **Spark** Firebase project without attaching billing. Register a web app, enable Anonymous Authentication, and create the default Cloud Firestore database.
2. Copy [.env.example](.env.example) to `.env` and enter the four web client config values. Restart Expo. These identifiers are public in the client bundle; never include service-account keys, private tokens or signing secrets.
3. Run `npx firebase login`, then `npx firebase deploy --only firestore:rules --project YOUR_PROJECT_ID`. Use the checked-in restrictive rules on the same project used by the app. Run `npm run test:rules` with **Java 21+** on PATH. The CLI downloads a local emulator on first use. A temporary portable Java 21 was used for this workspace's successful rules run; system Java remains version 17.
4. Complete a match online, inspect `users/{uid}/matches/{matchId}` in the console, and refresh History. Restart the app and verify identity restoration/history. Test offline completion, app restart, reconnection/retry and duplicate identical retry on Android and iOS.

Only completed matches save. Completion time and ID are frozen; the local outbox is persisted **before** network save. An item binds to one UID and cannot silently move to another. Concurrent retries serialize by match ID. Only backend confirmation yields “Saved to history”; pending rows are separate from the latest 50 server-fetched records. Core play works without configuration/network. Firestore JS durable offline cache is not promised. Reinstalling/clearing app data may lose the anonymous UID and access to old history. Rules protect ownership/schema and immutable retries, not the truth of client-reported scores.

No real project, deployed rules or successful cloud write/read is claimed until recorded in the evidence log.

## Gameplay and viva notes

- Match the effective suit or top rank; Jack and 7♥ are wild only without a pending effect. Voluntary draw ends the turn.
- 2s stack by two. A♠ passes a fixed five through any Ace. An 8 can be countered or accepted as a **zero-card skip**.
- Jack waits for a confirmed suit unless it empties the hand. A final 2/A♠ forces the opponent's draw before scoring without a counter. 7♥ ends the round but remaining cards score.
- Scores are penalties. A round winner can reach 502 and lose the match: this follows **observed gameplay**, despite conflicting written reference pages. The lower scorer of the previous round starts next.
- Both crossing uses the lower total. Exact total/round-score ties and physical draw shortages use the documented **project fallbacks**, not claimed reference observations.
- The engine owns all legal actions and immutable transitions. Screens and bot use the same transition. Bot observation excludes human card identities, draw pile and seed. Its numeric heuristic is an original strategy.
- The controller checks match/round/revision, focus and foreground before bot dispatch. Reanimated transforms/opacity respond to committed events; animation completion never gates or dispatches a move. System reduced motion keeps immediate final presentation.

## Dependency explanations

| Direct dependency | Purpose |
| --- | --- |
| `expo`, `react`, `react-native` | Expo runtime and native rendering/components. |
| `expo-router` | Home, game, rules and history routes. |
| `expo-constants`, `expo-linking` | Expo/Router runtime metadata and link integration. |
| `react-native-screens` | Router native-screen support. |
| `react-native-safe-area-context` | Insets around notches and navigation areas. |
| `react-native-reanimated` | Cosmetic card, status and result feedback. |
| `react-native-worklets` | Reanimated's required execution dependency. |
| `expo-crypto` | Stable fresh match UUID and shuffle seed. |
| `@react-native-async-storage/async-storage` | Anonymous Auth persistence and pending-result outbox. |
| `firebase` | Modular anonymous Auth and Firestore client; no Admin SDK. |
| `expo-status-bar` | Light status-bar content over the dark app. |
| `react-dom`, `react-native-web` | Browser development target. |
| `typescript`, `@types/react`, `@types/node` (dev) | Strict source/test type checks. |
| `@firebase/rules-unit-testing`, `firebase-tools` (dev) | Client security-rule tests, emulator and deployment CLI. |
| `prettier` (dev) | Consistent readable source formatting. |
| `@playwright/test` (dev) | Real browser smoke test and browser-only screenshots/video using installed Microsoft Edge. Run `npx playwright install ffmpeg` once for video. On another OS, adapt the browser channel and install its supported browser. |

Exact versions are in the lockfile. Use `npx expo install` for SDK-compatible native packages. No downloaded fonts, animations, reference artwork, analytics, chat or multiplayer libraries are used.

## Every retained file

| File | Purpose |
| --- | --- |
| [AGENTS.md](AGENTS.md) | Project implementation/reporting instructions. |
| [README.md](README.md) | Setup, dependencies, file walkthrough and limitations. |
| [package.json](package.json) | Commands and runtime/development dependencies. |
| [package-lock.json](package-lock.json) | Exact reproducible npm dependency resolution. |
| [app.json](app.json) | Expo identity, launcher icon and platform configuration. |
| [tsconfig.json](tsconfig.json) | Strict Expo TypeScript settings and indexed-access checks. |
| [playwright.config.mjs](playwright.config.mjs) | Headless Edge, phone viewport, web server, timeout and browser recording settings. |
| [.gitignore](.gitignore) | Excludes dependencies, env values and generated bundles/native files. |
| [.env.example](.env.example) | Public Firebase configuration names. |
| [firebase.json](firebase.json) | Rules location and local emulator ports. |
| [firestore.rules](firestore.rules) | Owner-only validated immutable match history. |
| [app/_layout.tsx](app/_layout.tsx) | Route stack, safe areas, status bar and match provider. |
| [app/index.tsx](app/index.tsx) | Home and fresh-match entry. |
| [app/game.tsx](app/game.tsx) | Table, hand, menu, suit picker and persistent result views. |
| [app/rules.tsx](app/rules.tsx) | Original concise How to Play. |
| [app/history.tsx](app/history.tsx) | Server/pending results and loading/error/empty/retry UI. |
| [src/game/engine.ts](src/game/engine.ts) | Cards, shuffle/deal, legal actions, transitions, scoring and invariants. |
| [src/game/bot.ts](src/game/bot.ts) | Restricted observation and deterministic legal-move heuristic. |
| [src/game/MatchProvider.tsx](src/game/MatchProvider.tsx) | State/version guards, lifecycle, bot pacing and save trigger. |
| [src/components/ui.tsx](src/components/ui.tsx) | Palette, cards, controls, announcements and cosmetic motion. |
| [src/history/outbox.ts](src/history/outbox.ts) | Durable enqueue, UID binding, serialized retry and adapter interfaces. |
| [src/history/firebase.ts](src/history/firebase.ts) | Lazy Auth/Firestore initialization and real server operations. |
| [src/history/firebase-auth.d.ts](src/history/firebase-auth.d.ts) | Declares the installed Firebase RN persistence export omitted by its top-level public type facade. |
| [tests/engine.test.ts](tests/engine.test.ts) | Deterministic G-rule scenarios. |
| [tests/bot.test.ts](tests/bot.test.ts) | Bot policy/information tests and 100 complete simulated matches. |
| [tests/history.test.ts](tests/history.test.ts) | Local retry/recreation/UID tests, not cloud evidence. |
| [tests/firestore.rules.mjs](tests/firestore.rules.mjs) | Client security-rule acceptance/denial assertions. |
| [tests/browser/game.spec.mjs](tests/browser/game.spec.mjs) | Clicks through an ordinary shuffled full match, results, replay and pending-history reload in the browser. |
| [tests/browser/accessibility.spec.mjs](tests/browser/accessibility.spec.mjs) | Browser reduced-motion play, repeated-draw protection and off-screen bot timer pause/resume; native screen readers remain unverified. |
| [scripts/create-icon.ps1](scripts/create-icon.ps1) | Original geometric launcher-image source using Windows System.Drawing. |
| [assets/icon.png](assets/icon.png) | Generated launcher image; native mask verification pending. |
| [docs/assignment-scope.md](docs/assignment-scope.md) | Course scope and rubric. |
| [docs/reference-rules.md](docs/reference-rules.md) | Gameplay authority and observed/written/fallback distinctions. |
| [docs/game-design.md](docs/game-design.md) | Player journey and interactions. |
| [docs/ai-opponent.md](docs/ai-opponent.md) | Bot information and numeric policy. |
| [docs/ui-ux.md](docs/ui-ux.md) | Mobile design, exact copy, accessibility and motion targets. |
| [docs/architecture.md](docs/architecture.md) | Architecture plan; the compact actual tree is listed above. |
| [docs/assets.md](docs/assets.md) | Asset guidance and actual inventory. |
| [docs/testing.md](docs/testing.md) | G/B/U/F acceptance requirements. |
| [docs/submission-and-viva.md](docs/submission-and-viva.md) | Demo, repository, media and printed-rubric checklist. |
| [docs/score-history-firebase.md](docs/score-history-firebase.md) | Schema, identity, outbox and security specification. |
| [docs/implementation-status.md](docs/implementation-status.md) | Executed checks and outstanding evidence. |
| [web-home.png](docs/evidence/web-home.png) | Actual browser Home screenshot. |
| [web-table.png](docs/evidence/web-table.png) | Actual browser table, scores, suit and hand screenshot. |
| [web-suit.png](docs/evidence/web-suit.png) | Actual browser Jack suit-choice screenshot. |
| [web-effect.png](docs/evidence/web-effect.png) | Actual browser special-response screenshot. |
| [web-round.png](docs/evidence/web-round.png) | Actual browser round score/result screenshot. |
| [web-match.png](docs/evidence/web-match.png) | Actual browser final result screenshot. |
| [web-history-pending.png](docs/evidence/web-history-pending.png) | Actual unsynced History screenshot; no cloud save claimed. |
| [web-gameplay.webm](docs/evidence/web-gameplay.webm) | Continuous automated browser gameplay/replay/history backup recording. |

Card components and launcher mark are original project-created work (22 November 2026). System fonts are used; no external artwork/font/animation asset was added. Expo Router ships standard navigation assets under its package license. Native glyphs and icon masks need device checks. Regenerate the icon on Windows with `powershell -ExecutionPolicy Bypass -File scripts/create-icon.ps1`.

The browser screenshots and 2:51 video are real captures of the app, automated through visible controls with a random deal. They are **browser-only backup evidence**, not native course evidence. The completed recorded match ended You 555 / Bot 290, Bot won. End-to-end video playback was verified. See the evidence log for limitations.

Dependency audit: a same-major gRPC override removes the reported high advisories, with emulator tests passing. The remaining production audit is 3 moderate advisories through Expo fingerprint/minimatch; all-dependency audit is 16 moderate, 0 high/critical. npm proposes an incompatible Expo 52 downgrade, so no forced downgrade was applied.

## Course handoff still required

Provide actual student names/registration numbers, grant instructor access to the private repository, and submit its URL. Finish Android/iOS full-match runs, 20+ card hands, accessibility, reduced motion, background/resume and Android Back checks. Firebase Console requires Google sign-in and CLI currently has no authorized account: configure/deploy the real project and verify save/read and identity restoration on both platforms. Capture native screenshots/video, rehearse every file, and print/fill the official rubric honestly. Browser checks do not substitute for native evidence; local outbox/emulator tests do not prove the Firebase bonus. Use `git rev-parse HEAD` for the handoff commit; its push result/hash is reported in the final handoff.
