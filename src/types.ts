export type Gender = "M" | "Ž";

export type TargetGender = "any" | "M" | "Ž" | "opposite" | "self" | "M_Z";

export type CardKind = "question" | "dare";

export type SpiceLevel = 1 | 2 | 3 | 4 | 5;

export type SpiceMode = "all" | "escalation" | "custom";

export interface Player {
  id: string;
  name: string;
  gender: Gender;
}

export interface PlayCard {
  id: string;
  kind: CardKind;
  spiceLevel: SpiceLevel;
  targetGender: TargetGender;
  text: string;
  timerSeconds?: number;
  custom?: boolean;
}

export interface PenaltyCard {
  id: string;
  kind: "penalty";
  spiceLevel: SpiceLevel;
  targetGender: TargetGender;
  /** Huge stamp on the card, e.g. "2 ŠOTA" or "NA EX". */
  drink: string;
  text: string;
  timerSeconds?: number;
}

export interface SpiceSettings {
  mode: SpiceMode;
  /** Used when mode is "custom". Always at least one level. */
  levels: SpiceLevel[];
}

export const SPICE_LEVELS: SpiceLevel[] = [1, 2, 3, 4, 5];

export const SPICE_META: Record<SpiceLevel, { name: string; blurb: string }> = {
  1: { name: "MAL", blurb: "lahek špic, še oblečeno" },
  2: { name: "ŠPIC", blurb: "že pod pasom, še z nasmehom" },
  3: { name: "VROČE", blurb: "eksplicitno: usta, poze, šoti" },
  4: { name: "DIVJE", blurb: "brez sramu, kinki in na ex" },
  5: { name: "KAOS", blurb: "maksimum, najbolj umazano" },
};
