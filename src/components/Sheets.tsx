import { useState } from "react";
import type { GameApi } from "../game/useGame";
import { renderSegments } from "../lib/engine";
import { SPICE_LEVELS, SPICE_META, type CardKind, type SpiceLevel, type TargetGender } from "../types";
import { BigButton, Sheet, cn } from "./bits";
import { PlayerEditor } from "./PlayerEditor";
import { SpicePicker } from "./SpicePicker";

const RULES = [
  "Samo 18+. En fon. Daj ga tistemu, ki je na vrsti. Ne škil čez ramo.",
  "Karto narediš ali piješ. Samo gas ali šot.",
  "Zavrneš? Piješ kazen iste stopnje. Na karti piše, koliko: požirki, šot ali na ex.",
  "Dotik, poljub, naročje, popek: samo če oba na glas rečeta da. Kdor noče, pije.",
  "Nič se ne pošlje, razen če dvakrat reče da. Snemanje samo z da.",
];

const TARGETS: { id: TargetGender; label: string }[] = [
  { id: "self", label: "Za sobo" },
  { id: "any", label: "Kdorkoli drug" },
  { id: "M", label: "Fant v sobi" },
  { id: "Ž", label: "Punca v sobi" },
  { id: "opposite", label: "Nasprotni spol" },
  { id: "M_Z", label: "Tip + bejba" },
];

const TIMERS = [15, 20, 30, 45, 60] as const;

