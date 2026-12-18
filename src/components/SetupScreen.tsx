import type { GameApi } from "../game/useGame";
import { Logo } from "./bits";
import { PlayerEditor } from "./PlayerEditor";
import { SpicePicker } from "./SpicePicker";

export function SetupScreen({ game }: { game: GameApi }) {
  const ready = game.players.length >= 2;
  const hint =
    game.players.length === 0
      ? "Najprej ekipa. Vsaj dva."
      : game.players.length === 1
        ? "Še en človek, pa gre."
        : null;

  return (
    <div className="relative z-10 flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-4 safe-top">
        <header>
          <Logo />
          <p className="mt-2 max-w-[18rem] text-base text-white/80">En fon. 18+. Šoti, daresi, brez filtra.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="-rotate-2 border border-[#C8FF00] px-2 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#C8FF00]">
              Pijemo
            </span>
            <span className="rotate-2 border border-[#FF1E6E] px-2 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#FF1E6E]">
              Samo 18+
            </span>
          </div>
        </header>

        <div className="mt-4">
          <PlayerEditor
            players={game.players}
            onAdd={game.addPlayer}
            onRemove={game.removePlayer}
            onToggleGender={game.toggleGender}
            onClear={game.clearPlayers}
          />
        </div>

        <div className="mt-2 pb-2">
          <SpicePicker
            spice={game.spice}
            completed={0}
            band={null}
            hint={game.spiceHint}
            onMode={game.setMode}
            onToggleLevel={game.toggleLevel}
          />
        </div>

      </div>

      <div data-testid="setup-footer" className="safe-bottom shrink-0 border-t-2 border-[#C8FF00] bg-[#050507] px-4 pt-3">
        <div className="mb-2 flex items-center justify-between gap-3">
          <button
            type="button"
            className="min-h-11 whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.1em] text-white/70"
            onClick={() => game.openOverlay("rules")}
          >
            Pravila
          </button>
          <button
            type="button"
            data-testid="open-custom"
            className="min-h-11 whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.1em] text-[#C8FF00]"
            onClick={() => game.openOverlay("custom")}
          >
            + Svoja karta{game.customCards.length > 0 ? ` (${game.customCards.length})` : ""}
          </button>
        </div>
        {hint ? (
          <p data-testid="start-hint" className="mb-2 text-center text-sm text-white/55">
            {hint}
          </p>
        ) : null}
        <button
          type="button"
          data-testid="start-game"
          disabled={!ready}
          onClick={game.startGame}
          className="mb-1 min-h-14 w-full bg-[#C8FF00] font-sans text-sm font-bold uppercase tracking-[0.18em] text-[#09090B] disabled:opacity-35"
        >
          Ajde
        </button>
      </div>
    </div>
  );
}
