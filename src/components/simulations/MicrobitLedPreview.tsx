import { cn } from "@/lib/utils";
import { SIGNAL_MEANING, SIGNAL_PATTERN, displayPattern, type LedDisplayValue, type LedPattern, type Signal } from "@/lib/microbit/led-patterns";

/** The micro:bit's 5x5 red LED matrix as it would look for a signal, so students see what the board will show. */
function MatrixSvg({ pattern, label, className }: { pattern: LedPattern; label: string; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={cn("h-16 w-16 shrink-0 rounded-2xl bg-ink", className)} role="img" aria-label={label}>
      {pattern.flatMap((row, r) =>
        [...row].map((cell, c) => (
          <circle key={`${r}-${c}`} cx={14 + c * 18} cy={14 + r * 18} r="6.5" fill={cell === "1" ? "#ff5a5f" : "#3a4a77"} />
        )),
      )}
    </svg>
  );
}

export function MicrobitLedMatrix({ signal, className }: { signal: Signal; className?: string }) {
  return <MatrixSvg pattern={SIGNAL_PATTERN[signal]} className={className} label={`Ma trận LED trên micro:bit hiện hình: ${SIGNAL_MEANING[signal]}`} />;
}

/** The LED matrix showing whatever the student's blocks put on it: a picture, a die face, a letter, or plain text. */
export function MicrobitDisplay({ display, className }: { display: LedDisplayValue; className?: string }) {
  const pattern = displayPattern(display);
  if (pattern) return <MatrixSvg pattern={pattern} className={className} label={`Ma trận LED trên micro:bit đang hiện: ${display.value}`} />;
  const text = display.kind === "none" ? "" : String(display.value);
  return (
    <div
      className={cn("grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-ink font-display text-2xl font-extrabold text-[#ff5a5f]", className)}
      role="img"
      aria-label={text ? `Ma trận LED trên micro:bit đang hiện: ${text}` : "Ma trận LED đang tắt"}
    >
      {text}
    </div>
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
