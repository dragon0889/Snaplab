"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { useBlockProgram } from "@/hooks/use-block-program";
import { useSimTelemetry } from "@/hooks/use-sim-telemetry";
import { blocks as B, demoProgram, type SerializedWorkspace } from "@/lib/blockly/interpreter";
import type { SimTelemetry } from "@/lib/lesson";
import { MicrobitBoardView } from "./MicrobitBoardView";
import { ProgramBar } from "./ProgramBar";

const DECK = [
  { button: "A", emoji: "☀️", word: "Sun", meaning: "mặt trời", letter: "S" },
  { button: "B", emoji: "🌙", word: "Moon", meaning: "mặt trăng", letter: "M" },
] as const;

/** How long after a button press the simulation keeps sending telemetry (a card takes a few seconds to play). */
const LISTEN_MS = 8000;

const DEMO = demoProgram(B.b("snaplab_on_button_pressed", { BTN: "A" }, { DO: { block: B.b("snaplab_show_icon", { ICON: "SUN" }) } }));

/** Course lesson 10: digital flashcards. A button shows a picture, then after a pause the first letter of the word. */
export function Course10Sim({
  program: workspace,
  onTelemetry,
  onRunStart,
}: {
  program: SerializedWorkspace | null;
  onTelemetry?: (data: SimTelemetry) => void;
  onRunStart?: () => void;
}) {
  const program = useBlockProgram({
    program: workspace,
    demo: DEMO,
    getInputs: () => ({ light: 0, temp: 0, distance: 0 }),
    onStart: () => onRunStart?.(),
  });
  const outRef = useRef(program.outputs);
  outRef.current = program.outputs;
  // A program that only has "when button pressed" ends at once, so keep reporting for a while after each press.
  const pressedAtRef = useRef(0);

  useSimTelemetry(
    program.running || Date.now() - pressedAtRef.current < LISTEN_MS,
    () => {
      const d = outRef.current.display;
      return { card_kind: d.kind, card_value: String(d.value) };
    },
    onTelemetry,
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col items-center gap-4 rounded-2xl border-2 border-ink/10 bg-sky/10 p-5">
        <MicrobitBoardView display={program.outputs.display} />
        <div className="flex gap-2">
          {DECK.map((c) => (
            <Button key={c.button} variant={c.button === "A" ? "cta" : "soft"} size="lg" onClick={() => { pressedAtRef.current = Date.now(); program.fireButton(c.button); }} aria-label={`Bấm nút ${c.button}`}>
              Bấm nút {c.button}
            </Button>
          ))}
        </div>
      </div>
      <ul className="grid grid-cols-2 gap-2" aria-label="Bộ thẻ từ vựng">
        {DECK.map((c) => (
          <li key={c.button} className="rounded-2xl bg-white p-3 text-center">
            <p className="text-4xl" aria-hidden>{c.emoji}</p>
            <p className="font-extrabold">Thẻ nút {c.button}: {c.word}</p>
            <p className="text-sm text-ink-soft">{c.meaning} · chữ cái đầu: {c.letter}</p>
          </li>
        ))}
      </ul>
      <ProgramBar program={program} />
    </div>
  );
}
