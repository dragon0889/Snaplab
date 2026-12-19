"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useBlockProgram } from "@/hooks/use-block-program";
import { useSimTelemetry } from "@/hooks/use-sim-telemetry";
import { blocks as B, demoProgram, type SerializedWorkspace } from "@/lib/blockly/interpreter";
import type { SimTelemetry } from "@/lib/lesson";
import { MicrobitBoardView } from "./MicrobitBoardView";
import { ProgramBar } from "./ProgramBar";

/** How long after a button press the simulation keeps sending telemetry (reading out a PIN takes a few seconds). */
const LISTEN_MS = 8000;

const DEMO = demoProgram(B.b("snaplab_on_button_pressed", { BTN: "A" }, { DO: { block: B.b("snaplab_show_number", {}, { VALUE: { shadow: B.b("math_number", { NUM: 1 }) } }) } }));

/** Course lesson 28: a PIN generator. Every press of A starts a new code; the digits the micro:bit reads out are collected here. */
export function Course28Sim({
  program: workspace,
  onTelemetry,
  onRunStart,
}: {
  program: SerializedWorkspace | null;
  onTelemetry?: (data: SimTelemetry) => void;
  onRunStart?: () => void;
}) {
  // Every code made so far; the last one is still being read out.
  const [pins, setPins] = useState<number[][]>([]);
  const pinsRef = useRef<number[][]>([]);
  // A program that only has "when button pressed" ends at once, so keep reporting for a while after each press.
  const pressedAtRef = useRef(0);
  const program = useBlockProgram({
    program: workspace,
    demo: DEMO,
    getInputs: () => ({ light: 0, temp: 0, distance: 0 }),
    onStart: () => {
      pinsRef.current = [];
      setPins([]);
      onRunStart?.();
    },
  });
  const outRef = useRef(program.outputs);
  outRef.current = program.outputs;

  const press = () => {
    if (!program.hasButtonHandler("A")) return;
    pressedAtRef.current = Date.now();
    pinsRef.current = [...pinsRef.current, []];
    setPins(pinsRef.current);
    program.fireButton("A");
  };

  // Each time the program shows a number while a code is open, that is one more digit.
  const lastVersion = useRef(-1);
  const display = program.outputs.display;
  if (lastVersion.current !== program.version) {
    lastVersion.current = program.version;
    if (display.kind === "number" && pinsRef.current.length > 0) {
      const all = pinsRef.current;
      all[all.length - 1] = [...all[all.length - 1], Number(display.value)];
      pinsRef.current = [...all];
      queueMicrotask(() => setPins(pinsRef.current));
    }
  }

  useSimTelemetry(
    program.running || Date.now() - pressedAtRef.current < LISTEN_MS,
    () => {
      const all = pinsRef.current;
      const last = all[all.length - 1] ?? [];
      const bad = last.some((d) => !Number.isInteger(d) || d < 0 || d > 9);
      return { pin_len: last.length, pin_bad: bad ? 1 : 0, pins_distinct: new Set(all.map((p) => p.join(","))).size };
    },
    onTelemetry,
  );

  const lastPin = pins[pins.length - 1] ?? [];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col items-center gap-4 rounded-2xl border-2 border-ink/10 bg-grape/10 p-5">
        <MicrobitBoardView display={display} />
        <Button variant="cta" size="lg" onClick={press} aria-label="Bấm nút A để tạo mật khẩu">Bấm nút A: tạo mật khẩu</Button>
        <p className="flex min-h-10 gap-2" aria-label="Mã PIN đang đọc">
          {lastPin.length === 0 ? <span className="font-bold text-ink-soft">Chưa có mã nào</span> : lastPin.map((d, i) => (
            <span key={i} className="grid h-10 w-10 place-items-center rounded-xl bg-ink text-xl font-extrabold text-white">{d}</span>
          ))}
        </p>
      </div>
      <div className="rounded-2xl bg-white p-3">
        <p className="mb-2 font-bold">Các mã đã tạo ({pins.length})</p>
        <ul className="flex flex-wrap gap-2 font-mono text-lg font-extrabold">
          {pins.map((p, i) => (
            <li key={i} className="rounded-xl bg-sun/30 px-3 py-1">{p.join(" ")}</li>
          ))}
        </ul>
      </div>
      <ProgramBar program={program} />
    </div>
  );
}
