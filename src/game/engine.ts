// Pure 502 rules. Reference evidence and FALLBACK policies: docs/reference-rules.md.
export const suits = ["C", "D", "H", "S"] as const;
export type Suit = (typeof suits)[number];
export const ranks = [
  "A",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "J",
  "Q",
  "K",
] as const;
export type Card = `${Suit}-${(typeof ranks)[number]}`;
export type Player = "human" | "bot";
export type Pair = Record<Player, number>;
export type Action =
  | { type: "play"; card: Card }
  | { type: "suit"; suit: Suit }
  | { type: "draw" | "take" | "skip" | "pass" | "next" };
export type Pending = { kind: "two" | "ace" | "skip"; amount: number } | null;
export interface State {
  matchId: string;
  round: number;
  revision: number;
  seed: number;
  phase: "turn" | "suit" | "round" | "match";
  actor: Player;
  hands: Record<Player, Card[]>;
  draw: Card[];
  discard: Card[];
  activeSuit: Suit;
  calledBy: Player | null;
  pending: Pending;
  totals: Pair;
  message: string;
  result?: {
    winner: Player;
    reason: "empty" | "seven";
    points: Pair;
    starter: Player;
    matchWinner?: Player;
    resolution?: string;
  };
}
export const other = (p: Player): Player => (p === "human" ? "bot" : "human");
export const version = (s: State) =>
  `${s.matchId}:${s.round}:${s.revision}:${s.actor}`;
export const suit = (c: Card) => c[0] as Suit;
export const rank = (c: Card) => c.slice(2);
const suitWords: Record<Suit, string> = {
  C: "Clubs",
  D: "Diamonds",
  H: "Hearts",
  S: "Spades",
};
const suitMarks: Record<Suit, string> = { C: "♣", D: "♦", H: "♥", S: "♠" };
export const deck = (): Card[] =>
  suits.flatMap((s) => ranks.map((r) => `${s}-${r}` as Card));
export function points(c: Card): number {
  if (c === "H-7" || c === "S-A") return 100;
  if (["2", "8", "J"].includes(rank(c))) return 30;
  if (rank(c) === "A") return 20;
  return ["10", "Q", "K"].includes(rank(c)) ? 10 : 5;
}
export const handPoints = (cards: Card[]) =>
  cards.reduce((n, c) => n + points(c), 0);
