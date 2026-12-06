import { cn } from "@/lib/utils";
import { SIGNAL_MEANING, SIGNAL_PATTERN, type Signal } from "@/lib/microbit/led-patterns";

/** The micro:bit's 5x5 red LED matrix as it would look for a signal, so students see what the board will show. */
export function MicrobitLedMatrix({ signal, className }: { signal: Signal; className?: string }) {
  const pattern = SIGNAL_PATTERN[signal];
  return (
    <svg viewBox="0 0 100 100" className={cn("h-16 w-16 shrink-0 rounded-2xl bg-ink", className)} role="img" aria-label={`Ma trận LED trên micro:bit hiện hình: ${SIGNAL_MEANING[signal]}`}>
      {pattern.flatMap((row, r) =>
        [...row].map((cell, c) => (
          <circle key={`${r}-${c}`} cx={14 + c * 18} cy={14 + r * 18} r="6.5" fill={cell === "1" ? "#ff5a5f" : "#3a4a77"} />
        )),
      )}
    </svg>
  );
}

export function MicrobitLedPreview({ signal, className }: { signal: Signal; className?: string }) {
  return (
    <div className={cn("flex items-center gap-3 rounded-card border border-line bg-surface p-3", className)}>
      <MicrobitLedMatrix signal={signal} />
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-[.12em] text-ink-soft">Đèn trên micro:bit</p>
        <p className="font-display text-xl font-extrabold leading-tight">{SIGNAL_MEANING[signal]}</p>
        <p className="text-xs font-medium text-ink-soft">Mạch chỉ có đèn đỏ, nên mỗi màu là một hình.</p>
      </div>
    </div>
  );
}
