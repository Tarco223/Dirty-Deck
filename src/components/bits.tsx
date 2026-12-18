import type { ButtonHTMLAttributes, ReactNode } from "react";
import type { Gender } from "../types";

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

const TONES = {
  lime: "bg-[#C8FF00] text-[#09090B]",
  hot: "border-2 border-[#FF3B30] bg-black text-[#FF3B30]",
  ember: "bg-[#FF3B30] text-white",
  ghost: "border-2 border-white bg-black text-[#F6F3EC]",
  violet: "bg-[#7B61FF] text-white",
} as const;

export function BigButton({
  tone,
  sub,
  className,
  type = "button",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  tone: keyof typeof TONES;
  sub?: string;
}) {
  return (
    <button
      type={type}
      className={cn(
        "min-h-14 w-full px-4 py-2 text-center transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-35",
        TONES[tone],
        className,
      )}
      {...props}
    >
      <span className="block font-sans text-sm font-bold uppercase tracking-[0.16em]">{children}</span>
      {sub ? (
        <span className="mt-0.5 block font-sans text-[11px] font-medium normal-case tracking-normal opacity-75">{sub}</span>
      ) : null}
    </button>
  );
}

export function Logo({ size = "lg" }: { size?: "lg" | "sm" }) {
  const big = size === "lg";
  return (
    <div className={big ? "leading-[0.82]" : "leading-none"}>
      <div className={cn("logo-dirty font-display font-extrabold tracking-tight text-[#F6F3EC]", big ? "text-[2.45rem]" : "text-[1.05rem]")}>
        DIRTY
      </div>
      <div className={cn("font-display font-extrabold tracking-tight text-[#C8FF00]", big ? "text-[2.45rem]" : "text-[1.05rem]")}>
        DECK
      </div>
    </div>
  );
}

export function GenderBadge({
  gender,
  active = false,
  className,
}: {
  gender: Gender;
  active?: boolean;
  className?: string;
}) {
  const hot = gender === "Ž";
  return (
    <span
      className={cn(
        "grid h-11 min-w-11 place-items-center rounded-xl border px-2 font-display text-sm",
        hot
          ? active
            ? "border-[#FF1E6E] bg-[#FF1E6E] text-[#09090B]"
            : "border-[#FF1E6E] text-[#FF1E6E]"
          : active
            ? "border-[#00E5FF] bg-[#00E5FF] text-[#09090B]"
            : "border-[#00E5FF] text-[#00E5FF]",
        className,
      )}
    >
      {gender}
    </span>
  );
}

export function Sheet({
  title,
  kicker,
  onClose,
  children,
}: {
  title: string;
  kicker?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className="absolute inset-0 z-40 flex flex-col justify-end">
      <button type="button" className="absolute inset-0 bg-black/75" aria-label="Zapri" onClick={onClose} />
      <div className="safe-bottom relative z-10 max-h-[88%] overflow-y-auto border-t-4 border-[#C8FF00] bg-[#0a0908] px-4 pt-4">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            {kicker ? <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#C8FF00]">{kicker}</p> : null}
            <h2 className="font-display text-[1.7rem] leading-none">{title}</h2>
          </div>
          <button
            type="button"
            data-testid="sheet-close"
            onClick={onClose}
            className="grid h-11 w-11 shrink-0 place-items-center border-2 border-white text-2xl leading-none"
            aria-label="Zapri"
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function IconButton({
  label,
  pressed,
  onClick,
  children,
  testId,
}: {
  label: string;
  pressed?: boolean;
  onClick: () => void;
  children: ReactNode;
  testId?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      data-testid={testId}
      onClick={onClick}
      className={cn(
        "grid h-11 w-11 place-items-center border-2",
        pressed ? "border-[#C8FF00] text-[#C8FF00]" : "border-white/15 text-[#F6F3EC]",
      )}
    >
      {children}
    </button>
  );
}

export function SpeakerIcon({ off }: { off: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 10h3l4-3v10l-4-3H4v-4Z" stroke="currentColor" strokeWidth="1.8" />
      {off ? (
        <path d="M16 10l5 5M21 10l-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      ) : (
        <path d="M16 9c1.2.8 2 1.8 2 3s-.8 2.2-2 3M18.5 7c2 1.4 3 3 3 5s-1 3.6-3 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      )}
    </svg>
  );
}
