"use client";

import { useRef } from "react";
import { useBlockProgram } from "@/hooks/use-block-program";
import { useSimTelemetry } from "@/hooks/use-sim-telemetry";
import { blocks as B, demoProgram, type SerializedWorkspace } from "@/lib/blockly/interpreter";
import type { SimTelemetry } from "@/lib/lesson";
import { MicrobitBoardView } from "./MicrobitBoardView";
import { ProgramBar } from "./ProgramBar";

const DEMO = demoProgram(B.b("snaplab_show_icon", { ICON: "VOLCANO_1" }));

/** Course lesson 11: a volcano animation. The four frames in the right order and at the right pace make it erupt. */
export function Course11Sim({
  program: workspace,
  onTelemetry,
  onRunStart,
}: {
  program: SerializedWorkspace | null;
  onTelemetry?: (data: SimTelemetry) => void;
  onRunStart?: () => void;
}) {
  const program = useBlockProgram({
    program: workspace,
    demo: DEMO,
    getInputs: () => ({ light: 0, temp: 0, distance: 0 }),
    onStart: () => onRunStart?.(),
  });
  const outRef = useRef(program.outputs);
  outRef.current = program.outputs;

  useSimTelemetry(
    program.running,
    () => {
      const d = outRef.current.display;
      return { frame: d.kind === "icon" ? String(d.value) : "" };
    },
    onTelemetry,
  );

  const display = program.outputs.display;
  const frame = display.kind === "icon" && String(display.value).startsWith("VOLCANO_") ? Number(String(display.value).slice(8)) : 0;
  const erupting = frame === 4;

  return (
    <div className="flex flex-col gap-3">
      <div className={`flex flex-col items-center gap-4 rounded-2xl border-2 border-ink/10 p-5 transition-colors ${erupting ? "bg-coral/25" : "bg-sun/15"}`}>
        <MicrobitBoardView display={display} />
        <p className="text-6xl" aria-hidden>{["🌄", "⛰️", "🌋", "🌋", "🔥🌋🔥"][frame]}</p>
        <p className="font-extrabold">{frame === 0 ? "Núi lửa đang ngủ..." : erupting ? "Phun trào!" : `Khung hình ${frame} trên 4`}</p>
      </div>
      <ProgramBar program={program} />
    </div>
  );
}
