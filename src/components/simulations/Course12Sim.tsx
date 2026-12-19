"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { useBlockProgram } from "@/hooks/use-block-program";
import { useSimTelemetry } from "@/hooks/use-sim-telemetry";
import { blocks as B, demoProgram, type SerializedWorkspace } from "@/lib/blockly/interpreter";
import type { SimTelemetry } from "@/lib/lesson";
import { cn } from "@/lib/utils";
import { MicrobitBoardView } from "./MicrobitBoardView";
import { ProgramBar } from "./ProgramBar";

const ACTIVITIES = [
  { n: 1, label: "Nhảy dây", emoji: "🪢" },
  { n: 2, label: "Chống đẩy", emoji: "💪" },
  { n: 3, label: "Chạy tại chỗ", emoji: "🏃" },
  { n: 4, label: "Vươn vai", emoji: "🧘" },
] as const;

/** How long after a button press the simulation keeps sending telemetry. */
const LISTEN_MS = 6000;

const DEMO = demoProgram(B.b("snaplab_on_button_pressed", { BTN: "A" }, { DO: { block: B.b("snaplab_show_number", {}, { VALUE: { shadow: B.b("math_number", { NUM: 1 }) } }) } }));

/** Course lesson 12: an activity picker. Button A draws one of four activities from the family's table. */
export function Course12Sim({
  program: workspace,
  onTelemetry,
  onRunStart,
}: {
  program: SerializedWorkspace | null;
  onTelemetry?: (data: SimTelemetry) => void;
  onRunStart?: () => void;
}) {
  const pressesRef = useRef(0);
  // A program that only has "when button pressed" ends at once, so keep reporting for a while after each press.
  const pressedAtRef = useRef(0);
  const program = useBlockProgram({
    program: workspace,
    demo: DEMO,
    getInputs: () => ({ light: 0, temp: 0, distance: 0 }),
    onStart: () => {
      pressesRef.current = 0;
      onRunStart?.();
    },
  });
  const outRef = useRef(program.outputs);
  outRef.current = program.outputs;

  const press = (button: "A" | "B") => {
    pressedAtRef.current = Date.now();
    if (button === "A") pressesRef.current += 1;
    program.fireButton(button);
  };

  useSimTelemetry(
    program.running || Date.now() - pressedAtRef.current < LISTEN_MS,
    () => {
      const d = outRef.current.display;
      return { activity: d.kind === "number" ? Number(d.value) : -1, presses: pressesRef.current };
    },
    onTelemetry,
  );

  const display = program.outputs.display;
  const drawn = display.kind === "number" ? Number(display.value) : null;
  const hit = ACTIVITIES.find((a) => a.n === drawn);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col items-center gap-4 rounded-2xl border-2 border-ink/10 bg-mint/10 p-5">
        <MicrobitBoardView display={display} />
        <div className="flex gap-2">
          <Button variant="cta" size="lg" onClick={() => press("A")} aria-label="Bấm nút A">Bấm nút A</Button>
          <Button variant="soft" size="lg" onClick={() => press("B")} aria-label="Bấm nút B">Bấm nút B</Button>
        </div>
        <p className="min-h-7 text-lg font-extrabold">
          {hit ? `${hit.emoji} Cả nhà cùng: ${hit.label}!` : drawn !== null ? "Số này không có trong bảng hoạt động!" : "Bấm A để rút thăm"}
        </p>
      </div>
      <ul className="grid grid-cols-2 gap-2" aria-label="Bảng hoạt động của gia đình">
        {ACTIVITIES.map((a) => (
          <li key={a.n} className={cn("flex items-center gap-3 rounded-2xl p-3 font-bold", drawn === a.n ? "bg-sun" : "bg-white")}>
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-ink text-white">{a.n}</span>
            <span>{a.emoji} {a.label}</span>
          </li>
        ))}
      </ul>
      <ProgramBar program={program} />
    </div>
  );
}
