import { describe, expect, it } from "vitest";
import type { PenaltyCard, PlayCard, Player, SpiceLevel } from "../types";
import {
  applyReject,
  applySpice,
  applySuccess,
  continueNight,
  drawCardId,
  isEligible,
  mulberry32,
  nextActiveId,
  pickPair,
  pickTarget,
  reconcile,
  renderSegments,
  startSession,
  type DeckState,
  type Session,
} from "./engine";
import { validatePlayerName } from "./players";
import { escalationLevels } from "./spice";
import { sloCount } from "./slovene";

const ana: Player = { id: "ana", name: "Ana", gender: "Ž" };
const maja: Player = { id: "maja", name: "Maja", gender: "Ž" };
const jan: Player = { id: "jan", name: "Jan", gender: "M" };
const tim: Player = { id: "tim", name: "Tim", gender: "M" };

function card(id: string, spice: SpiceLevel, target: PlayCard["targetGender"]): PlayCard {
  return { id, kind: "question", spiceLevel: spice, targetGender: target, text: target === "self" ? "Soba." : "Oseba {target}." };
}

function penalty(id: string, spice: SpiceLevel, target: PenaltyCard["targetGender"] = "self"): PenaltyCard {
  return { id, kind: "penalty", spiceLevel: spice, targetGender: target, drink: "ŠOT", text: "Kazenska karta." };
}

describe("names", () => {
  it("trims, rejects empties and duplicates", () => {
    expect(validatePlayerName("  Maja  ", []).ok).toBe(true);
    if (validatePlayerName("  Maja  ", []).ok) {
      expect(validatePlayerName("  Maja  ", []).ok && validatePlayerName("  Maja  ", [])).toMatchObject({ name: "Maja" });
    }
    const named = validatePlayerName("  Žana  ", []);
    expect(named).toEqual({ ok: true, name: "Žana" });
    expect(validatePlayerName("   ", [maja])).toEqual({ ok: false, error: "Najprej ime, potem drama." });
    expect(validatePlayerName("maja", [maja]).ok).toBe(false);
    expect(validatePlayerName("MAJA", [maja]).ok).toBe(false);
    expect(validatePlayerName("???", []).ok).toBe(false);
    expect(validatePlayerName("To ime je veliko predolgo", []).ok).toBe(false);
  });
});

describe("slovene plurals", () => {
  it("uses the four Slovenian buckets", () => {
    expect(sloCount(1, "točka", "točki", "točke", "točk")).toBe("1 točka");
    expect(sloCount(2, "točka", "točki", "točke", "točk")).toBe("2 točki");
    expect(sloCount(3, "zavrnitev", "zavrnitvi", "zavrnitve", "zavrnitev")).toBe("3 zavrnitve");
    expect(sloCount(5, "zavrnitev", "zavrnitvi", "zavrnitve", "zavrnitev")).toBe("5 zavrnitev");
    expect(sloCount(11, "igralec", "igralca", "igralci", "igralcev")).toBe("11 igralcev");
    expect(sloCount(22, "zavrnitev", "zavrnitvi", "zavrnitve", "zavrnitev")).toBe("22 zavrnitev");
    expect(sloCount(101, "točka", "točki", "točke", "točk")).toBe("101 točka");
  });
});

describe("eligibility", () => {
  it("drops cards the room cannot cast", () => {
    expect(isEligible({ targetGender: "Ž" }, [jan, tim], jan)).toBe(false);
    expect(isEligible({ targetGender: "Ž" }, [maja, jan], maja)).toBe(false);
    expect(isEligible({ targetGender: "Ž" }, [maja, jan], jan)).toBe(true);
    expect(isEligible({ targetGender: "opposite" }, [jan, tim], jan)).toBe(false);
    expect(isEligible({ targetGender: "opposite" }, [maja, jan], jan)).toBe(true);
    expect(isEligible({ targetGender: "M" }, [maja, jan], jan)).toBe(false);
    expect(isEligible({ targetGender: "any" }, [maja, jan], jan)).toBe(true);
    expect(isEligible({ targetGender: "self" }, [jan], jan)).toBe(true);
  });
});