export function shuffle(
  cards: Card[],
  seed: number,
): { cards: Card[]; seed: number } {
  const a = [...cards];
  let x = seed >>> 0 || 1;
  for (let i = a.length - 1; i > 0; i--) {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    const j = (x >>> 0) % (i + 1);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return { cards: a, seed: x >>> 0 };
}
export function deal(
  matchId: string,
  seed: number,
  round = 1,
  totals: Pair = { human: 0, bot: 0 },
  actor: Player = "human",
  ordered?: Card[],
): State {
  const mixed = shuffle(deck(), seed);
  const cards = ordered ? [...ordered] : mixed.cards;
  const hands = { human: cards.splice(0, 7), bot: cards.splice(0, 7) };
  let opening = cards.shift()!;
  while (["2", "J", "A"].includes(rank(opening)) || opening === "H-7") {
    cards.push(opening);
    opening = cards.shift()!;
  }
  return {
    matchId,
    seed: mixed.seed,
    round,
    revision: 0,
    phase: "turn",
    actor,
    hands,
    draw: cards,
    discard: [opening],
    activeSuit: suit(opening),
    calledBy: null,
    pending: null,
    totals,
    message: `${actor === "human" ? "You start" : "Bot starts"} · Round ${round}`,
  };
}
const playable = (s: State, c: Card) =>
  s.pending
    ? rank(c) === { two: "2", ace: "A", skip: "8" }[s.pending.kind]
    : c === "H-7" ||
      rank(c) === "J" ||
      suit(c) === s.activeSuit ||
      rank(c) === rank(s.discard[s.discard.length - 1]!);
export function legalActions(s: State, p: Player): Action[] {
  if (s.phase === "round") return p === "human" ? [{ type: "next" }] : [];
  if (s.phase === "match" || p !== s.actor) return [];
  if (s.phase === "suit") return suits.map((suit) => ({ type: "suit", suit }));
  const plays: Action[] = s.hands[p]
    .filter((c) => playable(s, c))
    .map((card) => ({ type: "play", card }));
  if (s.pending)
    return [...plays, { type: s.pending.kind === "skip" ? "skip" : "take" }];
  if (s.draw.length || s.discard.length > 1)
    return [...plays, { type: "draw" }];
  // FALLBACK: unavailable ordinary draw requires play, or a no-card pass.
  return plays.length ? plays : [{ type: "pass" }];
}
function drawCards(s: State, p: Player, requested: number) {
  let actual = 0;
  while (actual < requested) {
    if (!s.draw.length && s.discard.length > 1) {
      const top = s.discard.pop()!;
      const mixed = shuffle(s.discard, s.seed);
      s.draw = mixed.cards;
      s.seed = mixed.seed;
      s.discard = [top];
    }
    const c = s.draw.shift();
    if (!c) break;
    s.hands[p].push(c);
    actual++;
  }
  // FALLBACK: physical shortage clears remainder; no fabricated cards.
  s.message = `${p === "human" ? "You" : "Bot"} drew ${actual}${actual < requested ? ` of ${requested} requested · deck shortage` : ""}`;
}
function finish(s: State, winner: Player, reason: "empty" | "seven") {
  const added = {
    human: handPoints(s.hands.human),
    bot: handPoints(s.hands.bot),
  };
  s.totals = {
    human: s.totals.human + added.human,
    bot: s.totals.bot + added.bot,
  };
  const starter =
    added.human === added.bot
      ? winner
      : added.human < added.bot
        ? "human"
        : "bot"; // FALLBACK tie.
  s.result = { winner, reason, points: added, starter };
  s.pending = null;
  s.phase = "round";
  const h = s.totals.human >= 502,
    b = s.totals.bot >= 502;
  if (h || b) {
    s.phase = "match";
    // OBSERVED GAME: even a 7H round winner can be eliminated.
    s.result.matchWinner =
      h && b
        ? s.totals.human === s.totals.bot
          ? winner
          : s.totals.human < s.totals.bot
            ? "human"
            : "bot"
        : h
          ? "bot"
          : "human";
    s.result.resolution =
      h && b
        ? s.totals.human === s.totals.bot
          ? "Equal totals: round winner wins (project fallback)."
          : "Both reached 502: lower total wins."
        : "A player reached 502 penalty points.";
  }
}
export function applyAction(
  state: State,
  p: Player,
  action: Action,
  expectedRevision = state.revision,
): { state: State; error?: string } {
  if (expectedRevision !== state.revision)
    return { state, error: "That turn has already changed." };
  if (
    !legalActions(state, p).some(
      (a) => JSON.stringify(a) === JSON.stringify(action),
    )
  )
    return {
      state,
      error:
        "Unavailable action. Follow the current suit, rank, or pending response.",
    };
  if (action.type === "next") {
    const s = deal(
      state.matchId,
      state.seed,
      state.round + 1,
      state.totals,
      state.result!.starter,
    );
    s.revision = state.revision + 1;
    return { state: s };
  }
  const s: State = {
    ...state,
    hands: { human: [...state.hands.human], bot: [...state.hands.bot] },
    draw: [...state.draw],
    discard: [...state.discard],
    revision: state.revision + 1,
  };
  if (action.type === "suit") {
    s.activeSuit = action.suit;
    s.calledBy = p;
    s.phase = "turn";
    s.actor = other(p);
    s.message = `${p === "human" ? "You" : "Bot"} called ${suitWords[action.suit]} ${suitMarks[action.suit]}`;
  } else if (action.type === "play") {
    s.hands[p].splice(s.hands[p].indexOf(action.card), 1);
    s.discard.push(action.card);
    s.activeSuit = suit(action.card);
    s.calledBy = null;
    const r = rank(action.card);
    const previous = s.pending;
    s.pending =
      r === "2"
        ? {
            kind: "two",
            amount: (previous?.kind === "two" ? previous.amount : 0) + 2,
          }
        : action.card === "S-A" || (r === "A" && previous?.kind === "ace")
          ? { kind: "ace", amount: 5 }
          : r === "8"
            ? { kind: "skip", amount: 0 }
            : null;
    s.message = `${p === "human" ? "You" : "Bot"} played ${rank(action.card)}${suitMarks[suit(action.card)]}`;
    if (!s.hands[p].length || action.card === "H-7") {
      if (!s.hands[p].length && s.pending && s.pending.kind !== "skip")
        drawCards(s, other(p), s.pending.amount);
      finish(s, p, action.card === "H-7" ? "seven" : "empty");
    } else if (r === "J") s.phase = "suit";
    else s.actor = other(p);
  } else {
    if (action.type === "draw" || action.type === "take")
      drawCards(s, p, action.type === "take" ? s.pending!.amount : 1);
    else
      s.message =
        action.type === "skip"
          ? "Skip accepted · 0 cards drawn"
          : "No cards available · turn passed (project fallback)";
    s.pending = null;
    s.actor = other(p);
  }
  return { state: s };
}
export function assertConservation(s: State) {
  const all = [...s.hands.human, ...s.hands.bot, ...s.draw, ...s.discard];
  if (
    all.length !== 52 ||
    new Set(all).size !== 52 ||
    all.some((c) => !deck().includes(c))
  )
    throw new Error("52-card invariant violated");
}
