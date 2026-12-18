import type { PlayCard } from "../types";
import { dares } from "./dares";
import { penalties } from "./penalties";
import { questions } from "./questions";

export { dares, penalties, questions };

export const officialCards: PlayCard[] = [...questions, ...dares];

export function cardsInPlay(custom: readonly PlayCard[]): PlayCard[] {
  const ids = new Set(officialCards.map((card) => card.id));
  return [...officialCards, ...custom.filter((card) => !ids.has(card.id))];
}