describe("active bag", () => {
  const players = [ana, maja, jan, tim];

  it("gives everyone a turn before anyone repeats and never goes twice in a row", () => {
    for (let seed = 1; seed <= 30; seed += 1) {
      const rng = mulberry32(seed);
      let bag: string[] = [];
      let last: string | null = null;
      for (let cycle = 0; cycle < 4; cycle += 1) {
        const round: string[] = [];
        for (let step = 0; step < players.length; step += 1) {
          const next = nextActiveId(players, bag, last, rng);
          expect(next.id).not.toBe(last);
          bag = next.bag;
          last = next.id;
          round.push(next.id);
        }
        expect(new Set(round).size).toBe(players.length);
      }
    }
  });

  it("refills instead of handing the same person the only slip", () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const next = nextActiveId(players, [ana.id], ana.id, mulberry32(seed));
      expect(next.id).not.toBe(ana.id);
      expect(new Set([next.id, ...next.bag]).size).toBe(players.length);
    }
  });
});

describe("targets", () => {
  it("does not immediately retarget the last person when anyone else fits", () => {
    const hits: Record<string, number> = { maja: 0, jan: 0, tim: 0 };
    for (let seed = 1; seed <= 400; seed += 1) {
      const target = pickTarget([ana, maja, jan, tim], ana, "any", ["maja", "jan"], mulberry32(seed));
      expect(target?.id).not.toBe("jan");
      if (target) hits[target.id] = (hits[target.id] ?? 0) + 1;
    }
    expect(hits.maja ?? 0).toBeLessThan(hits.tim ?? 0);
  });
});

describe("deck draw", () => {
  it("never draws a card the active player cannot cast", () => {
    const cards = [card("need-z", 1, "Ž"), card("need-m", 1, "M"), card("self", 1, "self")];
    let state: DeckState = { queue: cards.map((item) => item.id), recent: [] };
    const seen = new Set<string>();
    for (let i = 0; i < 12; i += 1) {
      const drawn = drawCardId(cards, state, [1], [ana, jan, tim], ana, mulberry32(i + 3));
      expect(drawn).not.toBeNull();
      expect(drawn!.id).not.toBe("need-z");
      seen.add(drawn!.id);
      state = drawn!.state;
    }
    expect(seen.has("need-m")).toBe(true);
    expect(seen.has("self")).toBe(true);
    expect(state.queue).toContain("need-z");
  });

  it("holds other spice levels in the queue until they are allowed", () => {
    const cards = [card("a", 1, "self"), card("b", 1, "self"), card("late", 5, "self")];
    let state: DeckState = { queue: ["a", "b", "late"], recent: [] };
    const seen: string[] = [];
    for (let i = 0; i < 2; i += 1) {
      const drawn = drawCardId(cards, state, [1], [ana, jan], ana, () => 0.2);
      seen.push(drawn!.id);
      state = drawn!.state;
    }
    expect(seen).not.toContain("late");
    expect(state.queue).toContain("late");
    const later = drawCardId(cards, state, [5], [ana, jan], ana, () => 0.2);
    expect(later!.id).toBe("late");
  });

  it("reshuffles without leading with the last 10", () => {
    const cards = Array.from({ length: 15 }, (_, index) => card(`c${index}`, 1, "self"));
    let state: DeckState = { queue: cards.map((item) => item.id), recent: [] };
    const drawn: string[] = [];
    for (let i = 0; i < 15; i += 1) {
      const next = drawCardId(cards, state, [1], [ana, jan], ana, mulberry32(9 + i));
      drawn.push(next!.id);
      state = next!.state;
    }
    expect(new Set(drawn).size).toBe(15);
    const after = drawCardId(cards, state, [1], [ana, jan], ana, mulberry32(99));
    expect(drawn.slice(-10)).not.toContain(after!.id);
  });

  it("does not repeat the only other card immediately", () => {
    const cards = [card("a", 1, "self"), card("b", 1, "self")];
    let state: DeckState = { queue: ["a", "b"], recent: [] };
    const first = drawCardId(cards, state, [1], [ana, jan], ana, () => 0);
    state = first!.state;
    const second = drawCardId(cards, state, [1], [ana, jan], ana, () => 0);
    state = second!.state;
    const third = drawCardId(cards, state, [1], [ana, jan], ana, () => 0.4);
    expect(third!.id).not.toBe(second!.id);
  });
});

