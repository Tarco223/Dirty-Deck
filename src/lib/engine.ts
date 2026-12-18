import { SPICE_LEVELS, type PenaltyCard, type PlayCard, type Player, type SpiceLevel, type SpiceSettings, type TargetGender } from "../types";
import { activeSpiceLevels } from "./spice";

export type Phase = "back" | "face" | "success" | "penalty" | "empty";

export interface DeckState {
  queue: string[];
  recent: string[];
}

export interface Pair {
  male: Player;
  female: Player;
}

export interface Turn {
  card: PlayCard;
  active: Player;
  target: Player | null;
  male: Player | null;
  female: Player | null;
  penalty: PenaltyCard | null;
  penaltyTarget: Player | null;
}

export interface Session {
  bag: string[];
  lastActiveId: string | null;
  rosterIds: string[];
  recentTargets: string[];
  recentPairs: string[];
  deck: DeckState;
  penalties: DeckState;
  completed: number;
  phase: Phase;
  turn: Turn | null;
  band: SpiceLevel[];
}

export interface TextSegment {
  text: string;
  hit: boolean;
}

interface Drawable {
  id: string;
  spiceLevel: SpiceLevel;
  targetGender: TargetGender;
}

const FALLBACK_TEXT: Record<SpiceLevel, { drink: string; text: string }> = {
  1: { drink: "2 POŽIRKI", text: "Dva požirka. Ne bluzi, kr spij." },
  2: { drink: "1 ŠOT", text: "En šot. Ajde, brez pogajanj." },
  3: { drink: "2 ŠOTA", text: "Dva šota, en za drugim. Brez vode vmes." },
  4: { drink: "NA EX", text: "Cel kozarec na ex. Roke dol šele, ko je prazno." },
  5: { drink: "DVOJNI ŠOT", text: "Dvojni šot na ex. Brez sramu, brez odmora." },
};

export function mulberry32(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const raw = rng();
    const j = Math.max(0, Math.min(i, Math.floor(raw * (i + 1))));
    const swap = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = swap;
  }
  return arr;
}

export function isEligible(card: { targetGender: TargetGender }, players: readonly Player[], active: Player): boolean {
  const others = players.filter((player) => player.id !== active.id);
  switch (card.targetGender) {
    case "self":
      return true;
    case "any":
      return others.length > 0;
    case "M":
      return others.some((player) => player.gender === "M");
    case "Ž":
      return others.some((player) => player.gender === "Ž");
    case "opposite":
      return others.some((player) => player.gender !== active.gender);
    case "M_Z":
      return players.some((player) => player.gender === "M") && players.some((player) => player.gender === "Ž");
    default:
      return false;
  }
}

export function nextActiveId(
  players: readonly Player[],
  bag: readonly string[],
  lastActiveId: string | null,
  rng: () => number = Math.random,
): { id: string; bag: string[] } {
  const alive = new Set(players.map((player) => player.id));
  let nextBag = bag.filter((id) => alive.has(id));
  const trapped = nextBag.length === 1 && nextBag[0] === lastActiveId && players.length > 1;
  if (nextBag.length === 0 || trapped) {
    nextBag = shuffle(
      players.map((player) => player.id),
      rng,
    );
    if (lastActiveId && nextBag.length > 1 && nextBag[0] === lastActiveId) {
      const swapWith = 1 + Math.floor(rng() * (nextBag.length - 1));
      const first = nextBag[0]!;
      nextBag[0] = nextBag[swapWith]!;
      nextBag[swapWith] = first;
    }
  }
  const id = nextBag[0];
  if (!id) return { id: "", bag: [] };
  return { id, bag: nextBag.slice(1) };
}

function weightFor(id: string, recent: readonly string[]): number {
  const pos = recent.lastIndexOf(id);
  if (pos === -1) return 10;
  const fromEnd = recent.length - 1 - pos;
  return 1 + fromEnd * 3;
}

export function pickTarget(
  players: readonly Player[],
  active: Player,
  targetGender: TargetGender,
  recentTargetIds: readonly string[],
  rng: () => number = Math.random,
): Player | null {
  if (targetGender === "self" || targetGender === "M_Z") return null;
  const others = players.filter((player) => player.id !== active.id);
  let pool = others;
  if (targetGender === "M") pool = others.filter((player) => player.gender === "M");
  if (targetGender === "Ž") pool = others.filter((player) => player.gender === "Ž");
  if (targetGender === "opposite") pool = others.filter((player) => player.gender !== active.gender);
  if (pool.length === 0) return null;
  if (pool.length === 1) return pool[0] ?? null;

  const recent = recentTargetIds.slice(-6);
  const last = recent[recent.length - 1];
  let candidates = pool.filter((player) => player.id !== last);
  if (candidates.length === 0) candidates = pool;

  const weights = candidates.map((player) => weightFor(player.id, recent));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let roll = rng() * total;
  for (let i = 0; i < candidates.length; i += 1) {
    roll -= weights[i] ?? 0;
    if (roll <= 0) return candidates[i] ?? null;
  }
  return candidates[candidates.length - 1] ?? null;
}

