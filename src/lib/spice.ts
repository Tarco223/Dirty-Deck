import { SPICE_LEVELS, type SpiceLevel, type SpiceSettings } from "../types";

/** Starts at 1–2 and heats up every four finished cards. */
export function escalationLevels(completedTurns: number): SpiceLevel[] {
  if (completedTurns < 4) return [1, 2];
  if (completedTurns < 8) return [2, 3];
  if (completedTurns < 12) return [3, 4];
  return [4, 5];
}

export function activeSpiceLevels(settings: SpiceSettings, completedTurns: number): SpiceLevel[] {
  if (settings.mode === "all") return [...SPICE_LEVELS];
  if (settings.mode === "escalation") return escalationLevels(completedTurns);
  const levels = [...new Set(settings.levels)].filter((level): level is SpiceLevel =>
    SPICE_LEVELS.includes(level),
  );
  levels.sort((a, b) => a - b);
  return levels.length > 0 ? levels : [1];
}

export function bandLabel(levels: readonly SpiceLevel[]): string {
  if (levels.length === 0) return "—";
  const min = Math.min(...levels);
  const max = Math.max(...levels);
  return min === max ? String(min) : `${min}–${max}`;
}

export function toggleSpiceLevel(settings: SpiceSettings, level: SpiceLevel): SpiceSettings {
  const current = settings.mode === "custom" ? [...settings.levels] : [...SPICE_LEVELS];
  const has = current.includes(level);
  if (has && current.length === 1) return { mode: "custom", levels: current };
  const levels = (has ? current.filter((item) => item !== level) : [...current, level]).sort((a, b) => a - b);
  return { mode: "custom", levels };
}
