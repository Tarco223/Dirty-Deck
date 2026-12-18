import type { PlayCard, Player, SpiceLevel, SpiceSettings } from "../types";
import { validatePlayerName } from "./players";
import { validateCustom } from "./safety";

const KEY = "dirty-deck-v1";

export interface Persisted {
  players: Player[];
  spice: SpiceSettings;
  muted: boolean;
  customCards: PlayCard[];
}

export function defaultState(): Persisted {
  return {
    players: [],
    spice: { mode: "escalation", levels: [1, 2, 3, 4, 5] },
    muted: false,
    customCards: [],
  };
}

function isSpice(level: unknown): level is SpiceLevel {
  return level === 1 || level === 2 || level === 3 || level === 4 || level === 5;
}

function asPlayer(value: unknown, taken: Player[]): Player | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Partial<Player>;
  if (typeof item.id !== "string" || typeof item.name !== "string") return null;
  if (item.gender !== "M" && item.gender !== "Ž") return null;
  const named = validatePlayerName(item.name, taken);
  if (!named.ok) return null;
  return { id: item.id.slice(0, 80), name: named.name, gender: item.gender };
}

function asCustom(value: unknown): PlayCard | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Partial<PlayCard>;
  if ((item.kind !== "question" && item.kind !== "dare") || !isSpice(item.spiceLevel)) return null;
  if (
    item.targetGender !== "any" &&
    item.targetGender !== "M" &&
    item.targetGender !== "Ž" &&
    item.targetGender !== "opposite" &&
    item.targetGender !== "self" &&
    item.targetGender !== "M_Z"
  ) {
    return null;
  }
  if (typeof item.text !== "string" || typeof item.id !== "string") return null;
  const checked = validateCustom({
    kind: item.kind,
    spiceLevel: item.spiceLevel,
    targetGender: item.targetGender,
    text: item.text,
    timerSeconds: typeof item.timerSeconds === "number" ? item.timerSeconds : undefined,
  });
  if (!checked.ok) return null;
  return { ...checked.card, id: item.id.slice(0, 80) };
}

function asSpice(value: unknown): SpiceSettings {
  const fallback = defaultState().spice;
  if (!value || typeof value !== "object") return fallback;
  const item = value as Partial<SpiceSettings>;
  const mode = item.mode === "all" || item.mode === "custom" || item.mode === "escalation" ? item.mode : "escalation";
  const levels = Array.isArray(item.levels) ? item.levels.filter(isSpice) : fallback.levels;
  return { mode, levels: levels.length > 0 ? levels : [1] };
}

function sanitize(value: unknown): Persisted {
  const fallback = defaultState();
  if (!value || typeof value !== "object") return fallback;
  const item = value as Partial<Persisted>;
  const players: Player[] = [];
  if (Array.isArray(item.players)) {
    for (const entry of item.players) {
      const player = asPlayer(entry, players);
      if (player) players.push(player);
    }
  }
  const customCards: PlayCard[] = [];
  if (Array.isArray(item.customCards)) {
    for (const entry of item.customCards) {
      const card = asCustom(entry);
      if (card && !customCards.some((existing) => existing.id === card.id)) customCards.push(card);
    }
  }
  return {
    players,
    spice: asSpice(item.spice),
    muted: item.muted === true,
    customCards: customCards.slice(0, 40),
  };
}

export function loadState(): Persisted {
  if (typeof localStorage === "undefined") return defaultState();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState();
    return sanitize(JSON.parse(raw) as unknown);
  } catch {
    return defaultState();
  }
}

export function saveState(state: Persisted): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* Private mode can refuse the write. The night still runs. */
  }
}
