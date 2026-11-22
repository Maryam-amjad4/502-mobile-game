import type { Card } from "../src/game/engine.ts";
import type { Observation } from "../src/game/bot.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyAction,
  assertConservation,
  deal,
  deck,
  legalActions,
  version,
} from "../src/game/engine.ts";
import { bestSuit, chooseBotAction, observe } from "../src/game/bot.ts";
test("B01-B02: deterministic restricted observations ignore hidden identities and pile order", () => {
  const a = deal("x", 3);
  a.actor = "bot";
  const b = {
    ...a,
    hands: { ...a.hands, human: [...a.hands.human] },
    draw: [...a.draw].reverse(),
  };
  [b.hands.human[0], b.draw[0]] = [b.draw[0]!, b.hands.human[0]!];
  assertConservation(b);
  assert.deepEqual(observe(a), observe(b));
  assert.deepEqual(chooseBotAction(observe(a)), chooseBotAction(observe(b)));
  assert.equal("seed" in observe(a), false);
  assert.equal("draw" in observe(a), false);
  assert.equal(bestSuit(["D-3", "C-3"]), "C");
});
test("B03-B05: counters, final card, safe and risky early seven, Jack suit tie", () => {
  const base = observe(deal("x", 3));
  const select = (hand: Card[], extra: Partial<Observation> = {}) =>
    chooseBotAction({
      ...base,
      hand,
      actions: [
        ...hand.map((card) => ({ type: "play" as const, card })),
        { type: "draw" },
      ],
      ...extra,
    });
  assert.deepEqual(select(["H-7", "C-2"], { humanCount: 7 }), {
    type: "play",
    card: "H-7",
  });
  assert.deepEqual(select(["H-7", "S-A", "C-2"], { humanCount: 7 }), {
    type: "play",
    card: "S-A",
  });
  assert.deepEqual(
    select(["H-7", "S-A"], {
      humanCount: 7,
      actions: [{ type: "play", card: "H-7" }, { type: "draw" }],
    }),
    { type: "draw" },
  );
  assert.deepEqual(select(["H-7"]), { type: "play", card: "H-7" });
  for (const [kind, card] of [
    ["two", "C-2"],
    ["ace", "D-A"],
    ["skip", "H-8"],
  ] as const)
    assert.deepEqual(
      select([card, "C-3"], {
        pending: { kind, amount: kind === "ace" ? 5 : 2 },
        actions: [
          { type: "play", card },
          { type: kind === "skip" ? "skip" : "take" },
        ],
      }),
      { type: "play", card },
    );
  assert.deepEqual(
    select(["C-3", "D-3"], {
      phase: "suit",
      actions: [
        { type: "suit", suit: "C" },
        { type: "suit", suit: "D" },
      ],
    }),
    { type: "suit", suit: "C" },
  );
});
test("G24/B06: 100 seeded complete matches preserve cards and legal membership after every action", () => {
  let moves = 0;
  for (let seed = 1; seed <= 100; seed++) {
    let s = deal(`simulation-${seed}`, seed);
    for (let i = 0; i < 20000 && s.phase !== "match"; i++) {
      const actor = s.phase === "round" ? "human" : s.actor;
      const action =
        s.phase === "round"
          ? { type: "next" as const }
          : chooseBotAction(observe(s, actor));
      assert.ok(
        legalActions(s, actor).some(
          (a) => JSON.stringify(a) === JSON.stringify(action),
        ),
      );
      const before = s;
      const r = applyAction(s, actor, action);
      assert.equal(r.error, undefined);
      s = r.state;
      assertConservation(s);
      assert.equal(s.revision, before.revision + 1);
      if (s.phase === "turn" || s.phase === "suit")
        assert.deepEqual(s.totals, before.totals);
      moves++;
    }
    assert.equal(s.phase, "match", `seed ${seed} completed`);
  }
  console.log(
    `Simulated ${moves} committed actions across 100 complete matches`,
  );
});
test("B07 guard: restart and committed actions invalidate old version tokens; lifecycle not simulated", () => {
  let s = deal("old", 3);
  s.actor = "bot";
  const old = version(s);
  const newMatch = deal("new", 3);
  assert.notEqual(version(newMatch), old);
  const r = applyAction(s, "bot", chooseBotAction(observe(s)));
  assert.notEqual(version(r.state), old);
  assert.equal(
    applyAction(r.state, "bot", { type: "draw" }, s.revision).state,
    r.state,
  );
});
test("B08 engine sequence: accepted skip returns a new bot turn and rejects old revision", () => {
  const s = deal("skip", 42);
  s.actor = "bot";
  s.hands = { bot: ["C-8", "C-3"], human: ["D-4"] };
  s.discard = ["C-9"];
  s.activeSuit = "C";
  const used: Card[] = [...s.hands.bot, ...s.hands.human, ...s.discard];
  s.draw = deck().filter((c) => !used.includes(c));
  assertConservation(s);
  const first = applyAction(s, "bot", chooseBotAction(observe(s))).state;
  assert.equal(first.actor, "human");
  const skipped = applyAction(first, "human", { type: "skip" }).state;
  assert.equal(skipped.actor, "bot");
  assert.equal(skipped.revision, s.revision + 2);
  assert.equal(
    applyAction(skipped, "bot", { type: "play", card: "C-3" }, s.revision)
      .state,
    skipped,
  );
  const last = applyAction(
    skipped,
    "bot",
    chooseBotAction(observe(skipped)),
  ).state;
  assert.equal(last.phase, "round");
  assertConservation(last);
});
