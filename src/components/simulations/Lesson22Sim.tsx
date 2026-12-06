"use client";

import { useRef, useState } from "react";
import { motion } from "motion/react";
import { useBlockProgram } from "@/hooks/use-block-program";
import { useSimTelemetry } from "@/hooks/use-sim-telemetry";
import { blocks as B, demoProgram, type SerializedWorkspace } from "@/lib/blockly/interpreter";
import type { SimTelemetry } from "@/lib/lesson";
import { cn } from "@/lib/utils";
import { MicrobitBoardView } from "./MicrobitBoardView";
import { ProgramBar } from "./ProgramBar";

const MAX_TILT = 30;
/** The table counts as flat inside this many degrees, on either side. */
const FLAT_DEG = 3;

const DEMO = demoProgram(B.b("snaplab_show_icon", { ICON: "ARROW_UP" }));

/** Lesson 22: a spirit level. The student tilts the table; the micro:bit reads the tilt and shows ✓ when it is flat. */
export function Lesson22Sim({
  program: workspace,
  onTelemetry,
  onRunStart,
}: {
  program: SerializedWorkspace | null;
  onTelemetry?: (data: SimTelemetry) => void;
  onRunStart?: () => void;
}) {
  const [tilt, setTilt] = useState(12);
  const tiltRef = useRef(12);
  /** Set once the micro:bit has shown something other than ✓ while the table was tilted. */
  const rejectedTiltRef = useRef(false);

  const program = useBlockProgram({
    program: workspace,
    demo: DEMO,
    getInputs: () => ({ light: 0, temp: 0, distance: 0, tiltX: tiltRef.current }),
    onStart: () => {
      rejectedTiltRef.current = false;
      onRunStart?.();
    },
  });
  const outRef = useRef(program.outputs);
  outRef.current = program.outputs;

  useSimTelemetry(
    program.running,
    () => {
      const d = outRef.current.display;
      const flat = Math.abs(tiltRef.current) <= FLAT_DEG;
      const ticked = d.kind === "icon" && d.value === "CHECK";
      // A program that always shows ✓ must not pass: the micro:bit has to say "not flat" while the table is tilted too.
      if (!flat && !ticked) rejectedTiltRef.current = true;
      return { tilt_x_deg: tiltRef.current, level_ok: flat && ticked && rejectedTiltRef.current ? 1 : 0 };
    },
    onTelemetry,
  );

  const flat = Math.abs(tilt) <= FLAT_DEG;
  // The bubble floats to the high side of the tube.
  const bubbleX = (tilt / MAX_TILT) * 44;

  return (
    <div className="flex flex-col gap-3">
      <div className={cn("flex flex-col items-center gap-5 rounded-2xl border-2 border-ink/10 p-5 transition-colors", flat ? "bg-mint/25" : "bg-sky/10")}>
        <motion.div animate={{ rotate: -tilt * 0.6 }} transition={{ type: "spring", stiffness: 140, damping: 16 }} className="flex flex-col items-center gap-4">
          <svg viewBox="0 0 300 70" className="w-72 max-w-full" role="img" aria-label={`Ống thủy có bong bóng, bàn đang nghiêng ${tilt} độ`}>
            <rect x="6" y="10" width="288" height="50" rx="25" fill="#ffe9a8" stroke="#1d2b4f" strokeWidth="4" />
            <rect x="126" y="10" width="48" height="50" fill={flat ? "#2fd6a0" : "#fff3c9"} opacity="0.55" />
            <line x1="126" y1="10" x2="126" y2="60" stroke="#1d2b4f" strokeWidth="2.5" />
            <line x1="174" y1="10" x2="174" y2="60" stroke="#1d2b4f" strokeWidth="2.5" />
            <motion.circle cy="35" r="17" fill="#cdeeff" stroke="#1d2b4f" strokeWidth="3" animate={{ cx: 150 + bubbleX * 2.8 }} transition={{ type: "spring", stiffness: 120, damping: 14 }} />
          </svg>
          <MicrobitBoardView display={program.outputs.display} className="scale-90" />
        </motion.div>
        <p className={cn("rounded-2xl px-3 py-1 text-sm font-extrabold", flat ? "bg-go text-white" : "bg-white")}>
          {flat ? "Mặt bàn phẳng rồi!" : tilt > 0 ? "Bàn nghiêng sang phải" : "Bàn nghiêng sang trái"}
        </p>
      </div>

      <div className="rounded-2xl bg-sky/10 p-3">
        <label htmlFor="tilt-range" className="flex items-center justify-between font-bold">
          <span>Nghiêng cái bàn</span>
          <span className="rounded-2xl bg-white px-3 py-1 text-sky">{tilt}°</span>
        </label>
        <input
          id="tilt-range" type="range" min={-MAX_TILT} max={MAX_TILT} step={1} value={tilt}
          onChange={(e) => {
            const v = Number(e.target.value);
            tiltRef.current = v;
            setTilt(v);
          }}
          className="mt-2 h-3 w-full cursor-pointer accent-[#3b9eff]"
        />
      </div>
      <ProgramBar program={program} />
    </div>
  );
}