describe("session", () => {
  const players = [ana, jan, tim];
  const cards = [
    card("s1", 1, "self"),
    card("s5", 5, "self"),
    card("m1", 1, "M"),
    card("z1", 1, "Ž"),
  ];
  const fines = [penalty("p1", 1), penalty("p5", 5), penalty("pz", 1, "Ž")];

  it("starts inside the escalation band and can widen when the band is empty", () => {
    expect(escalationLevels(0)).toEqual([1, 2]);
    expect(escalationLevels(4)).toEqual([2, 3]);
    expect(escalationLevels(8)).toEqual([3, 4]);
    expect(escalationLevels(12)).toEqual([4, 5]);
    const onlyHot = startSession(players, [card("x", 5, "self")], [penalty("hot", 5)], { mode: "escalation", levels: [1] }, () => 0.3);
    expect(onlyHot.turn?.card.id).toBe("x");
    expect(onlyHot.band).toEqual([1, 2, 3, 4, 5]);
  });

  it("confirms a card without points and drinks a same-level penalty on reject", () => {
    let session = startSession(players, cards, fines, { mode: "all", levels: [1, 2, 3, 4, 5] }, mulberry32(4));
    expect(session.phase).toBe("back");
    session = { ...session, phase: "face" };
    const level = session.turn!.card.spiceLevel;
    const done = applySuccess(session);
    expect(done.phase).toBe("success");
    expect(done).not.toHaveProperty("scores");
    expect(done).not.toHaveProperty("gain");
    const rejected = applyReject(session, fines, players, mulberry32(8));
    expect(rejected.phase).toBe("penalty");
    expect(rejected.turn?.penalty?.spiceLevel).toBe(level);
    expect(rejected.turn?.penalty?.drink.length).toBeGreaterThan(0);
    expect(rejected).not.toHaveProperty("scores");
    const next = continueNight(done, players, cards, { mode: "all", levels: [1, 2, 3, 4, 5] }, mulberry32(11));
    expect(next.completed).toBe(1);
    expect(next.phase).toBe("back");
    expect(next.turn?.card.id).not.toBe(done.turn?.card.id);
  });

  it("redraws when the active player is the only one who could be the target", () => {
    const zCard = card("only-z", 3, "Ž");
    const safe = card("safe", 3, "self");
    const session: Session = {
      bag: [jan.id],
      lastActiveId: ana.id,
      recentTargets: [],
      deck: { queue: [safe.id], recent: [zCard.id] },
      penalties: { queue: [], recent: [] },
      completed: 2,
      rosterIds: [ana.id, jan.id, maja.id],
      recentPairs: [],
      phase: "face",
      band: [1, 2, 3],
      turn: { card: zCard, active: ana, target: maja, male: null, female: null, penalty: null, penaltyTarget: null },
    };
    const next = reconcile(session, [ana, jan], [zCard, safe], fines, { mode: "all", levels: [1, 2, 3, 4, 5] }, () => 0.2);
    expect(next.turn?.active.id).toBe(ana.id);
    expect(next.turn?.card.id).toBe(safe.id);
    expect(next.completed).toBe(2);
    expect(next.deck.queue[0]).toBe(zCard.id);
  });

  it("redraws an unrevealed card when the spice filter excludes it", () => {
    const session = startSession(players, cards, fines, { mode: "all", levels: [1, 2, 3, 4, 5] }, mulberry32(1));
    const parked: Session = {
      ...session,
      phase: "back",
      deck: { queue: ["s5", "m1"], recent: [] },
      turn: { card: cards[0]!, active: ana, target: null, male: null, female: null, penalty: null, penaltyTarget: null },
    };
    const next = applySpice(parked, players, cards, { mode: "custom", levels: [5] }, () => 0.2);
    expect(next.phase).toBe("back");
    expect(next.completed).toBe(session.completed);
    expect(next.turn?.active.id).toBe(ana.id);
    expect(next.turn?.card.spiceLevel).toBe(5);
    expect(next.deck.queue[0]).toBe("s1");
    expect(next.band).toEqual([5]);
  });

  it("keeps a revealed card when the filter changes", () => {
    const session = startSession(players, cards, fines, { mode: "all", levels: [1, 2, 3, 4, 5] }, mulberry32(1));
    const face = { ...session, phase: "face" as const };
    const next = applySpice(face, players, cards, { mode: "custom", levels: [5] }, () => 0);
    expect(next.turn?.card.id).toBe(face.turn?.card.id);
    expect(next.phase).toBe("face");
    expect(next.band).toEqual([5]);
  });

  it("puts a new player on the bag without burning the current card", () => {
    const session = startSession([ana, jan], cards, fines, { mode: "all", levels: [1, 2, 3, 4, 5] }, mulberry32(2));
    const next = reconcile(session, [ana, jan, tim], cards, fines, { mode: "all", levels: [1, 2, 3, 4, 5] }, () => 0.4);
    expect(next.turn?.card.id).toBe(session.turn?.card.id);
    expect(next).not.toHaveProperty("scores");
    expect(next.rosterIds).toContain(tim.id);
    expect(next.bag.includes(tim.id) || next.lastActiveId === tim.id).toBe(true);
  });
});

