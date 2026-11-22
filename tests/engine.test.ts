import type { Action, Card, State } from "../src/game/engine.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyAction,
  assertConservation,
  deal,
  deck,
  handPoints,
  legalActions,
  points,
} from "../src/game/engine.ts";

function fixture(
  human: Card[],
  bot: Card[],
  top: Card = "C-9",
  extra: Partial<State> = {},
): State {
  const used = [...human, ...bot, top];
  const s = {
    ...deal("fixture", 42),
    hands: { human, bot },
    discard: [top],
    draw: deck().filter((c) => !used.includes(c)),
    activeSuit: top[0] as State["activeSuit"],
    ...extra,
  };
  assertConservation(s);
  return s;
}
function act(s: State, a: Action): State {
  const r = applyAction(s, s.actor, a);
  assert.equal(r.error, undefined);
  assertConservation(r.state);
  return r.state;
}
const play = (s: State, card: Card) => act(s, { type: "play", card });
test("G01-G02: deal, filtered opening candidates, neutral opening eight", () => {
  const s = deal("a", 7);
  assertConservation(s);
  assert.equal(s.draw.length, 37);
  assert.equal(s.actor, "human");
  assert.equal(s.hands.human.length, 7);
  assert.equal(s.hands.bot.length, 7);
  const forbidden: Card[] = ["D-2", "S-A", "C-J", "H-7"];
  const prefix = deck()
    .filter((c) => ![...forbidden, "D-8"].includes(c))
    .slice(0, 14);
  const order: Card[] = [
    ...prefix,
    ...forbidden,
    "D-8",
    ...deck().filter((c) => ![...prefix, ...forbidden, "D-8"].includes(c)),
  ];
  const f = deal("a", 1, 1, undefined, undefined, order);
  assert.equal(f.discard[0], "D-8");
  assert.equal(f.pending, null);
  assert.deepEqual(f.draw.slice(-4), forbidden);
  assertConservation(f);
});
test("G03-G05: matching, voluntary draw, invalid/out-of-turn/stale actions are immutable", () => {
  const s = fixture(["C-4", "D-9", "D-4", "H-J", "H-7", "D-2", "D-8"], ["S-3"]);
  assert.deepEqual(
    legalActions(s, "human")
      .filter((a) => a.type === "play")
      .map((a) => a.card),
    ["C-4", "D-9", "H-J", "H-7"],
  );
  assert.equal(applyAction(s, "human", { type: "play", card: "D-4" }).state, s);
  assert.equal(applyAction(s, "bot", { type: "draw" }).state, s);
  const n = act(s, { type: "draw" });
  assert.equal(n.hands.human.length, 8);
  assert.equal(n.actor, "bot");
  assert.deepEqual(n.totals, s.totals);
  assert.equal(applyAction(n, "human", { type: "draw" }, s.revision).state, n);
});
test("G06-G07: Jack waits for suit; printed suit differs; final Jack needs no call", () => {
  let s = play(fixture(["H-J", "C-4"], ["D-3", "H-4", "C-J", "H-7"]), "H-J");
  assert.equal(s.phase, "suit");
  assert.deepEqual(legalActions(s, "bot"), []);
  s = act(s, { type: "suit", suit: "D" });
  assert.equal(s.discard.at(-1), "H-J");
  assert.equal(s.activeSuit, "D");
  assert.equal(s.calledBy, "human");
  assert.deepEqual(
    legalActions(s, "bot")
      .filter((a) => a.type === "play")
      .map((a) => a.card),
    ["D-3", "C-J", "H-7"],
  );
  s = act(s, { type: "draw" });
  assert.equal(s.actor, "human");
  assert.equal(s.calledBy, "human"); // Caller persists across draws; it is not inferred from the current actor.
  assert.equal(s.activeSuit, "D");
  assert.equal(play(fixture(["C-J"], ["S-3"]), "C-J").phase, "round");
});
test("G08-G12: stacked twos, fixed five Aces, countered/declined no-draw skip, wilds blocked", () => {
  let s = play(fixture(["C-2", "H-J", "H-7"], ["D-2", "S-3"]), "C-2");
  s = play(s, "D-2");
  assert.equal(s.pending?.amount, 4);
  assert.equal(
    legalActions(s, "human").some((a) => a.type === "play"),
    false,
  );
  s = act(s, { type: "take" });
  assert.equal(s.hands.human.length, 6);
  assert.equal(s.actor, "bot");
  s = play(fixture(["S-A", "H-J", "H-7"], ["D-A", "S-3"], "S-9"), "S-A");
  s = play(s, "D-A");
  assert.equal(s.pending?.amount, 5);
  s = act(s, { type: "take" });
  assert.equal(s.hands.human.length, 7);
  s = play(fixture(["C-8", "H-J", "H-7"], ["D-8", "S-3"]), "C-8");
  s = play(s, "D-8");
  const n = s.hands.human.length;
  s = act(s, { type: "skip" });
  assert.equal(s.hands.human.length, n);
  assert.equal(s.actor, "bot");
  s = play(fixture(["C-8", "C-3"], ["D-8", "S-3"]), "C-8");
  const b = s.hands.bot.length;
  s = act(s, { type: "skip" });
  assert.equal(s.hands.bot.length, b);
  assert.equal(s.actor, "human");
  for (const pending of [
    { kind: "two", amount: 2 },
    { kind: "ace", amount: 5 },
    { kind: "skip", amount: 0 },
  ] as const) {
    const f = fixture(["H-J", "H-7"], ["C-3"], "C-9", { pending });
    for (const card of f.hands.human)
      assert.ok(applyAction(f, "human", { type: "play", card }).error);
  }
});
test("G13-G16: final penalties draw before scoring; final eight; 7H remaining cards; point categories", () => {
  for (const [card, top, amount] of [
    ["C-2", "C-9", 2],
    ["S-A", "S-9", 5],
  ] as const) {
    const s = play(fixture([card], ["D-2", "D-A"], top), card);
    assert.equal(s.phase, "round");
    assert.equal(s.hands.bot.length, 2 + amount);
    assert.equal(s.result?.points.bot, handPoints(s.hands.bot));
  }
  const counterFinish = play(
    fixture(["C-2"], ["D-2", "D-3"], "D-9", {
      pending: { kind: "two", amount: 2 },
    }),
    "C-2",
  );
  assert.equal(counterFinish.hands.bot.length, 6);
  assert.equal(counterFinish.phase, "round");
  assert.equal(play(fixture(["C-8"], ["D-8"]), "C-8").phase, "round");
  const s = play(fixture(["H-7", "S-A", "C-4"], ["D-3"]), "H-7");
  assert.equal(s.result?.points.human, 105);
  assert.equal(s.result?.winner, "human");
  assert.equal(handPoints(["S-A", "D-J", "C-4"]), 135);
  assert.deepEqual(
    ["H-7", "S-A", "C-2", "H-8", "S-J", "C-A", "D-10", "S-Q", "H-K", "S-7"].map(
      (c) => points(c as Card),
    ),
    [100, 100, 30, 30, 30, 20, 10, 10, 10, 5],
  );
});
test("G17-G19: next starter, observed winner elimination, both-cross and exact tie fallback", () => {
  let s = play(fixture(["H-7", "S-A", "C-2", "C-J"], ["D-2", "D-3"]), "H-7");
  assert.equal(s.result?.points.human, 160);
  assert.equal(s.result?.starter, "bot");
  s = act(s, { type: "next" });
  assert.equal(s.actor, "bot");
  assert.equal(s.totals.human, 160);
  const tiedRound = play(fixture(["H-7", "C-3"], ["D-3"]), "H-7");
  assert.equal(tiedRound.result?.starter, "human"); // FALLBACK for equal round points.
  s = play(
    fixture(
      ["H-7", "S-A", "C-2", "C-8", "C-J", "D-2", "D-8", "D-J", "H-2", "H-Q"],
      ["S-2"],
      "C-9",
      {
        totals: { human: 455, bot: 250 },
      },
    ),
    "H-7",
  );
  assert.equal(s.totals.human, 775);
  assert.equal(s.result?.points.human, 320);
  assert.equal(s.totals.bot, 280);
  assert.equal(s.result?.matchWinner, "bot");
  for (const [totals, winner] of [
    [{ human: 500, bot: 490 }, "bot"],
    [{ human: 500, bot: 500 }, "human"],
    [{ human: 497, bot: 497 }, "human"],
  ] as const) {
    const f = play(fixture(["H-7", "C-3"], ["D-3"], "C-9", { totals }), "H-7");
    assert.equal(f.phase, "match");
    assert.equal(f.result?.matchWinner, winner); // equal totals use round winner fallback
  }
  const f = play(
    fixture(["H-7", "S-A"], ["D-3"], "C-9", {
      totals: { human: 450, bot: 500 },
    }),
    "H-7",
  );
  assert.equal(f.result?.matchWinner, "bot");
});
test("G20-G22: recycle top preservation, no-draw fallback, partial penalty including final card", () => {
  const s = fixture(
    ["C-4"],
    deck().filter((c) => !["C-4", "C-9", "D-3"].includes(c)),
    "C-9",
    { draw: [], discard: ["D-3", "C-9"] },
  );
  const n = act(s, { type: "draw" });
  assert.equal(n.discard.at(-1), "C-9");
  assert.ok(n.hands.human.includes("D-3"));
  let f = fixture(
    ["D-4"],
    deck().filter((c) => !["D-4", "C-9"].includes(c)),
    "C-9",
    { draw: [] },
  );
  assert.deepEqual(legalActions(f, "human"), [{ type: "pass" }]);
  f = act(f, { type: "pass" });
  assert.equal(f.actor, "bot");
  f = fixture(
    ["C-4"],
    deck().filter((c) => !["C-4", "C-9"].includes(c)),
    "C-9",
    { draw: [] },
  );
  assert.equal(
    legalActions(f, "human").some((a) => a.type === "draw"),
    false,
  );
  f = fixture(
    ["C-2", "D-4"],
    deck().filter((c) => !["C-2", "D-4", "C-9"].includes(c)),
    "C-9",
    { draw: [] },
  );
  f = play(f, "C-2");
  f = act(f, { type: "take" });
  assert.match(f.message, /1 of 2/);
  assert.equal(f.pending, null);
  f = fixture(
    ["C-2"],
    deck().filter((c) => !["C-2", "C-9"].includes(c)),
    "C-9",
    { draw: [] },
  );
  f = play(f, "C-2");
  assert.equal(f.phase, "match");
  assert.match(f.message, /1 of 2/);
});
test("G23: fresh restart state resets match and pending effects", () => {
  const s = deal("new", 123);
  assert.equal(s.round, 1);
  assert.deepEqual(s.totals, { human: 0, bot: 0 });
  assert.equal(s.pending, null);
});
