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

/** Before calibration the compass is off by this many degrees (a nearby magnet, a metal desk...). */
const UNCALIBRATED_ERROR = 55;
const TOLERANCE = 30;
const DIRECTIONS = [
  { letter: "N", token: "NORTH_OK", center: 0 },
  { letter: "E", token: "EAST_OK", center: 90 },
  { letter: "S", token: "SOUTH_OK", center: 180 },
  { letter: "W", token: "WEST_OK", center: 270 },
] as const;

const angleGap = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360;
  return Math.min(d, 360 - d);
};

const DEMO = demoProgram(B.b("snaplab_show_text", { TEXT: "N" }));

/** Lesson 23: turn the micro:bit; it must be calibrated first, then its LED names the direction it points to. */
export function Lesson23Sim({
  program: workspace,
  onTelemetry,
  onRunStart,
}: {
  program: SerializedWorkspace | null;
  onTelemetry?: (data: SimTelemetry) => void;
  onRunStart?: () => void;
}) {
  const [facing, setFacing] = useState(40);
  const facingRef = useRef(40);
  const calibratedRef = useRef(false);

  const program = useBlockProgram({
    program: workspace,
    demo: DEMO,
    getInputs: () => {
      const error = calibratedRef.current ? 0 : UNCALIBRATED_ERROR;
      return { light: 0, temp: 0, distance: 0, heading: (facingRef.current + error) % 360 };
    },
    onStart: () => {
      calibratedRef.current = false;
      onRunStart?.();
    },
  });
  const outRef = useRef(program.outputs);
  outRef.current = program.outputs;
  calibratedRef.current = calibratedRef.current || program.outputs.compassCalibrated;
  const calibrated = calibratedRef.current;

  useSimTelemetry(
    program.running,
    () => {
      const d = outRef.current.display;
      const shown = d.kind === "text" ? String(d.value).toUpperCase() : "";
      const hit = DIRECTIONS.find((x) => x.letter === shown && angleGap(facingRef.current, x.center) <= TOLERANCE);
      const reported = (facingRef.current + (calibratedRef.current ? 0 : UNCALIBRATED_ERROR)) % 360;
      return { heading_deg: reported, calibrated: calibratedRef.current ? 1 : 0, ...(hit ? { event: hit.token } : {}) };
    },
    onTelemetry,
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col items-center gap-4 rounded-2xl border-2 border-ink/10 bg-sky/10 p-5">
        <div className="relative h-52 w-52" role="img" aria-label={`La bàn: micro:bit đang quay về hướng ${facing} độ`}>
          <svg viewBox="0 0 200 200" className="h-full w-full">
            <circle cx="100" cy="100" r="94" fill="#fff" stroke="#1d2b4f" strokeWidth="5" />
            {DIRECTIONS.map((x) => (
              <text key={x.letter} x={100 + 76 * Math.sin((x.center * Math.PI) / 180)} y={106 - 76 * Math.cos((x.center * Math.PI) / 180)} textAnchor="middle" fontSize="20" fontWeight="800" fill={x.letter === "N" ? "#ff5a5f" : "#1d2b4f"}>
                {x.letter}
              </text>
            ))}
          </svg>
          <motion.div className="absolute inset-0" animate={{ rotate: facing }} transition={{ type: "spring", stiffness: 90, damping: 14 }}>
            <svg viewBox="0 0 200 200" className="h-full w-full">
              <polygon points="100,28 114,100 86,100" fill="#ff5a5f" stroke="#1d2b4f" strokeWidth="3" />
              <polygon points="100,172 114,100 86,100" fill="#cfd8ee" stroke="#1d2b4f" strokeWidth="3" />
              <circle cx="100" cy="100" r="7" fill="#1d2b4f" />
            </svg>
          </motion.div>
        </div>
        <MicrobitBoardView display={program.outputs.display} className="scale-90" />
        <p className={cn("rounded-2xl px-3 py-1 text-sm font-extrabold", calibrated ? "bg-go text-white" : "bg-sun/40")}>
          {calibrated ? "La bàn đã hiệu chuẩn ✓" : "La bàn chưa hiệu chuẩn: có thể đang lệch"}
        </p>
      </div>

      <div className="rounded-2xl bg-sky/10 p-3">
        <label htmlFor="facing-range" className="flex items-center justify-between font-bold">
          <span>Xoay micro:bit</span>
          <span className="rounded-2xl bg-white px-3 py-1 text-sky">{facing}°</span>
        </label>
        <input
          id="facing-range" type="range" min={0} max={359} step={1} value={facing}
          onChange={(e) => {
            const v = Number(e.target.value);
            facingRef.current = v;
            setFacing(v);
          }}
          className="mt-2 h-3 w-full cursor-pointer accent-[#3b9eff]"
        />
      </div>
      <ProgramBar program={program} />
    </div>
  );
}
