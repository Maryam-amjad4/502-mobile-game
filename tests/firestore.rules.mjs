import { before, after, test } from "node:test";
import { readFile } from "node:fs/promises";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from "@firebase/rules-unit-testing";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  Timestamp,
} from "firebase/firestore";
let env;
before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-502",
    firestore: {
      host: "127.0.0.1",
      port: 8080,
      rules: await readFile("firestore.rules", "utf8"),
    },
  });
});
after(async () => {
  await env?.cleanup();
});
test("F04–F06: owner get/list/create, immutable retry, denied cross-user/anonymous/invalid/delete", async () => {
  const owner = env.authenticatedContext("A").firestore();
  const foreign = env.authenticatedContext("B").firestore();
  const anonymous = env.unauthenticatedContext().firestore();
  const path = "users/A/matches/game-1";
  const record = {
    schemaVersion: 1,
    matchId: "game-1",
    ownerUid: "A",
    completedAt: Timestamp.fromMillis(123),
    winner: "human",
    humanScore: 40,
    botScore: 520,
    roundCount: 3,
  };
  await assertSucceeds(setDoc(doc(owner, path), record));
  await assertSucceeds(getDoc(doc(owner, path)));
  await assertSucceeds(getDocs(collection(owner, "users/A/matches")));
  await assertSucceeds(setDoc(doc(owner, path), record));
  await assertFails(setDoc(doc(owner, path), { ...record, humanScore: 41 }));
  await assertFails(deleteDoc(doc(owner, path)));
  for (const db of [foreign, anonymous]) {
    await assertFails(getDoc(doc(db, path)));
    await assertFails(getDocs(collection(db, "users/A/matches")));
    await assertFails(setDoc(doc(db, path), record));
  }
  for (const [index, change] of [
    { humanScore: -1 },
    { extra: "unexpected" },
    { ownerUid: "B" },
    { winner: "other" },
    { matchId: "wrong" },
    { completedAt: 123 },
  ].entries()) {
    const matchId = `invalid-${index}`;
    await assertFails(
      setDoc(doc(owner, `users/A/matches/${matchId}`), {
        ...record,
        matchId,
        ...change,
      }),
    );
  }
});
