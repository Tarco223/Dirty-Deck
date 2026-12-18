import { useGame } from "./game/useGame";
import { GameScreen } from "./components/GameScreen";
import { Overlays } from "./components/Sheets";
import { SetupScreen } from "./components/SetupScreen";

export function App() {
  const game = useGame();
  return (
    <div className="relative flex h-dvh items-center justify-center overflow-hidden bg-[#050507] text-[#F6F3EC]">
      <div className="pointer-events-none absolute left-[-1vw] top-1/2 hidden -translate-y-1/2 select-none font-display text-[11vw] font-extrabold leading-[0.8] text-white/[0.04] lg:block">
        DIRTY
        <br />
        DECK
      </div>
      <div
        data-testid="app"
        className="stage relative flex h-dvh w-full max-w-[440px] flex-col overflow-hidden bg-[#09090B] sm:h-[calc(100dvh-2rem)] sm:border-2 sm:border-[#C8FF00]"
      >
        <div className="ambient pointer-events-none absolute inset-0" />
        <h1 className="sr-only">DIRTY DECK</h1>
        {game.screen === "setup" ? <SetupScreen game={game} /> : <GameScreen game={game} />}
        <Overlays game={game} />
        <div className="sr-only" aria-live="polite">
          {game.live}
        </div>
      </div>
      <div className="grain" aria-hidden="true" />
    </div>
  );
}
