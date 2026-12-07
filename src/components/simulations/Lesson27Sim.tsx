"use client";

import { useRef, useState } from "react";
import { motion } from "motion/react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, CircleDot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBlockProgram } from "@/hooks/use-block-program";
import { useSimTelemetry } from "@/hooks/use-sim-telemetry";
import { blocks as B, demoProgram, type Inputs, type SerializedWorkspace } from "@/lib/blockly/interpreter";
import type { SimTelemetry } from "@/lib/lesson";
import { cn } from "@/lib/utils";
import { ProgramBar } from "./ProgramBar";

/** The glass reaches from 130 to 230 degrees, as on Yahboom's smart wiper build. */
const LOW = 130;
const HIGH = 230;
const REST = 180;
const END_SLACK = 5;
const PUSH_MS = 800;
const PRESS_MS = 600;
const AUTO_WINDOW_MS = 6000;
const EVENTS = ["", "WIPER_ONE_END", "WIPER_OTHER_END", "WIPER_AUTO"];

const DEMO = demoProgram(B.b("snaplab_servo360", { PIN: "P1" }, { ANGLE: { shadow: { type: "math_number", fields: { NUM: REST } } } }));

type Direction = NonNullable<Inputs["rocker"]>;
const PADS: { dir: Exclude<Direction, "NONE">; label: string; Icon: typeof ArrowUp; place: string }[] = [
  { dir: "UP", label: "Đẩy cần gạt lên", Icon: ArrowUp, place: "col-start-2" },
  { dir: "LEFT", label: "Đẩy cần gạt sang trái", Icon: ArrowLeft, place: "col-start-1" },
  { dir: "RIGHT", label: "Đẩy cần gạt sang phải", Icon: ArrowRight, place: "col-start-3" },
  { dir: "DOWN", label: "Đẩy cần gạt xuống", Icon: ArrowDown, place: "col-start-2" },
];

const endOf = (angle: number | undefined): "LOW" | "HIGH" | null =>
  angle === undefined ? null : angle <= LOW + END_SLACK ? "LOW" : angle >= HIGH - END_SLACK ? "HIGH" : null;

/** Lesson 27: a windscreen wiper driven by a joystick module, with an automatic sweep on a button. */
export function Lesson27Sim({
  program: workspace,
  onTelemetry,
  onRunStart,
}: {
  program: SerializedWorkspace | null;
  onTelemetry?: (data: SimTelemetry) => void;
  onRunStart?: () => void;
}) {
  const [pushed, setPushed] = useState<Direction>("NONE");
  const rocker = useRef<{ dir: Direction; until: number }>({ dir: "NONE", until: 0 });
  const button = useRef({ at: 0 });
  const phaseRef = useRef(0);
  const firstEnd = useRef<"LOW" | "HIGH" | null>(null);
  const swept = useRef(new Set<"LOW" | "HIGH">());

  const program = useBlockProgram({
    program: workspace,
    demo: DEMO,
    getInputs: () => ({
      light: 0,
      temp: 0,
      distance: 0,
      rocker: Date.now() < rocker.current.until ? rocker.current.dir : "NONE",
      moduleButton: Date.now() - button.current.at < PRESS_MS,
    }),
    onStart: () => {
      phaseRef.current = 0;
      firstEnd.current = null;
      swept.current.clear();
      onRunStart?.();
    },
  });
  const outRef = useRef(program.outputs);
  outRef.current = program.outputs;

  useSimTelemetry(
    program.running,
    () => {
      const angle = outRef.current.servo.P1;
      const now = Date.now();
      const end = endOf(angle);
      const joystickUsed = now - rocker.current.until < PUSH_MS;
      // Leaving the glass would bend the real wiper arm: start the checklist again.
      if (angle !== undefined && (angle < LOW || angle > HIGH)) {
        phaseRef.current = 0;
      } else if (phaseRef.current === 0 && joystickUsed && end) {
        phaseRef.current = 1;
        firstEnd.current = end;
      } else if (phaseRef.current === 1 && joystickUsed && end && end !== firstEnd.current) {
        phaseRef.current = 2;
        swept.current.clear();
      } else if (phaseRef.current === 2) {
        if (now - button.current.at > AUTO_WINDOW_MS) swept.current.clear();
        else if (end) swept.current.add(end);
        if (swept.current.size === 2) phaseRef.current = 3;
      }
      const event = EVENTS[phaseRef.current];
      return { wiper_deg: angle ?? REST, ...(event ? { event } : {}) };
    },
    onTelemetry,
  );

  const push = (dir: Direction) => {
    rocker.current = { dir, until: Date.now() + PUSH_MS };
    setPushed(dir);
    setTimeout(() => setPushed("NONE"), PUSH_MS);
  };

  const angle = program.outputs.servo.P1 ?? REST;
  const outside = angle < LOW || angle > HIGH;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-ink/10 bg-sky/10 p-5">
        <svg viewBox="0 0 300 170" className="w-full max-w-sm" role="img" aria-label={`Gạt mưa đang ở góc ${angle} độ`}>
          <path d="M20 160 L50 20 H250 L280 160 Z" fill="#d9efff" stroke="#1d2b4f" strokeWidth="6" strokeLinejoin="round" />
          {Array.from({ length: 14 }, (_, i) => (
            <circle key={i} cx={60 + ((i * 53) % 180)} cy={36 + ((i * 31) % 90)} r="4" fill="#3b9eff" opacity="0.5" />
          ))}
          <motion.line x1="150" y1="155" x2="150" y2="45" stroke={outside ? "#ff6b6b" : "#1d2b4f"} strokeWidth="9" strokeLinecap="round" style={{ originX: "150px", originY: "155px", transformBox: "view-box" }} animate={{ rotate: angle - REST }} transition={{ type: "spring", stiffness: 200, damping: 22 }} />
          <circle cx="150" cy="155" r="10" fill="#ffc83d" stroke="#1d2b4f" strokeWidth="4" />
        </svg>
        <p className={cn("rounded-full px-3 py-1 text-sm font-extrabold tabular-nums", outside ? "bg-coral text-white" : "bg-white")}>
          Góc gạt: {angle}°{outside ? " · ra ngoài kính rồi!" : ""}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-6">
          <div className="grid grid-cols-3 gap-1">
            {PADS.map(({ dir, label, Icon, place }) => (
              <Button key={dir} variant={pushed === dir ? "cta" : "soft"} className={place} onClick={() => push(dir)} aria-label={label}>
                <Icon className="h-5 w-5" aria-hidden />
              </Button>
            ))}
          </div>
          <Button variant="cta" size="lg" onClick={() => (button.current = { at: Date.now() })}>
            <CircleDot className="h-5 w-5" aria-hidden /> Bấm nút rời
          </Button>
        </div>
      </div>
      <ProgramBar program={program} />
    </div>
  );
}