function CustomSheet({ game }: { game: GameApi }) {
  const [kind, setKind] = useState<CardKind>("dare");
  const [spiceLevel, setSpiceLevel] = useState<SpiceLevel>(2);
  const [target, setTarget] = useState<TargetGender>("any");
  const [text, setText] = useState("");
  const [timer, setTimer] = useState<number | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const sample = target === "Ž" ? "Maja" : "Jan";
  const preview = renderSegments(text, target === "self" || target === "M_Z" ? null : sample, {
    male: "Jan",
    female: "Maja",
  })
    .map((segment) => segment.text)
    .join("");

  return (
    <Sheet title="Svoja karta" kicker="Notranja šala" onClose={game.closeOverlay}>
      <div className="grid grid-cols-2 gap-2">
        {([
          ["question", "Vprašanje"],
          ["dare", "Izziv"],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={kind === id}
            onClick={() => setKind(id)}
            className={cn(
              "min-h-12 rounded-2xl border text-sm font-bold uppercase tracking-[0.12em]",
              kind === id ? "border-[#C8FF00] text-[#C8FF00]" : "border-white/15 text-white/70",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        {SPICE_LEVELS.map((level) => (
          <button
            key={level}
            type="button"
            aria-pressed={spiceLevel === level}
            onClick={() => setSpiceLevel(level)}
            className={cn(
              "grid h-11 flex-1 place-items-center rounded-xl border font-display text-sm",
              spiceLevel === level ? "border-[#C8FF00] bg-[#C8FF00] text-[#09090B]" : "border-white/15 text-white/70",
            )}
          >
            {level}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {TARGETS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={target === item.id}
            onClick={() => setTarget(item.id)}
            className={cn(
              "min-h-10 rounded-full border px-3 text-xs font-bold uppercase tracking-[0.08em]",
              target === item.id ? "border-[#00E5FF] text-[#00E5FF]" : "border-white/15 text-white/60",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      <label className="mt-4 block">
        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/45">Besedilo</span>
        <textarea
          data-testid="custom-text"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setSaved(null);
          }}
          rows={4}
          maxLength={320}
          placeholder="{target}, brez laganja: kam bi šle moje usta."
          className="mt-2 w-full rounded-2xl border border-white/15 bg-black/40 px-3 py-3 text-base outline-none focus:border-[#C8FF00]"
        />
      </label>
      <button
        type="button"
        className="mt-2 text-xs font-bold uppercase tracking-[0.14em] text-[#C8FF00]"
        onClick={() =>
          setText((value) => {
            const token = target === "M_Z" ? "{male} in {female}" : "{target}";
            if (target === "M_Z" && value.includes("{male}") && value.includes("{female}")) return value;
            if (target !== "M_Z" && value.includes("{target}")) return value;
            return `${value}${value && !value.endsWith(" ") ? " " : ""}${token}`;
          })
        }
      >
        {target === "M_Z" ? "Vstavi par" : "Vstavi {target}"}
      </button>
      <p className="mt-2 text-xs text-white/55">
        Ime ostane v imenovalniku. Piši »{"{target}"}, brez laganja …« ali »{"{male}"} in {"{female}"}«.
      </p>
      {preview.trim() ? <p className="mt-3 text-sm text-white/80">{preview}</p> : null}
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={timer === undefined}
          onClick={() => setTimer(undefined)}
          className={cn(
            "min-h-10 rounded-full border px-3 text-xs font-bold uppercase tracking-[0.08em]",
            timer === undefined ? "border-[#C8FF00] text-[#C8FF00]" : "border-white/15 text-white/55",
          )}
        >
          Brez časa
        </button>
        {TIMERS.map((seconds) => (
          <button
            key={seconds}
            type="button"
            aria-pressed={timer === seconds}
            onClick={() => setTimer(seconds)}
            className={cn(
              "min-h-10 rounded-full border px-3 text-xs font-bold uppercase tracking-[0.08em]",
              timer === seconds ? "border-[#C8FF00] text-[#C8FF00]" : "border-white/15 text-white/55",
            )}
          >
            {seconds} s
          </button>
        ))}
      </div>
      {error ? (
        <p data-testid="custom-error" className="mt-3 text-sm text-[#FF6B00]" role="alert">
          {error}
        </p>
      ) : null}
      {saved ? <p className="mt-3 text-sm text-[#C8FF00]">{saved}</p> : null}
      <div className="mt-4">
        <BigButton
          tone="lime"
          data-testid="custom-save"
          onClick={() => {
            const message = game.addCustom({ kind, spiceLevel, targetGender: target, text, timerSeconds: timer });
            if (message) {
              setError(message);
              setSaved(null);
              return;
            }
            setError(null);
            setText("");
            setSaved("Karta je v kupu.");
          }}
        >
          Shrani v kup
        </BigButton>
      </div>
      {game.customCards.length > 0 ? (
        <ul className="mt-5 space-y-2 pb-2">
          {game.customCards.map((card) => (
            <li key={card.id} className="flex items-start gap-3 rounded-2xl border border-white/10 px-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/40">
                  {card.kind === "question" ? "Vprašanje" : "Izziv"} · {card.spiceLevel} {SPICE_META[card.spiceLevel].name}
                </p>
                <p className="mt-1 text-sm">{card.text}</p>
              </div>
              <button
                type="button"
                aria-label="Odstrani karto"
                onClick={() => game.removeCustom(card.id)}
                className="grid h-11 w-11 shrink-0 place-items-center text-xl text-white/50"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </Sheet>
  );
}

export function Overlays({ game }: { game: GameApi }) {
  if (!game.overlay) return null;

  if (game.overlay === "rules") {
    return (
      <Sheet title="Kako se igra" kicker="Pravila hiše" onClose={game.closeOverlay}>
        <ol className="space-y-3 pb-4">
          {RULES.map((rule, index) => (
            <li key={rule} className="flex gap-3">
              <span className="font-display text-[#C8FF00]">{index + 1}</span>
              <span className="text-sm leading-relaxed text-white/80">{rule}</span>
            </li>
          ))}
        </ol>
      </Sheet>
    );
  }

  if (game.overlay === "spice") {
    return (
      <Sheet title="Vročina" kicker="Sredi igre" onClose={game.closeOverlay}>
        <SpicePicker
          spice={game.spice}
          completed={game.session?.completed ?? 0}
          band={game.session?.band ?? null}
          hint={game.spiceHint}
          onMode={game.setMode}
          onToggleLevel={game.toggleLevel}
        />
        <div className="h-4" />
      </Sheet>
    );
  }

  if (game.overlay === "players") {
    return (
      <Sheet title="Ekipa" kicker="Sredi igre" onClose={game.closeOverlay}>
        <PlayerEditor
          players={game.players}
          onAdd={game.addPlayer}
          onRemove={game.removePlayer}
          onToggleGender={game.toggleGender}
          banner={game.rosterError}
        />
        <div className="h-4" />
      </Sheet>
    );
  }

  if (game.overlay === "menu") {
    return (
      <Sheet title="Meni" kicker="Dirty Deck" onClose={game.closeOverlay}>
        <div className="space-y-2 pb-4">
          <BigButton tone="ghost" data-testid="open-players" onClick={() => game.openOverlay("players")}>
            Ekipa
          </BigButton>
          <BigButton tone="ghost" data-testid="open-custom-menu" onClick={() => game.openOverlay("custom")}>
            Svoja karta
          </BigButton>
          <BigButton tone="ghost" onClick={() => game.openOverlay("rules")}>
            Pravila
          </BigButton>
          <BigButton tone="hot" data-testid="open-end" onClick={() => game.openOverlay("end")}>
            Dovolj za nocoj
          </BigButton>
        </div>
      </Sheet>
    );
  }

  if (game.overlay === "end") {
    return (
      <Sheet title="Konec noči?" kicker="Brez drame" onClose={game.closeOverlay}>
        <p className="text-sm text-white/70">Runda pade. Ekipa ostane, da lahko takoj začnete novo.</p>
        <div className="mt-4 space-y-2 pb-4">
          <BigButton tone="lime" onClick={game.closeOverlay}>
            Še pijemo
          </BigButton>
          <BigButton tone="hot" data-testid="confirm-end" onClick={game.endGame}>
            Končaj
          </BigButton>
        </div>
      </Sheet>
    );
  }

  if (game.overlay === "custom") return <CustomSheet game={game} />;
  return null;
}