describe("pairs", () => {
  const spice = { mode: "all" as const, levels: [1, 2, 3, 4, 5] as const };

  it("needs both a guy and a girl, including when one of them holds the phone", () => {
    expect(isEligible({ targetGender: "M_Z" }, [jan, tim], jan)).toBe(false);
    expect(isEligible({ targetGender: "M_Z" }, [ana, maja], ana)).toBe(false);
    expect(isEligible({ targetGender: "M_Z" }, [ana, jan], jan)).toBe(true);
    expect(isEligible({ targetGender: "M_Z" }, [ana, jan], ana)).toBe(true);
  });

  it("does not repeat the last pair when another pair exists", () => {
    for (let seed = 1; seed <= 200; seed += 1) {
      const pair = pickPair([ana, maja, jan, tim], ["jan|ana"], mulberry32(seed));
      expect(`${pair?.male.id}|${pair?.female.id}`).not.toBe("jan|ana");
    }
  });

  it("keeps the only pair even when it just happened", () => {
    const pair = pickPair([ana, jan], ["jan|ana"], () => 0.9);
    expect(pair?.male.id).toBe(jan.id);
    expect(pair?.female.id).toBe(ana.id);
  });

  it("casts both names on a pair card and skips pairs in a single-gender room", () => {
    const pairCard = card("pair", 1, "M_Z");
    const safe = card("safe", 1, "self");
    const fine = penalty("p", 1);
    const mixed = startSession([ana, jan], [pairCard], [fine], { ...spice, levels: [...spice.levels] }, () => 0.2);
    expect(mixed.turn?.card.id).toBe("pair");
    expect(mixed.turn?.male?.gender).toBe("M");
    expect(mixed.turn?.female?.gender).toBe("Ž");
    expect(mixed.turn?.target).toBeNull();
    const men = startSession([jan, tim], [pairCard, safe], [fine], { ...spice, levels: [...spice.levels] }, () => 0.4);
    expect(men.turn?.card.targetGender).not.toBe("M_Z");
  });
});

describe("text", () => {
  it("splits the nominative name out for highlighting", () => {
    expect(renderSegments("{target}, brez laganja.", "Maja")).toEqual([
      { text: "Maja", hit: true },
      { text: ", brez laganja.", hit: false },
    ]);
    expect(renderSegments("{male} in {female}: šot.", null, { male: "Jan", female: "Ana" })).toEqual([
      { text: "Jan", hit: true },
      { text: " in ", hit: false },
      { text: "Ana", hit: true },
      { text: ": šot.", hit: false },
    ]);
  });
});