function pairKey(pair: Pair): string {
  return `${pair.male.id}|${pair.female.id}`;
}

export function pickPair(players: readonly Player[], recentPairs: readonly string[], rng: () => number = Math.random): Pair | null {
  const men = players.filter((player) => player.gender === "M");
  const women = players.filter((player) => player.gender === "Ž");
  if (men.length === 0 || women.length === 0) return null;
  const pairs: Pair[] = [];
  for (const male of men) {
    for (const female of women) pairs.push({ male, female });
  }
  if (pairs.length === 1) return pairs[0] ?? null;

  const last = recentPairs[recentPairs.length - 1];
  let pool = pairs.filter((pair) => pairKey(pair) !== last);
  if (pool.length === 0) pool = pairs;
  const recent = new Set(recentPairs.slice(-6));
  const weights = pool.map((pair) => (recent.has(pairKey(pair)) ? 1 : 8));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let roll = rng() * total;
  for (let i = 0; i < pool.length; i += 1) {
    roll -= weights[i] ?? 0;
    if (roll <= 0) return pool[i] ?? null;
  }
  return pool[pool.length - 1] ?? null;
}

export function drawCardId(
  cards: readonly Drawable[],
  state: DeckState,
  allowed: readonly SpiceLevel[],
  players: readonly Player[],
  active: Player,
  rng: () => number = Math.random,
): { id: string; state: DeckState } | null {
  const byId = new Map(cards.map((card) => [card.id, card]));
  let queue = state.queue.filter((id) => byId.has(id));
  const ok = (id: string) => {
    const card = byId.get(id);
    return !!card && allowed.includes(card.spiceLevel) && isEligible(card, players, active);
  };
  const index = queue.findIndex(ok);
  if (index >= 0) {
    const id = queue[index]!;
    queue = queue.filter((_, itemIndex) => itemIndex !== index);
    return { id, state: { queue, recent: [...state.recent, id].slice(-40) } };
  }

  const matching = cards.filter((card) => allowed.includes(card.spiceLevel) && isEligible(card, players, active));
  const queued = new Set(queue);
  const notQueued = matching.filter((card) => !queued.has(card.id));
  if (notQueued.length === 0) return null;

  const last = state.recent[state.recent.length - 1];
  const banned = new Set(state.recent.slice(-10));
  let fresh = notQueued.filter((card) => !banned.has(card.id));
  let tail = notQueued.filter((card) => banned.has(card.id));
  if (fresh.length === 0) {
    fresh = notQueued.filter((card) => card.id !== last);
    tail = notQueued.filter((card) => card.id === last);
    if (fresh.length === 0) {
      fresh = notQueued.slice();
      tail = [];
    }
  }
  const order = [...shuffle(fresh, rng), ...shuffle(tail, rng)];
  const next = order[0];
  if (!next) return null;
  return {
    id: next.id,
    state: {
      queue: [...queue, ...order.slice(1).map((card) => card.id)],
      recent: [...state.recent, next.id].slice(-40),
    },
  };
}

export function renderSegments(
  text: string,
  targetName: string | null,
  names?: { male?: string | null; female?: string | null },
): TextSegment[] {
  if (!text.includes("{")) return [{ text, hit: false }];
  const lookup = {
    target: targetName,
    male: names?.male ?? null,
    female: names?.female ?? null,
  };
  const token = /\{(target|male|female)\}/g;
  const segments: TextSegment[] = [];
  let last = 0;
  for (const match of text.matchAll(token)) {
    const index = match.index ?? 0;
    if (index > last) segments.push({ text: text.slice(last, index), hit: false });
    const key = match[1] as keyof typeof lookup;
    segments.push({ text: lookup[key] ?? "…", hit: true });
    last = index + match[0].length;
  }
  if (last < text.length) segments.push({ text: text.slice(last), hit: false });
  return segments.length > 0 ? segments : [{ text, hit: false }];
}

export function insertCard(deck: DeckState, id: string, rng: () => number = Math.random): DeckState {
  const queue = deck.queue.filter((item) => item !== id);
  const at = Math.floor(rng() * (queue.length + 1));
  queue.splice(at, 0, id);
  return { queue, recent: deck.recent };
}

