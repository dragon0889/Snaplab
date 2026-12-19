"use client";

import { useRef, useState } from "react";
import { useBlockProgram } from "@/hooks/use-block-program";
import { useSimTelemetry } from "@/hooks/use-sim-telemetry";
import { blocks as B, demoProgram, type SerializedWorkspace } from "@/lib/blockly/interpreter";
import type { SimTelemetry } from "@/lib/lesson";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { MicrobitBoardView } from "./MicrobitBoardView";
import { ProgramBar } from "./ProgramBar";

const NOTES = [
  { name: "Đô", hz: 262 },
  { name: "Mi", hz: 330 },
  { name: "Sol", hz: 392 },
  { name: "Đô cao", hz: 523 },
] as const;

const DEMO = demoProgram(B.b("snaplab_play_tone_hz", {}, { FREQ: { shadow: B.b("math_number", { NUM: 262 }) } }));

/** Course lesson 14: a tilt piano. The student tilts the micro:bit; the notes they chose for each tilt light up on the keys. */
export function Course14Sim({
  program: workspace,
  onTelemetry,
  onRunStart,
}: {
  program: SerializedWorkspace | null;
  onTelemetry?: (data: SimTelemetry) => void;
  onRunStart?: () => void;
}) {
  const [tilt, setTilt] = useState(0);
  const tiltRef = useRef(0);
  const program = useBlockProgram({
    program: workspace,
    demo: DEMO,
    getInputs: () => ({ light: 0, temp: 0, distance: 0, tiltX: tiltRef.current }),
    onStart: () => onRunStart?.(),
  });
  const outRef = useRef(program.outputs);
  outRef.current = program.outputs;

  const set = (v: number) => {
    tiltRef.current = v;
    setTilt(v);
  };

  useSimTelemetry(
    program.running,
    () => {
      const frame: SimTelemetry = { tilt_x: tiltRef.current };
      if (outRef.current.toneHz !== null) frame.tone_hz = Math.round(outRef.current.toneHz);
      return frame;
    },
    onTelemetry,
  );

  const hz = program.outputs.toneHz;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col items-center gap-4 rounded-2xl border-2 border-ink/10 bg-grape/10 p-5">
        <div style={{ transform: `rotate(${tilt}deg)` }} className="transition-transform duration-150">
          <MicrobitBoardView display={program.outputs.display} />
        </div>
        <p className="rounded-2xl bg-white px-4 py-1 font-extrabold tabular-nums">{hz === null ? "Chưa có nốt nào" : `Đang phát ${Math.round(hz)} Hz`}</p>
        <ul className="grid w-full max-w-md grid-cols-4 gap-2" aria-label="Phím đàn">
          {NOTES.map((n) => (
            <li
              key={n.hz}
              className={cn("rounded-2xl border-2 px-2 py-6 text-center text-sm font-extrabold", hz !== null && Math.abs(hz - n.hz) < 15 ? "border-ink bg-sun" : "border-ink/10 bg-white")}
            >
              {n.name}<br /><span className="text-xs font-bold text-ink-soft">{n.hz} Hz</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-2xl bg-sun/20 p-3">
        <label htmlFor="tilt-range" className="flex items-center justify-between font-bold">
          <span>Độ nghiêng sang phải</span>
          <span className="rounded-2xl bg-white px-3 py-1 tabular-nums">{tilt}°</span>
        </label>
        <input
          id="tilt-range" type="range" min={-90} max={90} step={1} value={tilt}
          onChange={(e) => set(Number(e.target.value))}
          className="mt-2 h-3 w-full cursor-pointer accent-[#ffc83d]"
        />
        <div className="mt-2 flex flex-wrap gap-2">
          <Button variant="soft" onClick={() => set(-45)}>Nghiêng trái</Button>
          <Button variant="soft" onClick={() => set(0)}>Để phẳng</Button>
          <Button variant="soft" onClick={() => set(45)}>Nghiêng phải</Button>
        </div>
      </div>
      <ProgramBar program={program} />
    </div>
  );
}
