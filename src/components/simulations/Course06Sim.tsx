"use client";

import { useRef, useState } from "react";
import { motion, useAnimationControls } from "motion/react";
import { Dices } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBlockProgram } from "@/hooks/use-block-program";
import { useSimTelemetry } from "@/hooks/use-sim-telemetry";
import { blocks as B, demoProgram, type SerializedWorkspace } from "@/lib/blockly/interpreter";
import type { SimTelemetry } from "@/lib/lesson";
import { MicrobitBoardView } from "./MicrobitBoardView";
import { ProgramBar } from "./ProgramBar";

const SHAPES = [
  { id: "ROCK", label: "Búa", emoji: "✊" },
  { id: "PAPER", label: "Bao", emoji: "✋" },
  { id: "SCISSORS", label: "Kéo", emoji: "✌️" },
] as const;
/** Which shape beats which: key beats value. */
const BEATS: Record<string, string> = { ROCK: "SCISSORS", PAPER: "ROCK", SCISSORS: "PAPER" };

// Sample program: a shake shows a fixed paper, so students see where the pictures go before they add the dice.
const DEMO = demoProgram(B.b("snaplab_on_shake", {}, { DO: { block: B.b("snaplab_show_icon", { ICON: "PAPER" }) } }));

/** Course lesson 6: rock-paper-scissors. The student shakes the micro:bit; a friend picks a shape and the result is shown. */
export function Course06Sim({
  program: workspace,
  onTelemetry,
  onRunStart,
}: {
  program: SerializedWorkspace | null;
  onTelemetry?: (data: SimTelemetry) => void;
  onRunStart?: () => void;
}) {
  const [counts, setCounts] = useState<Record<string, number>>({ ROCK: 0, PAPER: 0, SCISSORS: 0 });
  const [friend, setFriend] = useState<string | null>(null);
  const [shakes, setShakes] = useState(0);
  const shakeRef = useRef(false);
  const waitingRef = useRef(false);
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
      setCounts({ ROCK: 0, PAPER: 0, SCISSORS: 0 });
      setFriend(null);
      setShakes(0);
      onRunStart?.();
    },
  });
  const outRef = useRef(program.outputs);
  outRef.current = program.outputs;

  const shake = () => {
    shakeRef.current = true;
    waitingRef.current = true;
    setShakes((n) => n + 1);
    setFriend(SHAPES[Math.floor(Math.random() * 3)].id);
    void controls.start({ rotate: [0, -14, 12, -10, 8, 0], transition: { duration: 0.45 } });
  };

  // Count the picture the program showed after a shake.
  const display = program.outputs.display;
  const lastVersion = useRef(-1);
  if (lastVersion.current !== program.version) {
    lastVersion.current = program.version;
    if (waitingRef.current && display.kind === "icon" && display.value in BEATS) {
      waitingRef.current = false;
      const id = String(display.value);
      queueMicrotask(() => setCounts((c) => ({ ...c, [id]: c[id] + 1 })));
    }
  }

  useSimTelemetry(program.running, () => ({ rps: outRef.current.display.kind === "icon" ? String(outRef.current.display.value) : "", shakes }), onTelemetry);

  const mine = display.kind === "icon" && display.value in BEATS ? String(display.value) : null;
  const verdict = !mine || !friend ? null : mine === friend ? "Hòa rồi!" : BEATS[mine] === friend ? "Con thắng!" : "Bạn thắng!";
  const emoji = (id: string | null) => SHAPES.find((s) => s.id === id)?.emoji ?? "❔";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col items-center gap-4 rounded-2xl border-2 border-ink/10 bg-sky/10 p-5">
        <motion.div animate={controls}>
          <MicrobitBoardView display={display} />
        </motion.div>
        <Button variant="cta" size="lg" onClick={shake} aria-label="Lắc micro:bit">
          <Dices className="h-5 w-5" aria-hidden /> Lắc micro:bit
        </Button>
      </div>
      <div className="grid grid-cols-3 items-center gap-2 rounded-2xl bg-white p-3 text-center">
        <p className="text-4xl" aria-label="Hình của con">{emoji(mine)}</p>
        <p className="font-extrabold">{verdict ?? "Lắc để thi đấu"}</p>
        <p className="text-4xl" aria-label="Hình của bạn">{emoji(friend)}</p>
        <p className="text-sm font-bold text-ink-soft">Con (micro:bit)</p>
        <p className="text-sm text-ink-soft">{shakes} lần lắc</p>
        <p className="text-sm font-bold text-ink-soft">Bạn</p>
      </div>
      <div className="flex justify-around rounded-2xl bg-sun/20 p-3 text-center font-bold" aria-label="Số lần ra của từng hình">
        {SHAPES.map((s) => (
          <p key={s.id}><span className="text-2xl">{s.emoji}</span><br />{s.label}: {counts[s.id]}</p>
        ))}
      </div>
      <ProgramBar program={program} />
    </div>
  );
}
