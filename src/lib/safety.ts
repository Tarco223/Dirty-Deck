import type { CardKind, PlayCard, SpiceLevel, TargetGender } from "../types";

/** Blocks violence, minors, and non-consent. Adult sex and drinking stay in the deck. */
export const BANNED_CARD =
  /\b(ubij\w*|umri|zastrup\w*|zaduš\w*|nasilj\w*|pretepi)\b|\b(mladoletn\w*|najstni\w*|pedofil\w*|posilst\w*|prisil\w*)\b/iu;

export interface CustomDraft {
  kind: CardKind;
  spiceLevel: SpiceLevel;
  targetGender: TargetGender;
  text: string;
  timerSeconds?: number;
}

export function validateCustom(draft: CustomDraft): { ok: true; card: Omit<PlayCard, "id"> } | { ok: false; error: string } {
  const text = draft.text.trim().replace(/\s+/g, " ");
  if (text.length < 8) return { ok: false, error: "Vsaj en konkreten stavek. Lenoba ni karta." };
  if (text.length > 320) return { ok: false, error: "Največ 320 znakov. To je karta, ne manifest." };
  if (draft.targetGender === "self") {
    if (/\{\w+\}/.test(text)) return { ok: false, error: "Karta za sobo nima imen. Briši oklepaje." };
  } else if (draft.targetGender === "M_Z") {
    if (!text.includes("{male}") || !text.includes("{female}")) {
      return { ok: false, error: "Par rabi {male} in {female}. Imeni ostaneta v imenovalniku." };
    }
    if (text.includes("{target}")) return { ok: false, error: "Pri paru piši {male} in {female}, ne {target}." };
  } else if (!text.includes("{target}")) {
    return { ok: false, error: "Vstavi {target}. Ime ostane v imenovalniku, npr. »{target}, brez laganja …«." };
  } else if (text.includes("{male}") || text.includes("{female}")) {
    return { ok: false, error: "{male} in {female} gresta samo na karto Tip + bejba." };
  }
  if (BANNED_CARD.test(text)) {
    return { ok: false, error: "Brez nasilja in brez prisile. Šot in umazano sme bit." };
  }
  const timer = draft.timerSeconds;
  if (timer !== undefined && (!Number.isFinite(timer) || timer < 8 || timer > 90)) {
    return { ok: false, error: "Časovnik naj bo med 8 in 90 sekundami." };
  }
  return {
    ok: true,
    card: {
      kind: draft.kind,
      spiceLevel: draft.spiceLevel,
      targetGender: draft.targetGender,
      text,
      ...(timer ? { timerSeconds: Math.round(timer) } : {}),
      custom: true,
    },
  };
}
