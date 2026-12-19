"use client";

import { useRef, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBlockProgram } from "@/hooks/use-block-program";
import { useSimTelemetry } from "@/hooks/use-sim-telemetry";
import { blocks as B, demoProgram, type SerializedWorkspace } from "@/lib/blockly/interpreter";
import type { SimTelemetry } from "@/lib/lesson";
import { MicrobitBoardView } from "./MicrobitBoardView";
import { ProgramBar } from "./ProgramBar";

const MAX_LIGHT = 1023;
/** Hidden bounds the lesson grades with: at most DARK is a dark room, at least BRIGHT is a bright one. */
const DARK = 100;
const BRIGHT = 500;

const DEMO = demoProgram(B.b("snaplab_show_icon", { ICON: "LAMP" }));

/** Course lesson 5: a night light. The student dims the room; the micro:bit measures it and decides about the lamp. */
export function Course05Sim({
  program: workspace,
  onTelemetry,
  onRunStart,
}: {
  program: SerializedWorkspace | null;
  onTelemetry?: (data: SimTelemetry) => void;
  onRunStart?: () => void;
}) {
  const [light, setLight] = useState(700);
  const lightRef = useRef(700);
  const phaseRef = useRef(0);

  const program = useBlockProgram({
    program: workspace,
    demo: DEMO,
    getInputs: () => ({ light: lightRef.current, temp: 0, distance: 0 }),
    onStart: () => {
      phaseRef.current = 0;
      onRunStart?.();
    },
  });
  const outRef = useRef(program.outputs);
  outRef.current = program.outputs;

  const set = (v: number) => {
    lightRef.current = v;
    setLight(v);
  };

  useSimTelemetry(
    program.running,
    () => {
      const d = outRef.current.display;
      const lampOn = d.kind === "icon" && d.value === "LAMP";
      const v = lightRef.current;
      // Dark + lamp on, and later bright + lamp off.
      if (phaseRef.current === 0 && v <= DARK && lampOn) phaseRef.current = 1;
      else if (phaseRef.current === 1 && v >= BRIGHT && !lampOn) phaseRef.current = 2;
      const event = ["", "NIGHT_LAMP_ON", "DAY_LAMP_OFF"][phaseRef.current];
      return { light: v, lamp: lampOn ? 1 : 0, ...(event ? { event } : {}) };
    },
    onTelemetry,
  );

  const display = program.outputs.display;
  const lampOn = display.kind === "icon" && display.value === "LAMP";
  // The room darkens as the slider goes down.
  const dim = 1 - light / MAX_LIGHT;

  return (
    <div className="flex flex-col gap-3">
      <div className="relative flex flex-col items-center gap-4 overflow-hidden rounded-2xl border-2 border-ink/10 bg-sun/20 p-5">
        <div className="pointer-events-none absolute inset-0 bg-ink transition-opacity" style={{ opacity: dim * 0.85 }} aria-hidden />
        <div className="relative flex flex-col items-center gap-4">
          <span className="text-5xl" aria-hidden>{light > 400 ? "🏠" : "🌙"}</span>
          <MicrobitBoardView display={display} />
          <p className={`rounded-2xl px-4 py-1 text-sm font-extrabold ${lampOn ? "bg-sun text-ink" : "bg-white/80 text-ink"}`}>
            {lampOn ? "Đèn ngủ đang sáng" : "Đèn ngủ đang tắt"}
          </p>
        </div>
      </div>

      <div className="rounded-2xl bg-sun/20 p-3">
        <label htmlFor="light-range" className="flex items-center justify-between font-bold">
          <span>Ánh sáng trong phòng</span>
          <span className="rounded-2xl bg-white px-3 py-1 tabular-nums">{light}</span>
        </label>
        <input
          id="light-range" type="range" min={0} max={MAX_LIGHT} step={1} value={light}
          onChange={(e) => set(Number(e.target.value))}
          className="mt-2 h-3 w-full cursor-pointer accent-[#ffc83d]"
        />
        <div className="mt-2 flex flex-wrap gap-2">
          <Button variant="soft" onClick={() => set(30)}><Moon className="h-4 w-4" aria-hidden /> Tắt đèn phòng</Button>
          <Button variant="soft" onClick={() => set(850)}><Sun className="h-4 w-4" aria-hidden /> Bật đèn phòng</Button>
        </div>
      </div>
      <ProgramBar program={program} />
    </div>
  );
}
