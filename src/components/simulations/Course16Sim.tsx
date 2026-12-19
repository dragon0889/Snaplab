"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useBlockProgram } from "@/hooks/use-block-program";
import { useSimTelemetry } from "@/hooks/use-sim-telemetry";
import { blocks as B, demoProgram, type SerializedWorkspace } from "@/lib/blockly/interpreter";
import type { SimTelemetry } from "@/lib/lesson";
import { cn } from "@/lib/utils";
import { MicrobitBoardView } from "./MicrobitBoardView";
import { ProgramBar } from "./ProgramBar";

const PLACES = [
  { id: "class", label: "Trong lớp học", emoji: "🏫", temp: 27 },
  { id: "sun", label: "Ngoài sân nắng", emoji: "☀️", temp: 36 },
  { id: "shade", label: "Dưới gốc cây", emoji: "🌳", temp: 31 },
] as const;

const DEMO = demoProgram(B.b("snaplab_forever", {}, { DO: { block: B.b("snaplab_show_number", {}, { VALUE: { block: B.b("snaplab_read_temp") } }) } }));

/** Course lesson 16: the hottest place. The student carries the micro:bit around and asks it to remember the highest temperature. */
export function Course16Sim({
  program: workspace,
  onTelemetry,
  onRunStart,
}: {
  program: SerializedWorkspace | null;
  onTelemetry?: (data: SimTelemetry) => void;
  onRunStart?: () => void;
}) {
  const [place, setPlace] = useState<(typeof PLACES)[number]>(PLACES[0]);
  const tempRef = useRef<number>(PLACES[0].temp);
  const program = useBlockProgram({
    program: workspace,
    demo: DEMO,
    getInputs: () => ({ light: 0, temp: tempRef.current, distance: 0 }),
    onStart: () => onRunStart?.(),
  });
  const outRef = useRef(program.outputs);
  outRef.current = program.outputs;

  const go = (p: (typeof PLACES)[number]) => {
    tempRef.current = p.temp;
    setPlace(p);
  };

  useSimTelemetry(
    program.running,
    () => {
      const d = outRef.current.display;
      return { temp_c: tempRef.current, shown: d.kind === "number" ? Number(d.value) : -1 };
    },
    onTelemetry,
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col items-center gap-4 rounded-2xl border-2 border-ink/10 bg-coral/10 p-5">
        <p className="text-5xl" aria-hidden>{place.emoji}</p>
        <MicrobitBoardView display={program.outputs.display} />
        <p className="rounded-2xl bg-white px-4 py-1 font-extrabold tabular-nums">{place.label}: nhiệt độ thật {place.temp}°C</p>
      </div>
      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Chọn nơi để đo">
        {PLACES.map((p) => (
          <Button key={p.id} variant="soft" className={cn(place.id === p.id && "ring-2 ring-ink")} onClick={() => go(p)}>
            {p.emoji} {p.label}
          </Button>
        ))}
      </div>
      <ProgramBar program={program} />
    </div>
  );
}
