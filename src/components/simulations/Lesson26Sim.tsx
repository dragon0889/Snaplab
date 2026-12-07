"use client";

import { useRef, useState } from "react";
import { motion } from "motion/react";
import { PiggyBank } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBlockProgram } from "@/hooks/use-block-program";
import { useSimTelemetry } from "@/hooks/use-sim-telemetry";
import { blocks as B, demoProgram, type SerializedWorkspace } from "@/lib/blockly/interpreter";
import type { SimTelemetry } from "@/lib/lesson";
import { SevenSegment } from "./SevenSegment";
import { ProgramBar } from "./ProgramBar";

/** How long one falling coin covers the infrared module: long enough that a careless loop counts it many times. */
const COIN_MS = 700;
const GOAL_COINS = 5;

const DEMO = demoProgram(B.b("snaplab_tube_show", {}, { VALUE: { block: B.b("snaplab_memory_get") } }));

/** Lesson 26: a coin-counting piggy bank with an infrared module and a 4-digit display. */
export function Lesson26Sim({
  program: workspace,
  onTelemetry,
  onRunStart,
}: {
  program: SerializedWorkspace | null;
  onTelemetry?: (data: SimTelemetry) => void;
  onRunStart?: () => void;
}) {
  const [coins, setCoins] = useState(0);
  const [falling, setFalling] = useState(false);
  const coinsRef = useRef(0);
  const blockedUntil = useRef(0);

  const program = useBlockProgram({
    program: workspace,
    demo: DEMO,
    getInputs: () => ({ light: 0, temp: 0, distance: 0, irBlocked: Date.now() < blockedUntil.current }),
    onStart: () => {
      coinsRef.current = 0;
      setCoins(0);
      onRunStart?.();
    },
  });
  const outRef = useRef(program.outputs);
  outRef.current = program.outputs;

  useSimTelemetry(
    program.running,
    () => {
      const tube = outRef.current.tube;
      const clear = Date.now() >= blockedUntil.current;
      const ok = clear && coinsRef.current >= GOAL_COINS && tube === coinsRef.current;
      return { coins_dropped: coinsRef.current, tube_value: tube ?? -1, ir: clear ? 0 : 1, coins_counted_ok: ok ? 1 : 0 };
    },
    onTelemetry,
  );

  const drop = () => {
    if (!program.running || Date.now() < blockedUntil.current) return;
    blockedUntil.current = Date.now() + COIN_MS;
    coinsRef.current += 1;
    setCoins(coinsRef.current);
    setFalling(true);
    setTimeout(() => setFalling(false), COIN_MS);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col items-center gap-4 rounded-2xl border-2 border-ink/10 bg-sky/10 p-5">
        <SevenSegment value={program.outputs.tube} />
        <div className="relative flex h-40 w-48 items-end justify-center">
          {falling && (
            <motion.span className="absolute top-0 h-10 w-10 rounded-full border-4 border-ink bg-sun" initial={{ y: 0 }} animate={{ y: 70 }} transition={{ duration: COIN_MS / 1000, ease: "linear" }} />
          )}
          <PiggyBank className="h-28 w-28 text-coral" aria-hidden />
        </div>
        <p className="rounded-full bg-white px-3 py-1 text-sm font-extrabold">Hồng ngoại: {falling ? "đang thấy xu" : "khe trống"}</p>
        <Button variant="cta" size="lg" onClick={drop} disabled={!program.running || falling}>
          Thả 1 xu
        </Button>
        <p className="text-sm font-bold text-ink/70">
          Con đã thả {coins} xu{program.running ? "" : ". Bấm chạy chương trình trước rồi thả xu nhé!"}
        </p>
      </div>
      <ProgramBar program={program} />
    </div>
  );
}