export function dropCard(deck: DeckState, id: string): DeckState {
  return {
    queue: deck.queue.filter((item) => item !== id),
    recent: deck.recent.filter((item) => item !== id),
  };
}

function withTarget(recent: readonly string[], target: Player | null): string[] {
  if (!target) return recent.slice(-8);
  return [...recent, target.id].slice(-8);
}

function fallbackPenalty(level: SpiceLevel): PenaltyCard {
  const item = FALLBACK_TEXT[level];
  return {
    id: `fallback-${level}`,
    kind: "penalty",
    spiceLevel: level,
    targetGender: "self",
    drink: item.drink,
    text: item.text,
  };
}

function castActors(
  card: { targetGender: TargetGender },
  active: Player,
  players: readonly Player[],
  recentTargets: readonly string[],
  recentPairs: readonly string[],
  rng: () => number,
): Pick<Turn, "target" | "male" | "female"> & { recentTargets: string[]; recentPairs: string[] } {
  if (card.targetGender === "M_Z") {
    const pair = pickPair(players, recentPairs, rng);
    return {
      target: null,
      male: pair?.male ?? null,
      female: pair?.female ?? null,
      recentTargets: recentTargets.slice(-8),
      recentPairs: pair ? [...recentPairs, pairKey(pair)].slice(-8) : recentPairs.slice(-8),
    };
  }
  const target = pickTarget(players, active, card.targetGender, recentTargets, rng);
  return {
    target,
    male: null,
    female: null,
    recentTargets: withTarget(recentTargets, target),
    recentPairs: recentPairs.slice(-8),
  };
}

function pairStill(male: Player | null, female: Player | null, players: readonly Player[]): boolean {
  if (!male || !female) return false;
  const man = players.find((player) => player.id === male.id);
  const woman = players.find((player) => player.id === female.id);
  return !!man && man.gender === "M" && !!woman && woman.gender === "Ž";
}

function drawFor(
  deck: DeckState,
  cards: readonly PlayCard[],
  spice: SpiceSettings,
  completed: number,
  players: readonly Player[],
  active: Player,
  rng: () => number,
): { id: string; state: DeckState; band: SpiceLevel[] } | null {
  let band = activeSpiceLevels(spice, completed);
  let drawn = drawCardId(cards, deck, band, players, active, rng);
  if (!drawn && spice.mode === "escalation") {
    band = [...SPICE_LEVELS];
    drawn = drawCardId(cards, deck, band, players, active, rng);
  }
  if (!drawn) return null;
  return { id: drawn.id, state: drawn.state, band };
}

function takePenalty(
  deck: DeckState,
  penaltyCards: readonly PenaltyCard[],
  level: SpiceLevel,
  players: readonly Player[],
  active: Player,
  recentTargets: readonly string[],
  rng: () => number,
): { penalty: PenaltyCard; penaltyTarget: Player | null; penalties: DeckState; recentTargets: string[] } {
  let penalties = deck;
  const drawn = drawCardId(penaltyCards, deck, [level], players, active, rng);
  if (drawn) {
    const penalty = penaltyCards.find((card) => card.id === drawn.id);
    if (penalty) {
      const penaltyTarget = pickTarget(players, active, penalty.targetGender, recentTargets, rng);
      if (penalty.targetGender === "self" || penaltyTarget) {
        return {
          penalty,
          penaltyTarget,
          penalties: drawn.state,
          recentTargets: withTarget(recentTargets, penaltyTarget),
        };
      }
      penalties = drawn.state;
    }
  }
  return {
    penalty: fallbackPenalty(level),
    penaltyTarget: null,
    penalties,
    recentTargets: recentTargets.slice(-8),
  };
}

function targetMatches(
  targetGender: TargetGender,
  active: Player,
  target: Player | null,
  players: readonly Player[],
): boolean {
  if (targetGender === "self") return target === null;
  if (!target || target.id === active.id) return false;
  if (!players.some((player) => player.id === target.id)) return false;
  if (targetGender === "M_Z") return false;
  if (targetGender === "any") return true;
  if (targetGender === "M") return target.gender === "M";
  if (targetGender === "Ž") return target.gender === "Ž";
  return target.gender !== active.gender;
}

