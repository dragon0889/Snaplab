"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Flower2, Sun } from "lucide-react";
import { useBlockProgram } from "@/hooks/use-block-program";
import { useSimTelemetry } from "@/hooks/use-sim-telemetry";
import { blocks as B, demoProgram, type SerializedWorkspace } from "@/lib/blockly/interpreter";
import type { SimTelemetry } from "@/lib/lesson";
import { SevenSegment } from "./SevenSegment";
import { ProgramBar } from "./ProgramBar";

const MIN_DEG = 60;
const MAX_DEG = 300;
/** The sun moves between these spots on every run, so typing one fixed angle cannot work. */
const SUN_SPOTS = [90, 120, 150, 210, 240, 270];
const SERVO_DEG_PER_S = 500;
const TICK_MS = 40;
const SCAN_SPAN = 180;
const CLOSE_DEG = 15;
const SETTLE_MS = 300;

const DEMO = demoProgram(B.b("snaplab_tube_show", {}, { VALUE: { block: B.b("snaplab_module_light") } }));

const lightAt = (head: number, sun: number) => Math.max(60, Math.round(950 - Math.abs(head - sun) * 5));
/** The top of the dial is 180 degrees; smaller angles lean left. */
const lean = (deg: number) => (deg - 180) * 0.75;

/** Lesson 28: a sunflower that scans with a servo, remembers the brightest angle and turns back to it. */
export function Lesson28Sim({
  program: workspace,
  onTelemetry,
  onRunStart,
}: {
  program: SerializedWorkspace | null;
  onTelemetry?: (data: SimTelemetry) => void;
  onRunStart?: () => void;
}) {
  const [sun, setSun] = useState(120);
  const [head, setHead] = useState(180);
  const [hand, setHand] = useState(180);
  const sunRef = useRef(120);
  const headRef = useRef(180);
  const handRef = useRef(180);
  const span = useRef({ min: 180, max: 180 });
  const stillSince = useRef(0);
  const found = useRef(false);
  const runs = useRef(0);

  const program = useBlockProgram({
    program: workspace,
    demo: DEMO,
    getInputs: () => ({ light: 0, temp: 0, distance: 0, moduleLight: lightAt(headRef.current, sunRef.current) }),
    onStart: () => {
      const others = SUN_SPOTS.filter((s) => s !== sunRef.current);
      sunRef.current = others[(runs.current += 1) % others.length];
      setSun(sunRef.current);
      span.current = { min: headRef.current, max: headRef.current };
      found.current = false;
      onRunStart?.();
    },
  });
  const outRef = useRef(program.outputs);
  outRef.current = program.outputs;
  const runningRef = useRef(program.running);
  runningRef.current = program.running;

  // A real servo takes time to turn: the head chases the commanded angle, or the slider while nothing commands it.
  useEffect(() => {
    const id = setInterval(() => {
      const target = outRef.current.servo.P1 ?? (runningRef.current ? headRef.current : handRef.current);
      const step = (SERVO_DEG_PER_S * TICK_MS) / 1000;
      const gap = target - headRef.current;
      if (Math.abs(gap) < 0.5) return;
      headRef.current += Math.max(-step, Math.min(step, gap));
      stillSince.current = Date.now();
      span.current = { min: Math.min(span.current.min, headRef.current), max: Math.max(span.current.max, headRef.current) };
      setHead(headRef.current);
    }, TICK_MS);
    return () => clearInterval(id);
  }, []);

  useSimTelemetry(
    program.running,
    () => {
      const here = headRef.current;
      const scanned = span.current.max - span.current.min >= SCAN_SPAN;
      const settled = Date.now() - stillSince.current >= SETTLE_MS;
      if (scanned && settled && Math.abs(here - sunRef.current) <= CLOSE_DEG && outRef.current.tube !== null) found.current = true;
      return { module_light: lightAt(here, sunRef.current), head_deg: Math.round(here), ...(found.current ? { event: "SUN_FOUND" } : {}) };
    },
    onTelemetry,
  );

  const turnByHand = (deg: number) => {
    handRef.current = deg;
    setHand(deg);
    // A finished program leaves its servo angle behind; the slider takes over again.
    if (!program.running) delete program.outputs.servo.P1;
  };

  const shown = program.running ? program.outputs.tube : lightAt(head, sun);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-ink/10 bg-sky/10 p-5">
        <div className="relative h-48 w-72 max-w-full" role="img" aria-label={`Đầu hoa quay góc ${Math.round(head)} độ`}>
          <div className="absolute inset-x-0 bottom-0 mx-auto h-40 w-12" style={{ transformOrigin: "50% 100%", transform: `rotate(${lean(sun)}deg)` }}>
            <Sun className="mx-auto h-12 w-12 text-sun" fill="currentColor" aria-hidden />
          </div>
          <motion.div className="absolute inset-x-0 bottom-0 mx-auto flex h-28 w-14 flex-col items-center" style={{ transformOrigin: "50% 100%" }} animate={{ rotate: lean(head) }} transition={{ duration: TICK_MS / 1000, ease: "linear" }}>
            <Flower2 className="h-14 w-14 text-coral" aria-hidden />
            <span className="w-2 flex-1 rounded-full bg-mint" />
          </motion.div>
        </div>
        <SevenSegment value={shown} />
        <p className="rounded-full bg-white px-3 py-1 text-sm font-extrabold tabular-nums">
          Góc hoa: {Math.round(head)}° · Độ sáng: {lightAt(head, sun)}
        </p>
      </div>
      <div className="rounded-2xl bg-sun/20 p-3">
        <label htmlFor="flower-range" className="flex items-center justify-between font-bold">
          <span>Xoay thử đầu hoa bằng tay</span>
          <span className="rounded-2xl bg-white px-3 py-1 tabular-nums">{hand}°</span>
        </label>
        <input
          id="flower-range" type="range" min={MIN_DEG} max={MAX_DEG} step={1} value={hand} disabled={program.running}
          onChange={(e) => turnByHand(Number(e.target.value))}
          className="mt-2 h-3 w-full cursor-pointer accent-[#ffc83d] disabled:opacity-50"
        />
      </div>
      <ProgramBar program={program} />
    </div>
  );
}
