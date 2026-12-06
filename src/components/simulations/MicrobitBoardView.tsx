import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { LedDisplayValue } from "@/lib/microbit/led-patterns";
import { MicrobitDisplay } from "./MicrobitLedPreview";

/** A friendly micro:bit: dark board, the LED matrix in the middle, and the A and B buttons on the sides. */
export function MicrobitBoardView({ display, className, children }: { display: LedDisplayValue; className?: string; children?: ReactNode }) {
  return (
    <div className={cn("relative flex items-center gap-3 rounded-[28px] bg-ink px-4 py-5 shadow-float", className)}>
      <span className="grid h-9 w-9 place-items-center rounded-full bg-white/15 text-xs font-extrabold text-white" aria-hidden>A</span>
      <MicrobitDisplay display={display} className="h-28 w-28 bg-[#0e1730] text-5xl sm:h-32 sm:w-32" />
      <span className="grid h-9 w-9 place-items-center rounded-full bg-white/15 text-xs font-extrabold text-white" aria-hidden>B</span>
      {children}
    </div>
  );
}
