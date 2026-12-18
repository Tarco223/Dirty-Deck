import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cardsInPlay } from "../data/deck";
import { penalties } from "../data/penalties";
import { Sfx, type SoundName } from "../lib/audio";
import {
  applyReject,
  applySpice,
  applySuccess,
  continueNight,
  dealForActive,
  dropCard,
  insertCard,
  reconcile,
  revealCard,
  startSession,
  type Session,
} from "../lib/engine";
import { createPlayer, validatePlayerName } from "../lib/players";
import type { CustomDraft } from "../lib/safety";
import { validateCustom } from "../lib/safety";
import { SPICE_LEVELS, type Gender, type PlayCard, type Player, type SpiceLevel, type SpiceMode, type SpiceSettings } from "../types";
import { toggleSpiceLevel } from "../lib/spice";
import { loadState, saveState } from "../lib/storage";

export type Overlay = null | "players" | "spice" | "custom" | "rules" | "menu" | "end";

export function useGame() {
  const stored = useRef(loadState());
  const [players, setPlayers] = useState<Player[]>(stored.current.players);
  const [spice, setSpice] = useState<SpiceSettings>(stored.current.spice);
  const [muted, setMuted] = useState(stored.current.muted);
  const [customCards, setCustomCards] = useState<PlayCard[]>(stored.current.customCards);
  const [screen, setScreen] = useState<"setup" | "game">("setup");
  const [session, setSession] = useState<Session | null>(null);
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [spiceHint, setSpiceHint] = useState<string | null>(null);
  const [rosterError, setRosterError] = useState<string | null>(null);

  const playersRef = useRef(players);
  const spiceRef = useRef(spice);
  const customRef = useRef(customCards);
  const sessionRef = useRef(session);
  playersRef.current = players;
  spiceRef.current = spice;
  customRef.current = customCards;
  sessionRef.current = session;

  const sfx = useRef(new Sfx());
  sfx.current.muted = muted;
  const play = useCallback((name: SoundName, spice?: number) => {
    sfx.current.play(name, spice);
  }, []);

  const cards = useMemo(() => cardsInPlay(customCards), [customCards]);
  const cardsRef = useRef(cards);
  cardsRef.current = cards;

  useEffect(() => {
    saveState({ players, spice, muted, customCards });
  }, [players, spice, muted, customCards]);

  const timer = useRef<number | null>(null);
  const clearTimer = useCallback(() => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);
  useEffect(() => clearTimer, [clearTimer]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOverlay(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const commit = useCallback((next: Session | null) => {
    sessionRef.current = next;
    setSession(next);
  }, []);

  const addPlayer = useCallback(
    (name: string, gender: Gender): string | null => {
      const result = validatePlayerName(name, playersRef.current);
      if (!result.ok) return result.error;
      const player = createPlayer(result.name, gender);
      const nextPlayers = [...playersRef.current, player];
      playersRef.current = nextPlayers;
      setPlayers(nextPlayers);
      setRosterError(null);
      if (sessionRef.current) {
        commit(reconcile(sessionRef.current, nextPlayers, cardsRef.current, penalties, spiceRef.current));
      }
      sfx.current.play("click");
      return null;
    },
    [commit],
  );

  const removePlayer = useCallback(
    (id: string) => {
      if (sessionRef.current && playersRef.current.length <= 2) {
        setRosterError("Vsaj dva morata ostati v igri.");
        return;
      }
      const nextPlayers = playersRef.current.filter((player) => player.id !== id);
      playersRef.current = nextPlayers;
      setPlayers(nextPlayers);
      setRosterError(null);
      if (sessionRef.current) {
        commit(reconcile(sessionRef.current, nextPlayers, cardsRef.current, penalties, spiceRef.current));
      }
    },
    [commit],
  );

  const toggleGender = useCallback(
    (id: string) => {
      const nextPlayers = playersRef.current.map((player) =>
        player.id === id ? { ...player, gender: player.gender === "M" ? ("Ž" as const) : ("M" as const) } : player,
      );
      playersRef.current = nextPlayers;
      setPlayers(nextPlayers);
      if (sessionRef.current) {
        commit(reconcile(sessionRef.current, nextPlayers, cardsRef.current, penalties, spiceRef.current));
      }
    },
    [commit],
  );

  const clearPlayers = useCallback(() => {
    if (sessionRef.current) return;
    playersRef.current = [];
    setPlayers([]);
    setRosterError(null);
  }, []);

  const retune = useCallback(
    (next: SpiceSettings) => {
      spiceRef.current = next;
      setSpice(next);
      const current = sessionRef.current;
      if (!current) return;
      commit(applySpice(current, playersRef.current, cardsRef.current, next));
    },
    [commit],
  );

  const setMode = useCallback(
    (mode: SpiceMode) => {
      setSpiceHint(null);
      const current = spiceRef.current;
      const next: SpiceSettings =
        mode === "custom"
          ? { mode, levels: current.levels.length > 0 ? current.levels : [...SPICE_LEVELS] }
          : { ...current, mode };
      retune(next);
    },
    [retune],
  );

  const toggleLevel = useCallback(
    (level: SpiceLevel) => {
      const current = spiceRef.current;
      const base: SpiceSettings = current.mode === "custom" ? current : { mode: "custom", levels: [...SPICE_LEVELS] };
      if (base.levels.length === 1 && base.levels[0] === level) {
        setSpiceHint("Vsaj ena stopnja mora ostati prižgana.");
        retune(base);
        return;
      }
      setSpiceHint(null);
      retune(toggleSpiceLevel(base, level));
    },
    [retune],
  );

  const startGame = useCallback(() => {
    if (playersRef.current.length < 2) return;
    clearTimer();
    sfx.current.play("click");
    commit(startSession(playersRef.current, cardsRef.current, penalties, spiceRef.current));
    setScreen("game");
    setOverlay(null);
    setRosterError(null);
  }, [clearTimer, commit]);

  const endGame = useCallback(() => {
    clearTimer();
    commit(null);
    setScreen("setup");
    setOverlay(null);
  }, [clearTimer, commit]);

  const reveal = useCallback(() => {
    const current = sessionRef.current;
    if (!current || current.phase !== "back") return;
    commit(revealCard(current));
    sfx.current.play("reveal", current.turn?.card.spiceLevel ?? 1);
  }, [commit]);

  const complete = useCallback(() => {
    const current = sessionRef.current;
    if (!current || current.phase !== "face") return;
    commit(applySuccess(current));
    sfx.current.play("success");
    clearTimer();
    timer.current = window.setTimeout(() => {
      const latest = sessionRef.current;
      if (!latest || latest.phase !== "success") return;
      commit(continueNight(latest, playersRef.current, cardsRef.current, spiceRef.current));
    }, 720);
  }, [clearTimer, commit]);

  const reject = useCallback(() => {
    const current = sessionRef.current;
    if (!current || current.phase !== "face") return;
    commit(applyReject(current, penalties, playersRef.current));
    sfx.current.play("reject");
  }, [commit]);

  const finishPenalty = useCallback(() => {
    const current = sessionRef.current;
    if (!current || current.phase !== "penalty") return;
    commit(continueNight(current, playersRef.current, cardsRef.current, spiceRef.current));
    sfx.current.play("click");
  }, [commit]);

  const addCustom = useCallback(
    (draft: CustomDraft): string | null => {
      if (customRef.current.length >= 40) return "Dovolj notranjih šal. Največ 40 svojih kart.";
      const checked = validateCustom(draft);
      if (!checked.ok) return checked.error;
      const id = `c-${globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36)}`;
      const card: PlayCard = { ...checked.card, id };
      const nextCustom = [...customRef.current, card];
      customRef.current = nextCustom;
      const nextCards = cardsInPlay(nextCustom);
      cardsRef.current = nextCards;
      setCustomCards(nextCustom);
      if (sessionRef.current) {
        commit({ ...sessionRef.current, deck: insertCard(sessionRef.current.deck, id) });
      }
      sfx.current.play("click");
      return null;
    },
    [commit],
  );

  const removeCustom = useCallback(
    (id: string) => {
      const nextCustom = customRef.current.filter((card) => card.id !== id);
      customRef.current = nextCustom;
      const nextCards = cardsInPlay(nextCustom);
      cardsRef.current = nextCards;
      setCustomCards(nextCustom);
      const current = sessionRef.current;
      if (!current) return;
      const showing =
        current.turn?.card.id === id &&
        (current.phase === "back" || current.phase === "face" || current.phase === "success");
      if (showing && current.turn) {
        clearTimer();
        const active = playersRef.current.find((player) => player.id === current.turn?.active.id);
        const stripped = { ...current, deck: dropCard(current.deck, id), turn: null };
        commit(
          active
            ? dealForActive(stripped, active, playersRef.current, nextCards, spiceRef.current)
            : reconcile(stripped, playersRef.current, nextCards, penalties, spiceRef.current),
        );
        return;
      }
      commit({ ...current, deck: dropCard(current.deck, id) });
    },
    [clearTimer, commit],
  );

  const openOverlay = useCallback((name: Exclude<Overlay, null>) => {
    setOverlay(name);
    sfx.current.play("click");
  }, []);

  const closeOverlay = useCallback(() => setOverlay(null), []);

  const toggleMute = useCallback(() => {
    setMuted((current) => {
      const next = !current;
      sfx.current.muted = next;
      if (!next) sfx.current.play("click");
      return next;
    });
  }, []);

  const live =
    session?.phase === "success" && session.turn
      ? `${session.turn.active.name}: gas.`
      : session?.phase === "penalty" && session.turn?.penalty
        ? `Kazen: ${session.turn.penalty.drink}.`
        : "";

  return {
    players,
    spice,
    muted,
    customCards,
    screen,
    session,
    overlay,
    spiceHint,
    rosterError,
    live,
    play,
    addPlayer,
    removePlayer,
    toggleGender,
    clearPlayers,
    setMode,
    toggleLevel,
    startGame,
    endGame,
    reveal,
    complete,
    reject,
    finishPenalty,
    addCustom,
    removeCustom,
    openOverlay,
    closeOverlay,
    toggleMute,
  };
}

export type GameApi = ReturnType<typeof useGame>;
