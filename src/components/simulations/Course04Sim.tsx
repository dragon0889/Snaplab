"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useAnimationControls } from "motion/react";
import { Footprints } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBlockProgram } from "@/hooks/use-block-program";
import { useSimTelemetry } from "@/hooks/use-sim-telemetry";
import { blocks as B, demoProgram, type SerializedWorkspace } from "@/lib/blockly/interpreter";
import type { SimTelemetry } from "@/lib/lesson";
import { MicrobitBoardView } from "./MicrobitBoardView";
import { ProgramBar } from "./ProgramBar";

const MILESTONES = [1, 5, 10] as const;

// Sample program: every shake adds one to the memory and shows it.
const addOne = { ...B.b("snaplab_memory_add", {}, { VALUE: { shadow: B.b("math_number", { NUM: 1 }) } }), next: { block: B.b("snaplab_show_number", {}, { VALUE: { block: B.b("snaplab_memory_get") } }) } };
const DEMO = demoProgram(B.b("snaplab_on_shake", {}, { DO: { block: addOne } }));

/** Course lesson 4: a pedometer. Each press of "Bước" is a step, which the micro:bit feels as one shake. */
export function Course04Sim({
  program: workspace,
  onTelemetry,
  onRunStart,
}: {
  program: SerializedWorkspace | null;
  onTelemetry?: (data: SimTelemetry) => void;
  onRunStart?: () => void;
}) {
  const [steps, setSteps] = useState(0);
  const stepsRef = useRef(0);
  const shakeRef = useRef(false);
  const milestoneRef = useRef(0);
  const controls = useAnimationControls();

  const program = useBlockProgram({
    program: workspace,
    demo: DEMO,
    getInputs: () => {
      const shake = shakeRef.current;
      shakeRef.current = false;
      return { light: 0, temp: 0, distance: 0, shake };
    },
    onStart: () => {
      stepsRef.current = 0;
      milestoneRef.current = 0;
      setSteps(0);
      onRunStart?.();
    },
  });
  const outRef = useRef(program.outputs);
  outRef.current = program.outputs;

  const step = () => {
    stepsRef.current += 1;
    setSteps(stepsRef.current);
    // The shake flag lives for 200 ms, long enough for the program to read it once.
    shakeRef.current = true;
    void controls.start({ y: [0, -14, 0], transition: { duration: 0.3 } });
  };

  const walkFive = () => {
    for (let i = 0; i < 5; i++) setTimeout(step, i * 500);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        step();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const display = program.outputs.display;
  useSimTelemetry(
    program.running,
    () => {
      const d = outRef.current.display;
      const shown = d.kind === "number" ? Number(d.value) : -1;
      const next = MILESTONES[milestoneRef.current];
      // A milestone counts once the screen shows exactly the number of steps walked so far.
      if (next !== undefined && stepsRef.current === next && shown === next) milestoneRef.current += 1;
      return { steps: stepsRef.current, shown, ...(milestoneRef.current > 0 ? { event: `STEP_${MILESTONES[milestoneRef.current - 1]}_SHOWN` } : {}) };
    },
    onTelemetry,
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col items-center gap-4 rounded-2xl border-2 border-ink/10 bg-mint/10 p-5">
        <motion.div animate={controls}>
          <MicrobitBoardView display={display} />
        </motion.div>
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="cta" size="lg" onClick={step} aria-label="Bước một bước">
            <Footprints className="h-5 w-5" aria-hidden /> Bước một bước
          </Button>
          <Button variant="soft" size="lg" onClick={walkFive}>Đi 5 bước</Button>
        </div>
        <p className="text-sm font-bold text-ink-soft">Con cũng có thể bấm phím cách để bước.</p>
      </div>
      <div className="rounded-2xl bg-white p-3">
        <p className="mb-2 flex items-center justify-between font-bold">
          <span>Con đã đi thật</span>
          <span className="rounded-2xl bg-sun/30 px-3 py-1 tabular-nums">{steps} bước</span>
        </p>
        <ul className="flex flex-wrap gap-1" aria-label="Dấu chân đã đi">
          {Array.from({ length: Math.min(steps, 30) }, (_, i) => (
            <li key={i} className="text-mint"><Footprints className="h-5 w-5" aria-hidden /></li>
          ))}
        </ul>
      </div>
      <ProgramBar program={program} />
    </div>
  );
}
