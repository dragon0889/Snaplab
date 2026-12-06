"use client";

import { useRef, useState } from "react";
import { Hand } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBlockProgram } from "@/hooks/use-block-program";
import { useSimTelemetry } from "@/hooks/use-sim-telemetry";
import { blocks as B, demoProgram, type SerializedWorkspace } from "@/lib/blockly/interpreter";
import type { SimTelemetry } from "@/lib/lesson";
import { MicrobitBoardView } from "./MicrobitBoardView";
import { ProgramBar } from "./ProgramBar";

const MAX_LEVEL = 255;
/** Hidden bounds the lesson grades with: below QUIET the room is quiet, from LOUD up it is too noisy. */
const QUIET = 60;
const LOUD = 150;
const BARS = 36;

const PRESETS = [
  { label: "Thì thầm", level: 25 },
  { label: "Nói chuyện", level: 110 },
  { label: "La hét", level: 220 },
] as const;

const DEMO = demoProgram(B.b("snaplab_show_icon", { ICON: "HAPPY" }));

/** Lesson 24: a noise meter for the library. The student picks the noise level; the micro:bit reacts through their blocks. */
export function Lesson24Sim({
  program: workspace,
  onTelemetry,
  onRunStart,
}: {
  program: SerializedWorkspace | null;
  onTelemetry?: (data: SimTelemetry) => void;
  onRunStart?: () => void;
}) {
  const [level, setLevel] = useState(20);
  const levelRef = useRef(20);
  const logoRef = useRef(false);
  const phaseRef = useRef(0);
  const lastBeepRef = useRef(0);

  const program = useBlockProgram({
    program: workspace,
    demo: DEMO,
    getInputs: () => ({ light: 0, temp: 0, distance: 0, sound: levelRef.current, logoTouched: logoRef.current }),
    onStart: () => {
      phaseRef.current = 0;
      onRunStart?.();
    },
  });
  const outRef = useRef(program.outputs);
  outRef.current = program.outputs;

  const set = (v: number) => {
    levelRef.current = v;
    setLevel(v);
  };

  const touchLogo = () => {
    logoRef.current = true;
    setTimeout(() => (logoRef.current = false), 300);
  };

  useSimTelemetry(
    program.running,
    () => {
      const out = outRef.current;
      const d = out.display;
      const now = Date.now();
      if (out.beepUntil > 0) lastBeepRef.current = Math.max(lastBeepRef.current, out.beepUntil);
      const smiling = d.kind === "icon" && d.value === "HAPPY";
      const crossed = d.kind === "icon" && d.value === "CROSS";
      const v = levelRef.current;
      // Quiet + ☺ -> loud + ✕ and a beep -> quiet + ☺ again.
      if (phaseRef.current === 0 && v < QUIET && smiling) phaseRef.current = 1;
      else if (phaseRef.current === 1 && v >= LOUD && crossed && now - lastBeepRef.current < 3000) phaseRef.current = 2;
      else if (phaseRef.current === 2 && v < QUIET && smiling) phaseRef.current = 3;
      const event = ["", "QUIET_SMILE", "LOUD_ALARM", "QUIET_AGAIN"][phaseRef.current];
      return { sound_level: v, logo: logoRef.current ? 1 : 0, ...(event ? { event } : {}) };
    },
    onTelemetry,
  );

  const buzzing = Date.now() < program.outputs.beepUntil;
  const tooLoud = level >= LOUD;

  return (
    <div className="flex flex-col gap-3">
      <div className={`flex flex-col items-center gap-4 rounded-2xl border-2 border-ink/10 p-5 transition-colors ${tooLoud ? "bg-coral/15" : "bg-sky/10"}`}>
        <div className="flex h-20 w-full max-w-md items-center gap-[3px]" role="img" aria-label={`Sóng âm, mức ồn ${level} trên ${MAX_LEVEL}`}>
          {Array.from({ length: BARS }, (_, i) => {
            const wobble = 0.55 + 0.45 * Math.abs(Math.sin(i * 1.7 + level / 9));
            return <span key={i} className="flex-1 rounded-full bg-sky" style={{ height: `${Math.max(6, (level / MAX_LEVEL) * wobble * 100)}%` }} />;
          })}
        </div>
        <MicrobitBoardView display={program.outputs.display}>
          {buzzing && <span className="absolute -right-3 -top-3 rounded-full bg-sun px-3 py-1 text-sm font-extrabold">Bíp!</span>}
        </MicrobitBoardView>
        <Button variant="soft" size="lg" onClick={touchLogo}>
          <Hand className="h-5 w-5" aria-hidden /> Chạm logo
        </Button>
      </div>

      <div className="rounded-2xl bg-sun/20 p-3">
        <label htmlFor="noise-range" className="flex items-center justify-between font-bold">
          <span>Mức ồn trong phòng</span>
          <span className="rounded-2xl bg-white px-3 py-1 tabular-nums">{level}</span>
        </label>
        <input
          id="noise-range" type="range" min={0} max={MAX_LEVEL} step={1} value={level}
          onChange={(e) => set(Number(e.target.value))}
          className="mt-2 h-3 w-full cursor-pointer accent-[#ffc83d]"
        />
        <div className="mt-2 flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <Button key={p.label} variant="soft" onClick={() => set(p.level)}>{p.label}</Button>
          ))}
        </div>
      </div>
      <ProgramBar program={program} />
    </div>
  );
}
