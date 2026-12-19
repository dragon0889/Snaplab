"use client";

import { useRef, useState } from "react";
import { useBlockProgram } from "@/hooks/use-block-program";
import { useSimTelemetry } from "@/hooks/use-sim-telemetry";
import { blocks as B, demoProgram, type SerializedWorkspace } from "@/lib/blockly/interpreter";
import type { SimTelemetry } from "@/lib/lesson";
import { MicrobitBoardView } from "./MicrobitBoardView";
import { ProgramBar } from "./ProgramBar";

const PLAIN = "HELLO";
const KEY = 3;
/** The coded message the lesson expects: each letter of HELLO moved 3 places. */
const CODED = "KHOOR";
const TOKENS = ["CAESAR_K", "CAESAR_KH", "CAESAR_KHO", "CAESAR_KHOO", "CAESAR_KHOOR"] as const;

const DEMO = demoProgram(B.b("snaplab_show_shifted_letter", { LETTER: "H" }, { SHIFT: { shadow: B.b("math_number", { NUM: KEY }) } }));

/** Course lesson 29: a Caesar cipher. The student encodes HELLO with key 3; each letter the micro:bit shows is collected. */
export function Course29Sim({
  program: workspace,
  onTelemetry,
  onRunStart,
}: {
  program: SerializedWorkspace | null;
  onTelemetry?: (data: SimTelemetry) => void;
  onRunStart?: () => void;
}) {
  const [letters, setLetters] = useState<string[]>([]);
  const lettersRef = useRef<string[]>([]);
  const matchedRef = useRef(0);
  const program = useBlockProgram({
    program: workspace,
    demo: DEMO,
    getInputs: () => ({ light: 0, temp: 0, distance: 0 }),
    onStart: () => {
      lettersRef.current = [];
      matchedRef.current = 0;
      setLetters([]);
      onRunStart?.();
    },
  });
  const outRef = useRef(program.outputs);
  outRef.current = program.outputs;

  // Every letter the program puts on the screen is one more letter of the message.
  const lastVersion = useRef(-1);
  const display = program.outputs.display;
  if (lastVersion.current !== program.version) {
    lastVersion.current = program.version;
    if (display.kind === "text" && /^[A-Z]$/.test(String(display.value))) {
      const letter = String(display.value);
      lettersRef.current = [...lettersRef.current, letter];
      matchedRef.current = letter === CODED[matchedRef.current] ? matchedRef.current + 1 : letter === CODED[0] ? 1 : 0;
      queueMicrotask(() => setLetters(lettersRef.current));
    }
  }

  const best = useRef(0);
  best.current = Math.max(best.current, matchedRef.current);
  useSimTelemetry(program.running, () => ({ letters: lettersRef.current.length, ...(best.current > 0 ? { event: TOKENS[best.current - 1] } : {}) }), onTelemetry);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col items-center gap-4 rounded-2xl border-2 border-ink/10 bg-sky/10 p-5">
        <p className="rounded-2xl bg-white px-4 py-2 text-center font-extrabold">
          Tin nhắn gốc: <span className="font-mono text-xl tracking-widest">{PLAIN}</span> · Khóa: {KEY}
        </p>
        <MicrobitBoardView display={display} />
        <p className="flex min-h-10 gap-2" aria-label="Mật thư đã hiện">
          {letters.length === 0 ? <span className="font-bold text-ink-soft">Mật thư sẽ hiện ở đây</span> : letters.map((l, i) => (
            <span key={i} className="grid h-10 w-10 place-items-center rounded-xl bg-ink text-xl font-extrabold text-white">{l}</span>
          ))}
        </p>
      </div>
      <ProgramBar program={program} />
    </div>
  );
}
