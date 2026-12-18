import { SPICE_LEVELS, type SpiceLevel, type SpiceMode, type SpiceSettings } from "../types";
import { activeSpiceLevels, bandLabel } from "../lib/spice";
import { cn } from "./bits";

const MODES: { id: SpiceMode; title: string; body: string }[] = [
  { id: "all", title: "Vse stopnje (1–5)", body: "Cel kup, od mal do kaosa." },
  { id: "escalation", title: "Stopnjevanje", body: "Začne pri 1–2 in se vsake štiri karte zaostri." },
  { id: "custom", title: "Izbrane stopnje", body: "Prižgi samo tisto, kar ekipa prenese." },
];

const CHIP: Record<SpiceLevel, string> = {
  1: "#C8FF00",
  2: "#00E5FF",
  3: "#FF1E6E",
  4: "#FF6B00",
  5: "#FF3B30",
};

export function SpicePicker({
  spice,
  completed,
  band,
  hint,
  onMode,
  onToggleLevel,
}: {
  spice: SpiceSettings;
  completed: number;
  band: SpiceLevel[] | null;
  hint: string | null;
  onMode: (mode: SpiceMode) => void;
  onToggleLevel: (level: SpiceLevel) => void;
}) {
  const live = band ?? activeSpiceLevels(spice, completed);
  return (
    <section>
      <h2 className="font-display text-lg">Špic</h2>
      <div className="mt-3 space-y-2">
        {MODES.map((mode) => {
          const selected = spice.mode === mode.id;
          return (
            <button
              key={mode.id}
              type="button"
              data-testid={`spice-${mode.id}`}
              aria-pressed={selected}
              onClick={() => onMode(mode.id)}
              className={cn(
                "w-full border-2 px-4 text-left",
                selected ? "border-[#C8FF00] bg-black py-2" : "min-h-12 border-white/25 bg-black py-2",
              )}
            >
              <span className={cn("block text-sm font-bold uppercase tracking-[0.12em]", selected ? "text-[#C8FF00]" : "text-[#F6F3EC]")}>
                {mode.title}
              </span>
              {selected ? <span className="mt-1 block text-xs text-white/55">{mode.body}</span> : null}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex gap-2" role={spice.mode === "custom" ? "group" : undefined} aria-label="Stopnje">
        {SPICE_LEVELS.map((level) => {
          const on = live.includes(level);
          const interactive = spice.mode === "custom";
          return (
            <button
              key={level}
              type="button"
              data-testid={`level-${level}`}
              disabled={!interactive}
              aria-pressed={interactive ? on : undefined}
              onClick={() => onToggleLevel(level)}
              className={cn(
                "grid h-12 flex-1 place-items-center border-2 font-display text-sm",
                !interactive && "opacity-80",
              )}
              style={{
                borderColor: CHIP[level],
                background: on ? CHIP[level] : "transparent",
                color: on ? "#09090B" : CHIP[level],
              }}
            >
              {level}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-white/50" data-testid="spice-band">
        {spice.mode === "escalation"
          ? `Zdaj pas ${bandLabel(live)}.`
          : spice.mode === "all"
            ? "Na karti vedno piše točna številka."
            : `Prižgane: ${live.join(", ")}.`}
      </p>
      {hint ? <p className="mt-1 text-sm text-[#FF6B00]">{hint}</p> : null}
    </section>
  );
}
