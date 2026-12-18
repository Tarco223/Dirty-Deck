import type { GameApi } from "../game/useGame";
import { bandLabel } from "../lib/spice";
import { BigButton, GenderBadge, IconButton, Logo, SpeakerIcon } from "./bits";
import { CardStage } from "./CardStage";

export function GameScreen({ game }: { game: GameApi }) {
  const session = game.session;
  const turn = session?.turn ?? null;
  const phase = session?.phase ?? "empty";
  const level = phase === "penalty" ? turn?.penalty?.spiceLevel : turn?.card.spiceLevel;

  return (
    <div className="relative z-10 flex h-full min-h-0 flex-col" data-testid="phase" data-phase={phase}>
      <header className="safe-top shrink-0 px-4">
        <div className="flex items-center justify-between">
          <Logo size="sm" />
          <div className="flex gap-2">
            <IconButton label={game.muted ? "Vklopi zvok" : "Utišaj"} pressed={!game.muted} onClick={game.toggleMute} testId="mute">
              <SpeakerIcon off={game.muted} />
            </IconButton>
            <IconButton label="Meni" onClick={() => game.openOverlay("menu")} testId="open-menu">
              <span className="text-lg tracking-widest">···</span>
            </IconButton>
          </div>
        </div>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            data-testid="open-spice"
            onClick={() => game.openOverlay("spice")}
            className="min-h-12 flex-1 border-2 border-white px-3 text-left"
          >
            <span className="block text-[9px] font-bold uppercase tracking-[0.2em] text-white/50">Špic</span>
            <span className="font-display text-lg leading-none">{session ? bandLabel(session.band) : "—"}</span>
          </button>
          <div className="grid min-h-12 min-w-[4.5rem] -rotate-2 place-items-center border-2 border-[#C8FF00] px-3">
            <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#C8FF00]">Karta</span>
            <span className="font-display text-lg leading-none">{session ? session.completed + 1 : 1}</span>
          </div>
        </div>
      </header>

      {turn ? (
        <div className="mt-3 flex shrink-0 items-end justify-between gap-3 px-4">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#C8FF00]">Fon ima</p>
            <p data-testid="active-name" className="truncate font-display text-[1.65rem] leading-none">
              {turn.active.name}
            </p>
          </div>
          <GenderBadge gender={turn.active.gender} active />
        </div>
      ) : null}

      <div className="min-h-0 flex-1 px-4 py-3">
        {turn && phase !== "empty" ? (
          <CardStage phase={phase} turn={turn} onReveal={game.reveal} play={game.play} />
        ) : (
          <div className="flex h-full flex-col items-center justify-center border-2 border-dashed border-[#FF6B00] px-6 text-center">
            <p className="font-display text-3xl text-[#FF6B00]">Prazen kup</p>
            <p className="mt-3 text-sm text-white/70">Za to ekipo in ta špic ni karte. Prižgi širši pas ali vrzi svojo.</p>
          </div>
        )}
      </div>

      <footer className="safe-bottom shrink-0 space-y-2 px-4 pt-1">
        {phase === "back" ? (
          <>
            <BigButton tone="lime" data-testid="reveal" onClick={game.reveal}>
              Daj karto
            </BigButton>
            <p className="pb-1 text-center text-xs text-white/55">Najprej daj fon. Potem šele drama.</p>
          </>
        ) : null}
        {phase === "face" && level ? (
          <>
            <BigButton tone="lime" data-testid="do-it" sub="če nočeš, piješ" onClick={game.complete}>
              Naredim
            </BigButton>
            <BigButton tone="hot" data-testid="reject" sub={`kazen stopnje ${level}`} onClick={game.reject}>
              Pijem
            </BigButton>
          </>
        ) : null}
        {phase === "success" ? (
          <BigButton tone="lime" disabled>
            Gas
          </BigButton>
        ) : null}
        {phase === "penalty" ? (
          <>
            <BigButton tone="ember" data-testid="penalty-done" onClick={game.finishPenalty}>
              Spito
            </BigButton>
            <p className="pb-1 text-center text-xs text-white/55">Ista stopnja. Pij, ne serji.</p>
          </>
        ) : null}
        {phase === "empty" ? (
          <BigButton tone="lime" onClick={() => game.openOverlay("spice")}>
            Spremeni stopnje
          </BigButton>
        ) : null}
      </footer>
    </div>
  );
}
