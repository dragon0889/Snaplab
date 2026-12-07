"use client";

import { useRef, useState } from "react";
import { motion } from "motion/react";
import { UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBlockProgram } from "@/hooks/use-block-program";
import { useSimTelemetry } from "@/hooks/use-sim-telemetry";
import { blocks as B, demoProgram, type SerializedWorkspace } from "@/lib/blockly/interpreter";
import type { SimTelemetry } from "@/lib/lesson";
import { cn } from "@/lib/utils";
import { ProgramBar } from "./ProgramBar";

/** Servo angles of the closed and open door, as on Yahboom's automatic door build. */
const CLOSED = { P1: 180, P2: 180 };
const OPEN = { P1: 270, P2: 80 };
const EVENTS = ["", "DOOR_IDLE", "DOOR_WELCOME", "DOOR_CLOSED_AGAIN"];
const GLOW: Record<string, string> = { WHITE: "#fff7c2", RED: "#ff6b6b", GREEN: "#2fd6a0", BLUE: "#3b9eff", OFF: "#3a4a77" };

const DEMO = demoProgram(B.b("snaplab_module_rgb", { COLOR: "BLUE" }));

const near = (value: number | undefined, target: number, slack: number) => value !== undefined && Math.abs(value - target) <= slack;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** Lesson 25: an automatic door. The PIR module sees a visitor; two servos swing the door open. */
export function Lesson25Sim({
  program: workspace,
  onTelemetry,
  onRunStart,
}: {
  program: SerializedWorkspace | null;
  onTelemetry?: (data: SimTelemetry) => void;
  onRunStart?: () => void;
}) {
  const [person, setPerson] = useState(false);
  const personRef = useRef(false);
  const phaseRef = useRef(0);

  const program = useBlockProgram({
    program: workspace,
    demo: DEMO,
    getInputs: () => ({ light: 0, temp: 0, distance: 0, pir: personRef.current }),
    onStart: () => {
      phaseRef.current = 0;
      onRunStart?.();
    },
  });
  const outRef = useRef(program.outputs);
  outRef.current = program.outputs;

  useSimTelemetry(
    program.running,
    () => {
      const { servo, moduleRgb } = outRef.current;
      const here = personRef.current;
      const closed = near(servo.P1, CLOSED.P1, 10) && near(servo.P2, CLOSED.P2, 10);
      const open = near(servo.P1, OPEN.P1, 20) && near(servo.P2, OPEN.P2, 20);
      if (phaseRef.current === 0 && !here && closed) phaseRef.current = 1;
      else if (phaseRef.current === 1 && here && open && moduleRgb !== "OFF") phaseRef.current = 2;
      else if (phaseRef.current === 2 && !here && closed && moduleRgb === "OFF") phaseRef.current = 3;
      const event = EVENTS[phaseRef.current];
      return { pir: here ? 1 : 0, door_p1: servo.P1 ?? CLOSED.P1, door_p2: servo.P2 ?? CLOSED.P2, ...(event ? { event } : {}) };
    },
    onTelemetry,
  );

  const toggle = () => {
    personRef.current = !personRef.current;
    setPerson(personRef.current);
  };

  const p1 = program.outputs.servo.P1 ?? CLOSED.P1;
  const p2 = program.outputs.servo.P2 ?? CLOSED.P2;
  const leftOpen = clamp01((p1 - CLOSED.P1) / (OPEN.P1 - CLOSED.P1));
  const rightOpen = clamp01((CLOSED.P2 - p2) / (CLOSED.P2 - OPEN.P2));
  const rgb = program.outputs.moduleRgb;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col items-center gap-4 rounded-2xl border-2 border-ink/10 bg-sky/10 p-5">
        <div className="flex items-center gap-2 text-sm font-extrabold">
          <span className="h-6 w-6 rounded-full border-2 border-ink" style={{ background: GLOW[rgb] ?? GLOW.OFF }} aria-hidden />
          Đèn cửa {rgb === "OFF" ? "đang tắt" : "đang sáng"}
        </div>
        <div className="relative flex h-44 w-64 overflow-hidden rounded-t-3xl border-8 border-ink bg-sun/30" role="img" aria-label={`Cửa ${leftOpen > 0.5 && rightOpen > 0.5 ? "đang mở" : "đang đóng"}`}>
          <motion.div className="h-full w-1/2 origin-left border-r-2 border-white bg-sky" animate={{ scaleX: 1 - leftOpen * 0.85 }} transition={{ type: "spring", stiffness: 140, damping: 20 }} />
          <motion.div className="h-full w-1/2 origin-right border-l-2 border-white bg-sky" animate={{ scaleX: 1 - rightOpen * 0.85 }} transition={{ type: "spring", stiffness: 140, damping: 20 }} />
        </div>
        <motion.div animate={{ x: person ? 0 : 150, opacity: person ? 1 : 0.35 }} className="flex flex-col items-center text-xs font-bold">
          <UserRound className="h-12 w-12" aria-hidden />
          {person ? "Khách đang ở cửa" : "Khách ở xa"}
        </motion.div>
        <p className={cn("rounded-full px-3 py-1 text-sm font-extrabold", person ? "bg-mint" : "bg-white")}>PIR: {person ? "thấy người" : "không thấy ai"}</p>
        <Button variant="cta" size="lg" onClick={toggle} aria-pressed={person}>
          {person ? "Khách rời đi" : "Khách bước tới"}
        </Button>
      </div>
      <ProgramBar program={program} />
    </div>
  );
}
