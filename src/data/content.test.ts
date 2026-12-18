import { describe, expect, it } from "vitest";
import { BANNED_CARD } from "../lib/safety";
import type { SpiceLevel, TargetGender } from "../types";
import { dares } from "./dares";
import { officialCards } from "./deck";
import { penalties } from "./penalties";
import { questions } from "./questions";

const LEVELS: SpiceLevel[] = [1, 2, 3, 4, 5];
const TARGETS: TargetGender[] = ["self", "any", "M", "Ž", "opposite", "M_Z"];
const SLOT = "\\{(?:target|male|female)\\}";
const BAD_PREP = new RegExp(
  `(?:^|\\s|[«"(])(?:od|do|iz|brez|zaradi|namesto|poleg|blizu|okoli|zoper|preko|čez|skozi|proti|pri|za|pred|nad|pod|med)\\s+${SLOT}|(?:^|\\s)(?:k|h|o|z|s|v|na)\\s+${SLOT}`,
  "iu",
);
const DRINK: Record<SpiceLevel, RegExp> = {
  1: /POŽIR|1 ŠOT/,
  2: /POŽIR|ŠOT/,
  3: /ŠOT|POL/,
  4: /ŠOT|NA EX|KOZARC/,
  5: /DVOJNI|NA EX|KOZARC/,
};

describe("deck", () => {
  it("clears the size bar for questions, dares and penalties", () => {
    expect(questions.length).toBeGreaterThanOrEqual(65);
    expect(dares.length).toBeGreaterThanOrEqual(65);
    expect(penalties.length).toBeGreaterThanOrEqual(40);
    expect(officialCards.length + penalties.length).toBeGreaterThanOrEqual(160);
    expect(questions.filter((card) => card.targetGender === "M_Z").length).toBeGreaterThanOrEqual(10);
    expect(dares.filter((card) => card.targetGender === "M_Z").length).toBeGreaterThanOrEqual(10);
  });

  it("spreads every spice level and every target type", () => {
    for (const level of LEVELS) {
      const qs = questions.filter((card) => card.spiceLevel === level);
      const ds = dares.filter((card) => card.spiceLevel === level);
      const ps = penalties.filter((card) => card.spiceLevel === level);
      expect(qs.length).toBeGreaterThanOrEqual(12);
      expect(ds.length).toBeGreaterThanOrEqual(12);
      expect(ps.length).toBeGreaterThanOrEqual(8);
      expect(ps.filter((card) => card.targetGender === "self").length).toBeGreaterThanOrEqual(4);
      for (const target of TARGETS) {
        expect(qs.some((card) => card.targetGender === target)).toBe(true);
        expect(ds.some((card) => card.targetGender === target)).toBe(true);
      }
    }
  });

  it("keeps ids and texts unique", () => {
    const all = [...officialCards, ...penalties];
    expect(new Set(all.map((card) => card.id)).size).toBe(all.length);
    expect(new Set(all.map((card) => card.text)).size).toBe(all.length);
  });

  it("keeps names in the nominative slot and out of the wrong cards", () => {
    for (const card of [...officialCards, ...penalties]) {
      if (card.targetGender === "self") {
        expect(card.text).not.toMatch(/\{(target|male|female)\}/);
      } else if (card.targetGender === "M_Z") {
        expect(card.text).toContain("{male}");
        expect(card.text).toContain("{female}");
        expect(card.text).not.toContain("{target}");
      } else {
        expect(card.text).toContain("{target}");
        expect(card.text).not.toMatch(/\{(male|female)\}/);
      }
      expect(card.text).not.toMatch(BAD_PREP);
      expect(card.text).not.toMatch(/oseb[aeio]\s+\{/iu);
    }
  });

  it("scales drinking penalties from sips to na ex and stays clear of violence", () => {
    expect("En šot na ex.").not.toMatch(BANNED_CARD);
    expect("prisili").toMatch(BANNED_CARD);
    for (const card of [...officialCards, ...penalties]) {
      expect(card.text).not.toMatch(BANNED_CARD);
    }
    for (const card of penalties) {
      expect(card.drink.length).toBeGreaterThan(0);
      expect(card.drink).toMatch(DRINK[card.spiceLevel]);
      expect(card.drink).not.toMatch(/TOČK|KAOS TABL/i);
    }
  });

  it("gives a real countdown to every card that opens on a duration", () => {
    let timed = 0;
    for (const card of [...dares, ...penalties]) {
      const lead = /^(\d+)\s+sekund/.exec(card.text);
      if (lead) expect(card.timerSeconds).toBe(Number(lead[1]));
      if (card.timerSeconds) {
        timed += 1;
        expect(card.timerSeconds).toBeGreaterThanOrEqual(8);
        expect(card.timerSeconds).toBeLessThanOrEqual(90);
        expect(card.text.includes(String(card.timerSeconds))).toBe(true);
      }
    }
    expect(timed).toBeGreaterThanOrEqual(16);
  });
});
