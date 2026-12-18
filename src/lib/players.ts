import type { Gender, Player } from "../types";

export function normalizeName(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

export function validatePlayerName(
  raw: string,
  players: readonly Player[],
): { ok: true; name: string } | { ok: false; error: string } {
  const name = normalizeName(raw);
  if (!name) return { ok: false, error: "Najprej ime, potem drama." };
  if (name.length > 18) return { ok: false, error: "Največ 18 znakov. Drži se imena, ne biografije." };
  if (!/\p{L}|\p{N}/u.test(name)) return { ok: false, error: "Ime potrebuje vsaj eno črko ali številko." };
  const key = name.toLocaleLowerCase("sl");
  if (players.some((player) => player.name.toLocaleLowerCase("sl") === key)) {
    return { ok: false, error: "To ime je že v ekipi." };
  }
  return { ok: true, name };
}

export function createPlayer(name: string, gender: Gender): Player {
  const id =
    globalThis.crypto?.randomUUID?.() ?? `p-${Date.now().toString(36)}-${Math.random().toString(16).slice(2)}`;
  return { id, name, gender };
}