export function dealForActive(
  session: Session,
  active: Player,
  players: readonly Player[],
  cards: readonly PlayCard[],
  spice: SpiceSettings,
  rng: () => number = Math.random,
): Session {
  const drawn = drawFor(session.deck, cards, spice, session.completed, players, active, rng);
  if (!drawn) {
    return {
      ...session,
      lastActiveId: active.id,
      phase: "empty",
      turn: null,
      band: activeSpiceLevels(spice, session.completed),
    };
  }
  const card = cards.find((item) => item.id === drawn.id);
  if (!card) return { ...session, phase: "empty", turn: null };
  const cast = castActors(card, active, players, session.recentTargets, session.recentPairs, rng);
  return {
    ...session,
    lastActiveId: active.id,
    deck: drawn.state,
    band: drawn.band,
    recentTargets: cast.recentTargets,
    recentPairs: cast.recentPairs,
    phase: "back",
    turn: {
      card,
      active,
      target: cast.target,
      male: cast.male,
      female: cast.female,
      penalty: null,
      penaltyTarget: null,
    },
  };
}

export function dealNext(
  session: Session,
  players: readonly Player[],
  cards: readonly PlayCard[],
  spice: SpiceSettings,
  rng: () => number = Math.random,
  advance = false,
): Session {
  const completed = session.completed + (advance ? 1 : 0);
  const base: Session = { ...session, completed };
  if (players.length < 2) return { ...base, phase: "empty", turn: null };
  const pick = nextActiveId(players, session.bag, session.lastActiveId, rng);
  const active = players.find((player) => player.id === pick.id);
  if (!active) return { ...base, bag: pick.bag, phase: "empty", turn: null };
  const drawn = drawFor(session.deck, cards, spice, completed, players, active, rng);
  if (!drawn) {
    return {
      ...base,
      bag: pick.bag,
      lastActiveId: active.id,
      phase: "empty",
      turn: null,
      band: activeSpiceLevels(spice, completed),
    };
  }
  const card = cards.find((item) => item.id === drawn.id);
  if (!card) return { ...base, bag: pick.bag, phase: "empty", turn: null };
  const cast = castActors(card, active, players, session.recentTargets, session.recentPairs, rng);
  return {
    ...base,
    bag: pick.bag,
    lastActiveId: active.id,
    deck: drawn.state,
    band: drawn.band,
    recentTargets: cast.recentTargets,
    recentPairs: cast.recentPairs,
    phase: "back",
    turn: {
      card,
      active,
      target: cast.target,
      male: cast.male,
      female: cast.female,
      penalty: null,
      penaltyTarget: null,
    },
  };
}

export function startSession(
  players: readonly Player[],
  cards: readonly PlayCard[],
  penaltyCards: readonly PenaltyCard[],
  spice: SpiceSettings,
  rng: () => number = Math.random,
): Session {
  const session: Session = {
    bag: [],
    lastActiveId: null,
    recentTargets: [],
    deck: { queue: shuffle(cards.map((card) => card.id), rng), recent: [] },
    penalties: { queue: shuffle(penaltyCards.map((card) => card.id), rng), recent: [] },
    completed: 0,
    rosterIds: players.map((player) => player.id),
    recentPairs: [],
    phase: "back",
    turn: null,
    band: activeSpiceLevels(spice, 0),
  };
  return dealNext(session, players, cards, spice, rng, false);
}

export function revealCard(session: Session): Session {
  if (session.phase !== "back" || !session.turn) return session;
  return { ...session, phase: "face" };
}

export function applySuccess(session: Session): Session {
  if (!session.turn || session.phase !== "face") return session;
  return { ...session, phase: "success" };
}

export function applyReject(
  session: Session,
  penaltyCards: readonly PenaltyCard[],
  players: readonly Player[],
  rng: () => number = Math.random,
): Session {
  if (!session.turn || session.phase !== "face") return session;
  const active = players.find((player) => player.id === session.turn!.active.id) ?? session.turn.active;
  const level = session.turn.card.spiceLevel;
  const taken = takePenalty(session.penalties, penaltyCards, level, players, active, session.recentTargets, rng);
  return {
    ...session,
    penalties: taken.penalties,
    recentTargets: taken.recentTargets,
    phase: "penalty",
    turn: {
      ...session.turn,
      active,
      penalty: taken.penalty,
      penaltyTarget: taken.penaltyTarget,
    },
  };
}

export function applySpice(
  session: Session,
  players: readonly Player[],
  cards: readonly PlayCard[],
  spice: SpiceSettings,
  rng: () => number = Math.random,
): Session {
  const band = activeSpiceLevels(spice, session.completed);
  const turn = session.turn;
  if (!turn || session.phase !== "back") return { ...session, band };
  const active = players.find((player) => player.id === turn.active.id);
  if (!active) return { ...session, band };
  if (band.includes(turn.card.spiceLevel) && isEligible(turn.card, players, active)) {
    return { ...session, band };
  }
  const recent =
    session.deck.recent[session.deck.recent.length - 1] === turn.card.id
      ? session.deck.recent.slice(0, -1)
      : session.deck.recent;
  const deck = {
    queue: [turn.card.id, ...session.deck.queue.filter((id) => id !== turn.card.id)],
    recent,
  };
  return dealForActive({ ...session, deck, turn: null }, active, players, cards, spice, rng);
}

