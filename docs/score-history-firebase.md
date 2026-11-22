# 502 Mobile Game — Firebase Score History

**Status:** Implementation specification for the selected **+10 bonus**; no Firebase project, deployed rules, or successful write is claimed yet.  
**Decision:** **Cloud Firestore**, Firebase JavaScript SDK, Firebase **Anonymous Authentication**, and a small local pending-save outbox.  
**Platforms:** Expo on Android and iOS. Gameplay itself remains local and works without Firebase.  
**Relevant contracts:** [`architecture.md`](architecture.md), [`game-design.md`](game-design.md), [`ui-ux.md`](ui-ux.md), [`testing.md`](testing.md).

## 1. Why this product and identity model

The rubric accepts either Firestore or Realtime Database. Choose **Firestore** because a completed match is naturally one document with a stable ID, and a user's history can be queried by completion time with a small limit. The selected bonus needs a real stored result and a History screen, not live multiplayer syncing. Expo's Firebase JS SDK path supports Firestore and Authentication in Expo Go without a custom native Firebase build; use the SDK version compatible with the chosen Expo release.

Use an anonymous Firebase account created silently when network/authentication is available. There is **no phone OTP, email/password form, social login, or billing setup in the player flow**. Persist that anonymous session on the device via `initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) })`, using the actual AsyncStorage import form for the installed version. Initialize the Firebase app and Auth once, wait for restored auth state, and call `signInAnonymously` only when no account is present. Do not create a fresh anonymous user on each launch or History visit.

This history belongs to the anonymous **Firebase UID on this installation**. Reinstalling, clearing app data, or losing the stored anonymous credentials can lose access to the prior UID's history; it is **not cross-device account sync**. State that limitation in README and viva. Scores and results need no names, email, phone, voice, or chat data.

## 2. No-cost setup and limits

Create a separate Firebase project on the **Spark no-cost plan**, register a web app for the JS SDK configuration, enable Anonymous sign-in, create the project's default Firestore database, choose a suitable database region, and deploy the restrictive rules below. **Do not upgrade to Blaze or attach a billing account** for this student bonus unless the team independently decides it is necessary and understands the cost. Check the console's current plan before the demo.

As checked on **22 November 2026**, Firebase documents a Firestore free quota of **1 GiB storage, 50,000 document reads/day, and 20,000 writes/day**, with exactly one free database per project; features such as backups and TTL deletes can require billing. Spark shuts off a product when its no-cost quota is exhausted rather than silently billing on Spark. These are current published limits, not a guarantee about future terms. A small course demo is far below them, but use a 50-record page and avoid continuous unnecessary listeners/reads. Anonymous Auth is supported without a phone verification flow; creation and usage limits still apply.

Install only the needed dependencies after creating the Expo project: `firebase`, `@react-native-async-storage/async-storage`, and, if used for stable offline-created match IDs, `expo-crypto`. Use `npx expo install` for SDK-compatible packages. Expo's guide currently says its Firebase integration requires `firebase@12.0.0` or above; verify actual compatibility at install time. Do not install React Native Firebase, Admin SDK, phone-auth libraries, or analytics for this feature.

## 3. Collection and document schema

Store exactly one document per **completed match**, at:

`users/{uid}/matches/{matchId}`

`uid` is the persisted anonymous Auth UID. `matchId` is generated **once when a new match starts** (for example with Expo Crypto `randomUUID()`), retained through all rounds, and reused for retries. A restarted match receives a new ID. Do not call `addDoc` on each save attempt, because it creates duplicate IDs.

| Field | Type | Meaning and example |
| --- | --- | --- |
| `schemaVersion` | integer | `1`, to identify the record shape. |
| `matchId` | string | Same ID as document path; stable across retry. |
| `ownerUid` | string | Same UID as parent path and current Auth user. |
| `completedAt` | Firestore timestamp | Completion time captured **once** when match ends; used for latest-first display. Client time is display/sort data, not proof of when play occurred. |
| `winner` | string | `human` or `bot`, actual **match** winner after 502 resolution. |
| `humanScore` | integer | Human final cumulative penalty points, at least 0. |
| `botScore` | integer | Bot final cumulative penalty points, at least 0. |
| `roundCount` | integer | Number of completed rounds, at least 1. |

Do not store a player's hidden hand, draw pile, bot seed, transient card state, or a fabricated `winner` based only on who played 7♥. Final scores can exceed 502; do not clamp them. The History row displays local date/time, winner, both final scores, and round count. For this rubric, per-round details are optional and **excluded from version 1** to keep the schema and security checks small. If later added, version the schema and update rules/tests together.

## 4. Security rules baseline

