import { useEffect, useRef, useState } from "react";
import type { SoundName } from "../lib/audio";
import { renderSegments } from "../lib/engine";
import type { Phase, Turn } from "../lib/engine";
import { SPICE_META, type PenaltyCard, type PlayCard, type Player, type SpiceLevel } from "../types";
import { cn } from "./bits";

function Countdown({
  seconds,
  resetKey,
  onTick,
  onAlarm,
}: {
  seconds: number;
  resetKey: string;
  onTick: () => void;
  onAlarm: () => void;
}) {
  const [left, setLeft] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const tickRef = useRef(onTick);
  const alarmRef = useRef(onAlarm);
  const alarmed = useRef(false);
  tickRef.current = onTick;
  alarmRef.current = onAlarm;

  useEffect(() => {
    setLeft(null);
    setRunning(false);
    alarmed.current = false;
  }, [resetKey, seconds]);

  useEffect(() => {
    if (!running || left === null) return;
    if (left <= 0) {
      setRunning(false);
      if (!alarmed.current) {
        alarmed.current = true;
        alarmRef.current();
      }
      return;
    }
    if (left <= 3) tickRef.current();
    const id = window.setTimeout(() => setLeft((value) => (value === null ? value : value - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [running, left]);

  const shown = left === null ? seconds : left;
  const done = left === 0 && !running;
  const width = `${Math.max(0, (shown / seconds) * 100)}%`;

  if (left === null) {
    return (
      <button
        type="button"
        data-testid="timer-start"
        onClick={() => {
          alarmed.current = false;
          setLeft(seconds);
          setRunning(true);
        }}
        className="flex w-full items-center justify-between border-2 border-white/70 bg-black px-4 py-3 text-left"
      >
        <span>
          <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#C8FF00]">Časovnik</span>
          <span className="block text-sm text-white/70">Tapni, ko ste pripravljeni</span>
        </span>
        <span className="font-display text-3xl tabular-nums">{seconds}</span>
      </button>
    );
  }

  return (
    <div data-testid="timer-running" aria-live="polite" className="border-2 border-white/70 bg-black px-4 py-3">
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
        <div className="h-full bg-[#C8FF00]" style={{ width }} />
      </div>
      {done ? (
        <p data-testid="timer-done" className="mt-2 font-display text-2xl text-[#FF6B00]">
          Čas je potekel
        </p>
      ) : (
        <p className="mt-1 font-display text-5xl tabular-nums leading-none">{shown}</p>
      )}
    </div>
  );
}

function Highlighted({
  text,
  name,
  male,
  female,
}: {
  text: string;
  name: string | null;
  male: string | null;
  female: string | null;
}) {
  const segments = renderSegments(text, name, { male, female });
  return (
    <p data-testid="card-text" className="text-pretty text-[1.45rem] font-medium leading-snug text-[#F6F3EC]">
      {segments.map((segment, index) =>
        segment.hit ? (
          <span
            key={`${segment.text}-${index}`}
            className="inline rounded-md bg-[#C8FF00] px-1 py-0.5 align-baseline font-display text-[0.82em] font-bold leading-none text-[#09090B] [box-decoration-break:clone]"
          >
            {segment.text}
          </span>
        ) : (
          <span key={`${index}-${segment.text.slice(0, 12)}`}>{segment.text}</span>
        ),
      )}
    </p>
  );
}

function Face({
  kind,
  level,
  text,
  target,
  male,
  female,
  drink,
  timerSeconds,
  resetKey,
  custom,
  kicker,
  onTick,
  onAlarm,
  heat,
}: {
  kind: "question" | "dare" | "penalty";
  level: SpiceLevel;
  text: string;
  target: Player | null;
  male: Player | null;
  female: Player | null;
  drink?: string;
  timerSeconds?: number;
  resetKey: string;
  custom?: boolean;
  kicker?: string;
  onTick: () => void;
  onAlarm: () => void;
  heat: boolean;
}) {
  const label = kind === "question" ? "VPRAŠANJE" : kind === "dare" ? "IZZIV" : "KAZEN";
  const tone = kind === "question" ? "text-[#00E5FF]" : kind === "dare" ? "text-[#FF1E6E]" : "text-[#FF6B00]";
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-start justify-between gap-3 px-4 pt-4">
        <div>
          <p data-testid="card-kind" className={cn("text-[11px] font-bold uppercase tracking-[0.22em]", tone)}>
            {label}
          </p>
          {kicker ? <p className="mt-1 text-xs text-white/50">{kicker}</p> : null}
        </div>
        <div
          data-testid="card-spice"
          data-level={level}
          className={cn(
            "shrink-0 -rotate-3 border-2 px-2 py-1 text-right",
            level >= 4 ? "border-[#FF3B30] text-[#FF6B00]" : "border-white/20 text-[#F6F3EC]",
          )}
        >
          <span className="block font-display text-lg leading-none">{level}</span>
          <span className="block text-[9px] font-bold uppercase tracking-[0.14em]">{SPICE_META[level].name}</span>
        </div>
      </div>
      {custom ? (
        <p className="px-4 pt-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#C8FF00]">Tvoja karta</p>
      ) : null}
      <div className="px-4 pt-3">
        {male && female ? (
          <>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FF1E6E]">Tip × bejba</p>
            <p data-testid="pair-names" className="font-display text-[1.35rem] leading-none">
              <span data-testid="target-name">
                {male.name} <span className="text-[#00E5FF]">(M)</span>
                <span className="mx-1 text-[#FF1E6E]">×</span>
                {female.name} <span className="text-[#FF1E6E]">(Ž)</span>
              </span>
            </p>
          </>
        ) : (
          <>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/45">{target ? "Tarča" : "Soba"}</p>
            <p data-testid="target-name" className="font-display text-2xl leading-none">
              {target ? target.name : "SOBA"}
            </p>
          </>
        )}
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-3">
        <div className="my-auto">
          {drink ? (
            <p
              data-testid="drink-badge"
              className="mb-3 inline-block -rotate-2 border-4 border-[#FF3B30] px-3 py-1 font-display text-[2.4rem] leading-none text-[#FF3B30]"
            >
              {drink}
            </p>
          ) : null}
          <Highlighted text={text} name={target?.name ?? null} male={male?.name ?? null} female={female?.name ?? null} />
        </div>
      </div>
      {timerSeconds ? (
        <div className="px-4 pb-4">
          <Countdown seconds={timerSeconds} resetKey={resetKey} onTick={onTick} onAlarm={onAlarm} />
        </div>
      ) : (
        <div className="h-2" data-heat={heat ? "yes" : "no"} />
      )}
    </div>
  );
}

export function CardStage({
  phase,
  turn,
  onReveal,
  play,
}: {
  phase: Phase;
  turn: Turn;
  onReveal: () => void;
  play: (name: SoundName, spice?: number) => void;
}) {
  const flipped = phase === "face" || phase === "success";
  const playTick = () => play("tick");
  const playAlarm = () => play("alarm");

  if (phase === "penalty" && turn.penalty) {
    return (
      <div className="slam-in h-full" data-testid="penalty-card">
        <article
          className="card-face"
          data-kind="penalty"
          data-heat={turn.penalty.spiceLevel >= 4 ? String(turn.penalty.spiceLevel) : undefined}
        >
          <Face
            kind="penalty"
            level={turn.penalty.spiceLevel}
            text={turn.penalty.text}
            target={turn.penaltyTarget}
            male={null}
            female={null}
            drink={turn.penalty.drink}
            timerSeconds={turn.penalty.timerSeconds}
            resetKey={turn.penalty.id}
            kicker={`Stopnja ${turn.card.spiceLevel} · pij`}
            onTick={playTick}
            onAlarm={playAlarm}
            heat={turn.penalty.spiceLevel >= 4}
          />
        </article>
      </div>
    );
  }

  return (
    <div className="card-scene" data-testid="card-scene">
      <div className={cn("card-inner", flipped && "is-flipped")}>
        <button
          type="button"
          className="card-face back"
          data-testid="card-back"
          aria-hidden={flipped}
          tabIndex={flipped ? -1 : 0}
          onClick={onReveal}
        >
          <Back name={turn.active.name} />
        </button>
        <article
          className="card-face front"
          data-kind={turn.card.kind}
          data-heat={turn.card.spiceLevel >= 4 ? String(turn.card.spiceLevel) : undefined}
          aria-hidden={!flipped}
        >
          <Face
            kind={turn.card.kind}
            level={turn.card.spiceLevel}
            text={turn.card.text}
            target={turn.target}
            male={turn.male}
            female={turn.female}
            timerSeconds={turn.card.timerSeconds}
            resetKey={turn.card.id}
            custom={turn.card.custom}
            onTick={playTick}
            onAlarm={playAlarm}
            heat={turn.card.spiceLevel >= 4}
          />
          {phase === "success" ? (
            <div className="pointer-events-none absolute inset-0 grid place-items-center">
              <div className="stamp-pop border-4 border-[#C8FF00] bg-[#09090B] px-6 py-3 text-center">
                <div className="font-display text-6xl text-[#C8FF00]">GAS</div>
              </div>
            </div>
          ) : null}
        </article>
      </div>
    </div>
  );
}

function Back({ name }: { name: string }) {
  return (
    <div className="card-back-art flex h-full flex-col justify-between p-5">
      <div className="flex items-start justify-between">
        <p className="font-display text-sm tracking-tight">
          <span className="logo-dirty">DIRTY</span> <span className="text-[#C8FF00]">DECK</span>
        </p>
        <p className="rotate-6 border border-[#FF1E6E] px-2 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#FF1E6E]">
          Čez ramo ne
        </p>
      </div>
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C8FF00]">Daj fon</p>
        <p className="mt-2 break-words font-display text-5xl leading-[0.95]">{name}</p>
        <p className="mt-3 max-w-[16rem] text-sm text-white/70">Ko je fon v pravi roki, daj karto. Prej ne.</p>
      </div>
      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/50">Naredim ali pijem</p>
    </div>
  );
}

export type ShownCard = PlayCard | PenaltyCard;
