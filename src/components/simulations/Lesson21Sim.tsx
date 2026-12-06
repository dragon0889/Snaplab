"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useAnimationControls } from "motion/react";
import { Dices } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBlockProgram } from "@/hooks/use-block-program";
import { useSimTelemetry } from "@/hooks/use-sim-telemetry";
import { blocks as B, demoProgram, type SerializedWorkspace } from "@/lib/blockly/interpreter";
import type { SimTelemetry } from "@/lib/lesson";
import { MicrobitBoardView } from "./MicrobitBoardView";
import { ProgramBar } from "./ProgramBar";

const FACES = [1, 2, 3, 4, 5, 6] as const;

// Sample program: shake, then show a random face.
const DEMO = demoProgram(
  B.b("snaplab_on_shake", {}, { DO: { block: B.b("snaplab_show_number", {}, { VALUE: { block: B.b("snaplab_random_int", { MIN: 1, MAX: 6 }) } }) } }),
);

/** Lesson 21: shake the virtual micro:bit and watch the die the student's blocks roll. */
export function Lesson21Sim({
  program: workspace,
  onTelemetry,
  onRunStart,
}: {
  program: SerializedWorkspace | null;
  onTelemetry?: (data: SimTelemetry) => void;
  onRunStart?: () => void;
}) {
  const [counts, setCounts] = useState<Record<number, number>>({ 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 });
  const [shakes, setShakes] = useState(0);
  const shakeRef = useRef(false);
  const waitingRef = useRef(false);
  const shakesRef = useRef(0);
  const controls = useAnimationControls();

  const program = useBlockProgram({
    program: workspace,
    demo: DEMO,
    // The shake is an event: the program sees it once, then it is gone.
    getInputs: () => {
      const shake = shakeRef.current;
      shakeRef.current = false;
      return { light: 0, temp: 0, distance: 0, shake };
    },
    onStart: () => {
      setCounts({ 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 });
      shakesRef.current = 0;
      setShakes(0);
      onRunStart?.();
    },
  });
  const outRef = useRef(program.outputs);
  outRef.current = program.outputs;

  const shake = () => {
    shakeRef.current = true;
    waitingRef.current = true;
    shakesRef.current += 1;
    setShakes(shakesRef.current);
    void controls.start({ rotate: [0, -14, 12, -10, 8, 0], x: [0, -10, 10, -6, 6, 0], transition: { duration: 0.45 } });
  };

  // Count the face the program showed after a shake (the same number twice in a row still counts).
  const display = program.outputs.display;
  useEffect(() => {
    if (waitingRef.current && display.kind === "number") {
      const face = Number(display.value);
      if (face >= 1 && face <= 6) setCounts((c) => ({ ...c, [face]: c[face] + 1 }));
      waitingRef.current = false;
    }
  }, [program.version, display]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        shake();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useSimTelemetry(
    program.running,
    () => ({ dice_value: outRef.current.display.kind === "number" ? Number(outRef.current.display.value) : 0, shake: shakesRef.current }),
    onTelemetry,
  );

  const max = Math.max(1, ...FACES.map((f) => counts[f]));
  const seen = FACES.filter((f) => counts[f] > 0).length;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col items-center gap-4 rounded-2xl border-2 border-ink/10 bg-sky/10 p-5">
        <motion.div animate={controls}>
          <MicrobitBoardView display={display} />
        </motion.div>
        <Button variant="cta" size="lg" onClick={shake} aria-label="Lắc micro:bit">
          <Dices className="h-5 w-5" aria-hidden /> Lắc micro:bit
        </Button>
        <p className="text-sm font-bold text-ink-soft">Con cũng có thể bấm phím cách để lắc.</p>
      </div>

      <div className="rounded-2xl bg-white p-3">
        <p className="mb-2 flex items-center justify-between font-bold">
          <span>Mặt đã ra ({shakes} lần lắc)</span>
          <span className="rounded-2xl bg-sun/30 px-3 py-1">{seen}/6 mặt</span>
        </p>
        <ul className="grid grid-cols-6 items-end gap-2" aria-label="Số lần ra của từng mặt xúc xắc">
          {FACES.map((f) => (
            <li key={f} className="flex flex-col items-center gap-1">
              <span className="text-sm font-extrabold tabular-nums">{counts[f]}</span>
              <span className="w-full rounded-t-xl bg-mint" style={{ height: 8 + (counts[f] / max) * 56 }} />
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-ink text-sm font-extrabold text-white">{f}</span>
            </li>
          ))}
        </ul>
      </div>
      <ProgramBar program={program} />
    </div>
  );
}
