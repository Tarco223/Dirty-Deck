import { useState, type FormEvent } from "react";
import type { Gender, Player } from "../types";
import { igralci } from "../lib/slovene";
import { GenderBadge, cn } from "./bits";

export function PlayerEditor({
  players,
  onAdd,
  onRemove,
  onToggleGender,
  onClear,
  banner,
}: {
  players: Player[];
  onAdd: (name: string, gender: Gender) => string | null;
  onRemove: (id: string) => void;
  onToggleGender: (id: string) => void;
  onClear?: () => void;
  banner?: string | null;
}) {
  const [name, setName] = useState("");
  const [gender, setGender] = useState<Gender>("M");
  const [error, setError] = useState<string | null>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const message = onAdd(name, gender);
    if (message) {
      setError(message);
      return;
    }
    setError(null);
    setName("");
  };

  return (
    <div>
      <form onSubmit={submit} className="flex flex-wrap items-stretch gap-2">
        <label className="min-w-[8.5rem] flex-1">
          <span className="sr-only">Ime igralca</span>
          <input
            data-testid="player-name"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (error) setError(null);
            }}
            maxLength={18}
            autoCapitalize="words"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="done"
            placeholder="npr. Maja"
            className="h-14 w-full border-2 border-white/40 bg-black px-4 text-base outline-none placeholder:text-white/30 focus:border-[#C8FF00]"
          />
        </label>
        <div className="flex shrink-0 border-2 border-white/40 p-1" role="group" aria-label="Spol">
          {(["M", "Ž"] as const).map((option) => (
            <button
              key={option}
              type="button"
              data-testid={option === "M" ? "gender-m" : "gender-z"}
              aria-pressed={gender === option}
              onClick={() => setGender(option)}
              className="rounded-xl"
            >
              <GenderBadge gender={option} active={gender === option} />
            </button>
          ))}
        </div>
        <button
          type="submit"
          data-testid="add-player"
          className="h-14 shrink-0 bg-[#C8FF00] px-4 font-sans text-sm font-bold uppercase tracking-[0.12em] text-[#09090B] active:scale-[0.98]"
        >
          Notri
        </button>
      </form>
      {error ? (
        <p key={error} className="shake mt-2 text-sm text-[#FF6B00]" role="alert">
          {error}
        </p>
      ) : players.length === 0 ? (
        <p className="mt-2 text-xs text-white/55">Tapni M ali Ž, če si zgrešil spol.</p>
      ) : null}
      {banner ? (
        <p className="mt-2 text-sm text-[#FF6B00]" role="alert">
          {banner}
        </p>
      ) : null}

      <div className="mt-3 flex items-center justify-between">
        <h2 className="font-display text-lg">{players.length === 0 ? "Ekipa" : igralci(players.length)}</h2>
        {onClear && players.length > 0 ? (
          <button type="button" onClick={onClear} className="text-xs font-bold uppercase tracking-[0.14em] text-white/50">
            Brisi
          </button>
        ) : null}
      </div>

      {players.length === 0 ? (
        <p className="mt-3 border-2 border-dashed border-white/30 px-4 py-3 text-sm text-white/60">
          Še ni nikogar. Vrzi notri vsaj dva.
        </p>
      ) : (
        <ul className="mt-2 space-y-1.5">
          {players.map((player) => (
            <li
              key={player.id}
              data-testid="player-row"
              className="flex items-center gap-2 border-2 border-white/20 bg-black px-2 py-1.5"
            >
              <button
                type="button"
                data-testid="player-gender"
                aria-label={`Spol: ${player.name}, zdaj ${player.gender}. Tapni za menjavo.`}
                onClick={() => onToggleGender(player.id)}
                className="rounded-xl"
              >
                <GenderBadge gender={player.gender} active />
              </button>
              <span className="min-w-0 flex-1 truncate text-base font-semibold">{player.name}</span>
              <button
                type="button"
                data-testid="remove-player"
                aria-label={`Odstrani ${player.name}`}
                onClick={() => onRemove(player.id)}
                className={cn("grid h-11 w-11 place-items-center rounded-full text-2xl text-white/60")}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
