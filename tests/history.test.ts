import type { MatchRecord } from "../src/history/outbox.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { HistoryRepository } from "../src/history/outbox.ts";
const record: MatchRecord = {
  schemaVersion: 1,
  matchId: "frozen-id",
  completedAt: 123,
  winner: "bot",
  humanScore: 530,
  botScore: 300,
  roundCount: 8,
};
test("Outbox survives repository recreation, retries identical metadata and serializes repeated taps", async () => {
  const data = new Map<string, string>();
  const storage = {
    async getItem(k: string) {
      return data.get(k) ?? null;
    },
    async setItem(k: string, v: string) {
      data.set(k, v);
    },
  };
  let fail = true;
  const writes: MatchRecord[] = [];
  const cloud = {
    async uid() {
      return "A";
    },
    async write(r: MatchRecord) {
      writes.push({ ...r });
      if (fail) throw new Error("offline");
    },
    async list() {
      return [];
    },
  };
  const first = new HistoryRepository(storage, cloud);
  await assert.rejects(first.saveCompletedMatch(record));
  assert.equal((await first.pending()).length, 1);
  const restored = new HistoryRepository(storage, cloud);
  fail = false;
  await Promise.all([
    restored.retry(record.matchId),
    restored.retry(record.matchId),
  ]);
  assert.equal(writes.length, 2);
  assert.deepEqual(writes[0], writes[1]);
  assert.equal((await restored.pending()).length, 0);
});
test("A bound pending result cannot silently move to a new UID", async () => {
  let data = JSON.stringify([{ ...record, ownerUid: "A" }]);
  const repo = new HistoryRepository(
    {
      async getItem() {
        return data;
      },
      async setItem(_k, v) {
        data = v;
      },
    },
    {
      async uid() {
        return "B";
      },
      async write() {
        throw new Error("must not write");
      },
      async list() {
        return [];
      },
    },
  );
  await assert.rejects(repo.retry(record.matchId), /another anonymous account/);
  assert.equal((await repo.pending()).length, 1);
});