Commit `firestore.rules` in the project and deploy it to the **same Firebase project** used by the demo. This is a proposed ruleset to validate in the Emulator Suite and then deploy; it is not a claim that it has been executed. Parent documents under `users/{uid}` are unnecessary. Unmatched paths are denied by default.

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/matches/{matchId} {
      function isOwner() {
        return request.auth != null && request.auth.uid == userId;
      }

      function validMatch() {
        let d = request.resource.data;
        return d.keys().hasAll([
            'schemaVersion', 'matchId', 'ownerUid', 'completedAt',
            'winner', 'humanScore', 'botScore', 'roundCount'
          ])
          && d.keys().hasOnly([
            'schemaVersion', 'matchId', 'ownerUid', 'completedAt',
            'winner', 'humanScore', 'botScore', 'roundCount'
          ])
          && d.schemaVersion == 1
          && d.matchId is string && d.matchId == matchId
          && d.matchId.size() > 0 && d.matchId.size() <= 80
          && d.ownerUid is string && d.ownerUid == userId
          && d.completedAt is timestamp
          && d.winner is string
          && (d.winner == 'human' || d.winner == 'bot')
          && d.humanScore is int && d.humanScore >= 0 && d.humanScore <= 10000
          && d.botScore is int && d.botScore >= 0 && d.botScore <= 10000
          && d.roundCount is int && d.roundCount >= 1 && d.roundCount <= 1000;
      }

      allow get, list: if isOwner();
      allow create: if isOwner() && validMatch();
      // Retry of the exact same immutable payload is allowed.
      allow update: if isOwner() && validMatch()
                    && request.resource.data == resource.data;
      allow delete: if false;
    }
  }
}
```

The rules limit access to the authenticated UID's path, validate field names/types/ranges, and disallow changes to an existing result. `setDoc(doc(db, 'users', uid, 'matches', matchId), exactPayload)` can create a record or retry the **identical** payload. Do not use a fresh `serverTimestamp()` sentinel on each retry, because it changes the payload; freeze `completedAt` once and serialize it consistently in the local outbox. Rules restrict who writes and document shape, but **cannot prove a client really played the match**. This is acceptable for a course history bonus; do not market it as cheat-proof. Verify map equality and idempotent retries with Firebase's current rules emulator before deployment.

Never ship `allow read, write: if true`, a client-side Admin SDK, service-account private key, or rules that let one anonymous UID list another UID's matches. Firebase web config values are identifiers, **not the authorization boundary**; the deployed rules are.

## 5. Save, offline, retry, and History flow

1. At match completion, create an **immutable** record with the actual engine result and a stable `matchId`/`completedAt`. Put it in a small AsyncStorage pending outbox **before** attempting network save. The outbox contains only score metadata, not full hands. Keep normal gameplay independent of this operation.
2. If Auth is ready, attach the current UID once to the outbox item and call `setDoc` for `users/{uid}/matches/{matchId}`. If Auth or network is unavailable, keep it locally pending and offer Retry. Never pretend it reached Firebase. If an item was bound to a UID, do not silently upload it under a different UID after credentials change.
3. Serialize save attempts **per match ID**. A second button tap while a write is in flight does not launch a second write. A UI timeout means **“Still pending; not confirmed”**, because the Firestore write promise may continue waiting for the server. It is not proof that a write failed. On a definite error, show `Could not save · Retry` with a concise explanation.
4. Only after the Firebase write promise confirms a remote commit, mark `Saved to history` and remove the matching outbox item. If the app closes after the server commit but before local cleanup, retry with the same ID **and identical payload**; the immutable-update rule allows the harmless repeat.
5. On later launch or when History opens, restore Auth, inspect pending items, and retry serially when connectivity is available. Do not spin in a tight retry loop. A manual Retry is always available for an outstanding record. If Auth/config is permanently invalid, retain the pending record and show the error rather than deleting it.
6. History reads `users/{uid}/matches` ordered by `completedAt` descending with a limit of **50**. Use a server-backed fetch for the `Saved` section. Pending local records may be shown separately as `Not yet synced` and must not masquerade as cloud records. Deduplicate a pending row against a confirmed server row by `matchId`.
7. If offline, show the locally retained pending items and a clear `History unavailable offline` state for server records unless verified data is already in memory. Do **not** promise durable Firestore offline query/cache on React Native: Firebase's supported-environments table lists Cloud Firestore through the JS SDK on React Native **except persistence**. AsyncStorage outbox is application-managed and covers pending writes only.

`HistoryRepository` exposes `saveCompletedMatch(record)` and `listMatches()` plus pending status; components never call Firestore directly. The match result is shown regardless of save status. A failed save does not prevent replay; replay creates a new match ID while the old pending item remains available for retry. Do not delete records automatically from the backend; no delete permission is granted.

## 6. Initialization and environment configuration

- Register a **web app** within Firebase Console and use its client config with `initializeApp`. Keep config values in a documented `EXPO_PUBLIC_FIREBASE_*` setup or equivalent app config, with a checked-in `.env.example` and README instructions. These values are public in the app bundle; security depends on Auth and Firestore rules. Never commit a service-account JSON or signing secrets.
- Use the Firebase modular imports: `firebase/app`, `firebase/auth`, and `firebase/firestore`. With AsyncStorage v2, use its default module with `getReactNativePersistence`; recheck the Firebase API and installed storage version if packages change. Avoid calling both `getAuth` and `initializeAuth` for the same app in an order that causes duplicate initialization; centralize singleton initialization.
- At startup, a missing or invalid Firebase configuration should produce a usable **core game** and an explicit History setup/error state. It must not crash the launch screen. Authentication requests may fail offline; the match continues.
- Do not add phone authentication, analytics, push notifications, or a native Firebase build for this score-history feature. Test Auth persistence across app restarts on **both** Android and iOS.

## 7. Verification before claiming bonus

| ID | Scenario | Required observed result |
| --- | --- | --- |
| F01 | Complete a match online as UID A. | One Firestore document at `users/A/matches/{matchId}` with actual final scores and match winner; History row after server fetch. |
| F02 | Restart app, reopen History. | Same anonymous UID restored and prior match loaded from Firestore; latest-first order. |
| F03 | Start offline, complete match, restart, reconnect, Retry. | Pending outbox survives restart; exactly one cloud document appears; local status changes only after confirmation. |
| F04 | Write succeeded but local cleanup did not happen; retry same ID/payload. | Allowed no-op update, no duplicate result. Different payload or deletion is denied. |
| F05 | UID B or unauthenticated client reads/writes UID A path. | Request denied; UID A can list own records. Test `get`, `list`, `create`, identical `update`, changed `update`, and `delete` with emulator. |
| F06 | Invalid schema/extra field, negative score, wrong UID, wrong path ID. | Creation denied by rules. |
| F07 | Network/auth fails during play. | Game and result work; status remains pending/failed, not falsely `Saved`. |
| F08 | Real Android and iOS app against the intended Firebase project. | Auth, one save, History read, and restart persistence actually checked on both. |

Use Firebase Local Emulator Suite and `@firebase/rules-unit-testing` for rule tests. The Admin SDK bypasses client security rules, so an Admin write is **not** proof that client access is secure. Then deploy rules and verify a real device/client write and read in the Firebase Console project used at demo. Capture a screenshot of the History screen and an actual database document as bonus evidence without revealing credentials. Update `testing.md` F cases with outcomes after execution.

## 8. Decisions and limitations to explain in the viva

| Question | Answer |
| --- | --- |
| Why Firestore? | A match is one document; stable document ID makes retries idempotent; ordering and limiting support a simple history view. |
| Why anonymous Auth? | No login screen is required, yet rules can isolate one installation's history by UID. No phone OTP or billing verification is involved. |
| What survives offline? | The core game and local result; pending match metadata is stored in our AsyncStorage outbox. We do not claim persistent Firestore offline cache from the JS SDK on React Native. |
| When is a result saved? | Only after backend write confirmation. Until then UI says pending or failed; retry uses identical match ID and data. |
| Can users fake scores? | A client-only game can submit fabricated but schema-valid data. Rules enforce ownership and shape, not an authoritative game replay. This is an honest limitation of the bonus architecture. |
| What if the app is reinstalled? | The anonymous UID may be lost; without account linking, old private history cannot be recovered on a new installation. |

## Research basis

- [Expo: Using Firebase](https://docs.expo.dev/guides/using-firebase/) and [AsyncStorage](https://docs.expo.dev/versions/latest/sdk/async-storage/) for Expo Go JS SDK support and local storage.
- [Firebase: JS SDK supported environments](https://firebase.google.com/docs/web/environments-js-sdk) for the React Native Firestore persistence limitation.
- [Firebase: Auth API](https://firebase.google.com/docs/reference/js/auth), [anonymous sign-in](https://firebase.google.com/docs/auth/web/anonymous-auth), and [Auth limits](https://firebase.google.com/docs/auth/limits) for identity and persistence.
- [Firebase: Firestore free quota](https://firebase.google.com/docs/firestore/quotas) and [Spark plan](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans) for no-cost planning.
- [Firebase: Security Rules fields](https://firebase.google.com/docs/firestore/security/rules-fields), [conditions](https://firebase.google.com/docs/firestore/security/rules-conditions), [rules unit tests](https://firebase.google.com/docs/rules/unit-tests), and [query ordering](https://firebase.google.com/docs/firestore/query-data/order-limit-data) for schema protection and History reads.
- [Expo Crypto](https://docs.expo.dev/versions/latest/sdk/crypto/) for a stable offline-created match ID if selected.

This design resolves the database and identity choices. Actual project configuration, rules deployment, no-cost status, save/read, and device results remain **PENDING** until implemented and verified.