export function continueNight(
  session: Session,
  players: readonly Player[],
  cards: readonly PlayCard[],
  spice: SpiceSettings,
  rng: () => number = Math.random,
): Session {
  if (session.phase !== "success" && session.phase !== "penalty") return session;
  return dealNext(session, players, cards, spice, rng, true);
}

export function reconcile(
  session: Session,
  players: readonly Player[],
  cards: readonly PlayCard[],
  penaltyCards: readonly PenaltyCard[],
  spice: SpiceSettings,
  rng: () => number = Math.random,
): Session {
  const ids = new Set(players.map((player) => player.id));

  let bag = session.bag.filter((id) => ids.has(id));
  if (bag.length > 0) {
    for (const player of players) {
      if (!session.rosterIds.includes(player.id) && !bag.includes(player.id)) bag.push(player.id);
    }
  }

  let next: Session = {
    ...session,
    rosterIds: players.map((player) => player.id),
    bag,
    recentTargets: session.recentTargets.filter((id) => ids.has(id)),
    recentPairs: session.recentPairs.filter((key) => {
      const [maleId, femaleId] = key.split("|");
      return !!maleId && !!femaleId && ids.has(maleId) && ids.has(femaleId);
    }),
  };

  if (players.length < 2) return { ...next, phase: "empty", turn: null };

  const turn = next.turn;
  if (!turn) return dealNext(next, players, cards, spice, rng, false);

  const active = players.find((player) => player.id === turn.active.id);
  if (!active) return dealNext({ ...next, turn: null }, players, cards, spice, rng, false);

  const stillThere = cards.some((card) => card.id === turn.card.id);
  if (!stillThere || !isEligible(turn.card, players, active)) {
    const deck = stillThere
      ? { queue: [turn.card.id, ...next.deck.queue.filter((id) => id !== turn.card.id)], recent: next.deck.recent }
      : dropCard(next.deck, turn.card.id);
    const recent =
      deck.recent[deck.recent.length - 1] === turn.card.id ? deck.recent.slice(0, -1) : deck.recent;
    return dealForActive({ ...next, deck: { ...deck, recent }, turn: null }, active, players, cards, spice, rng);
  }

  let target = turn.target ? (players.find((player) => player.id === turn.target!.id) ?? null) : null;
  let male = turn.male ? (players.find((player) => player.id === turn.male!.id) ?? null) : null;
  let female = turn.female ? (players.find((player) => player.id === turn.female!.id) ?? null) : null;
  if (turn.card.targetGender === "M_Z") {
    target = null;
    if (!pairStill(male, female, players)) {
      const pair = pickPair(players, next.recentPairs, rng);
      male = pair?.male ?? null;
      female = pair?.female ?? null;
      next = {
        ...next,
        recentPairs: pair ? [...next.recentPairs, pairKey(pair)].slice(-8) : next.recentPairs,
      };
    }
  } else {
    male = null;
    female = null;
    if (!targetMatches(turn.card.targetGender, active, target, players)) {
      target = pickTarget(players, active, turn.card.targetGender, next.recentTargets, rng);
      next = { ...next, recentTargets: withTarget(next.recentTargets, target) };
    }
  }

  let penalty = turn.penalty;
  let penaltyTarget = turn.penaltyTarget
    ? (players.find((player) => player.id === turn.penaltyTarget!.id) ?? null)
    : null;

  if (next.phase === "penalty") {
    const penaltyOk =
      !!penalty &&
      (penaltyCards.some((card) => card.id === penalty!.id) || penalty.id.startsWith("fallback-")) &&
      isEligible(penalty, players, active) &&
      targetMatches(penalty.targetGender, active, penaltyTarget, players);
    if (!penaltyOk) {
      const taken = takePenalty(next.penalties, penaltyCards, turn.card.spiceLevel, players, active, next.recentTargets, rng);
      penalty = taken.penalty;
      penaltyTarget = taken.penaltyTarget;
      next = { ...next, penalties: taken.penalties, recentTargets: taken.recentTargets };
    }
  }

  return {
    ...next,
    turn: { ...turn, active, target, male, female, penalty, penaltyTarget },
  };
}
