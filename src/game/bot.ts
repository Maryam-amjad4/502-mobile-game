import type {
  Action,
  Card,
  Pair,
  Pending,
  Player,
  State,
  Suit,
} from "./engine.ts";
import {
  handPoints,
  legalActions,
  points,
  rank,
  suit,
  suits,
} from "./engine.ts";
export interface Observation {
  hand: Card[];
  player: Player;
  humanCount: number;
  top: Card;
  activeSuit: Suit;
  actor: Player;
  phase: State["phase"];
  pending: Pending;
  round: number;
  totals: Pair;
  actions: Action[];
}
// Explicit projection: no hidden human cards, pile order, or PRNG state crosses this boundary.
export function observe(s: State, player: Player = "bot"): Observation {
  return {
    hand: [...s.hands[player]],
    player,
    humanCount: s.hands.human.length,
    top: s.discard.at(-1)!,
    activeSuit: s.activeSuit,
    actor: s.actor,
    phase: s.phase,
    pending: s.pending,
    round: s.round,
    totals: { ...s.totals },
    actions: legalActions(s, player),
  };
}
export function bestSuit(hand: Card[]): Suit {
  return [...suits].sort(
    (a, b) =>
      hand.filter((c) => suit(c) === b).length -
        hand.filter((c) => suit(c) === a).length ||
      suits.indexOf(a) - suits.indexOf(b),
  )[0]!;
}
export function chooseBotAction(o: Observation): Action {
  if (!o.actions.length) throw new Error("Bot has no engine-legal action");
  if (o.phase === "suit")
    return o.actions.find(
      (a) => a.type === "suit" && a.suit === bestSuit(o.hand),
    )!;
  const plays = o.actions.filter(
    (a): a is Extract<Action, { type: "play" }> => a.type === "play",
  );
  const score = (c: Card) => {
    const remaining = o.hand.filter((x) => x !== c);
    const target = rank(c) === "J" ? bestSuit(remaining) : suit(c);
    const bonus =
      rank(c) === "8"
        ? 35
        : rank(c) === "2"
          ? 25
          : c === "S-A"
            ? 20
            : rank(c) === "J"
              ? 10
              : 0;
    return (
      10 * points(c) +
      12 * Math.min(7, remaining.filter((x) => suit(x) === target).length) +
      bonus
    );
  };
  const stable = (c: Card) =>
    suits.indexOf(suit(c)) * 13 +
    ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"].indexOf(
      rank(c),
    );
  const ranked = plays.sort(
    (a, b) => score(b.card) - score(a.card) || stable(a.card) - stable(b.card),
  );
  if (o.pending) return ranked[0] ?? o.actions[0]!;
  if (o.hand.length === 1 && ranked.length) return ranked[0]!;
  const seven = ranked.find((a) => a.card === "H-7");
  const remaining = handPoints(o.hand.filter((c) => c !== "H-7"));
  if (
    seven &&
    remaining + o.totals[o.player] < 502 &&
    (remaining <= 60 || o.humanCount <= 2)
  )
    return seven;
  return (
    ranked.find((a) => a.card !== "H-7") ??
    o.actions.find((a) => a.type === "draw") ??
    o.actions[0]!
  );
}
