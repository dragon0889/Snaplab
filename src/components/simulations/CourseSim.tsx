"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useAnimationControls } from "motion/react";
import { Dices, Hand } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBlockProgram } from "@/hooks/use-block-program";
import { useSimTelemetry } from "@/hooks/use-sim-telemetry";
import type { Inputs, LedDisplay, SerializedWorkspace } from "@/lib/blockly/interpreter";
import type { SimTelemetry } from "@/lib/lesson";
import { cn } from "@/lib/utils";
import { MicrobitBoardView } from "./MicrobitBoardView";
import { ProgramBar } from "./ProgramBar";

/**
 * One configurable simulation for the lessons of the micro:bit course. A lesson describes which controls the student gets
 * (buttons, shake, sliders, "go somewhere" choices) and a `judge` that turns what happened into telemetry for the grader.
 */

export type SliderKey = "light" | "temp" | "tiltX" | "sound" | "heading";

export interface SliderSpec {
  key: SliderKey;
  label: string;
  unit?: string;
  min: number;
  max: number;
  init: number;
  presets?: { label: string; value: number }[];
}

export interface ChoiceSpec {
  label: string;
  emoji?: string;
  /** Slider values this choice sets, e.g. { temp: 36 }. */
  set: Partial<Record<SliderKey, number>>;
}

export interface JudgeState {
  display: LedDisplay;
  toneHz: number | null;
  beepCount: number;
  memory: number;
  /** Current slider values by key. */
  values: Record<string, number>;
  presses: { A: number; B: number; shake: number; logo: number };
  elapsedMs: number;
  /** Every time the program put something on the screen, oldest first (the same picture twice counts twice). */
  displayLog: { t: number; kind: LedDisplay["kind"]; value: string | number }[];
  /** Index of the chosen place in `choices`. */
  choice: number;
  /** Scratch space that survives between telemetry frames; reset when the program starts. */
  store: Record<string, number | string | boolean>;
}

export interface CourseSpec {
  demo: SerializedWorkspace;
  buttons?: ("A" | "B")[];
  shake?: boolean;
  logo?: boolean;
  sliders?: SliderSpec[];
  choices?: ChoiceSpec[];
  /** Extra sensor values (such as an AI model's answer) computed from the state. */
  inputs?: (s: JudgeState) => Partial<Inputs>;
  judge: (s: JudgeState) => SimTelemetry;
  scene?: (s: JudgeState) => ReactNode;
  /** Short note under the controls. */
  note?: string;
  /** How long the simulation keeps reporting after a press, for programs that only wait for buttons. */
  listenMs?: number;
  tint?: string;
}

export interface CourseSimProps {
  program: SerializedWorkspace | null;
  onTelemetry?: (data: SimTelemetry) => void;
  onRunStart?: () => void;
}

export function CourseSim({ spec, program: workspace, onTelemetry, onRunStart }: CourseSimProps & { spec: CourseSpec }) {
  const sliders = spec.sliders ?? [];
  const initial = Object.fromEntries(sliders.map((s) => [s.key, s.init])) as Record<string, number>;
  const [values, setValues] = useState<Record<string, number>>(initial);
  const valuesRef = useRef<Record<string, number>>(initial);
  const [choice, setChoice] = useState(-1);
  const choiceRef = useRef(-1);
  const [counts, setCounts] = useState({ A: 0, B: 0, shake: 0, logo: 0 });
  const presses = useRef({ A: 0, B: 0, shake: 0, logo: 0 });
  const shakeRef = useRef(false);
  const logoRef = useRef(false);
  const pressedAtRef = useRef(0);
  const startRef = useRef(Date.now());
  const storeRef = useRef<Record<string, number | string | boolean>>({});
  const logRef = useRef<JudgeState["displayLog"]>([]);
  const lastDisplayRef = useRef<LedDisplay | null>(null);
  const controls = useAnimationControls();

  const snapshot = (display: LedDisplay, toneHz: number | null, beepCount: number, memory: number): JudgeState => ({
    display, toneHz, beepCount, memory,
    values: valuesRef.current,
    presses: { ...presses.current },
    elapsedMs: Date.now() - startRef.current,
    displayLog: logRef.current,
    choice: choiceRef.current,
    store: storeRef.current,
  });
  const snapRef = useRef<() => JudgeState>(() => snapshot({ kind: "none", value: "" }, null, 0, 0));

  const program = useBlockProgram({
    program: workspace,
    demo: spec.demo,
    getInputs: () => {
      const shake = shakeRef.current;
      shakeRef.current = false;
      const v = valuesRef.current;
      const base: Inputs = {
        light: v.light ?? 0, temp: v.temp ?? 0, distance: 0, shake,
        tiltX: v.tiltX ?? 0, heading: v.heading ?? 0, sound: v.sound ?? 0, logoTouched: logoRef.current,
      };
      return { ...base, ...(spec.inputs ? spec.inputs(snapRef.current()) : {}) };
    },
    onStart: () => {
      presses.current = { A: 0, B: 0, shake: 0, logo: 0 };
      setCounts({ A: 0, B: 0, shake: 0, logo: 0 });
      storeRef.current = {};
      logRef.current = [];
      lastDisplayRef.current = null;
      startRef.current = Date.now();
      onRunStart?.();
    },
  });
  const out = program.outputs;
  snapRef.current = () => snapshot(out.display, out.toneHz, out.beepCount, out.memory);

  // Remember every picture the program showed.
  if (out.display !== lastDisplayRef.current) {
    lastDisplayRef.current = out.display;
    if (out.display.kind !== "none") logRef.current = [...logRef.current, { t: Date.now() - startRef.current, kind: out.display.kind, value: out.display.value }];
  }

  const bump = (key: "A" | "B" | "shake" | "logo") => {
    presses.current[key] += 1;
    pressedAtRef.current = Date.now();
    setCounts({ ...presses.current });
  };
  const press = (button: "A" | "B") => {
    bump(button);
    program.fireButton(button);
  };
  const shake = () => {
    bump("shake");
    shakeRef.current = true;
    // A program written the MakeCode way handles the shake as an event (see usesEventRuntime).
    program.fire("gesture", "SHAKE");
    void controls.start({ rotate: [0, -14, 12, -10, 8, 0], transition: { duration: 0.45 } });
  };
  const touchLogo = () => {
    bump("logo");
    logoRef.current = true;
    program.fire("logo", "");
    setTimeout(() => (logoRef.current = false), 300);
  };
  const setValue = (key: string, v: number) => {
    valuesRef.current = { ...valuesRef.current, [key]: v };
    setValues(valuesRef.current);
  };
  const choose = (i: number) => {
    choiceRef.current = i;
    setChoice(i);
    for (const [k, v] of Object.entries(spec.choices?.[i]?.set ?? {})) setValue(k, v as number);
  };

  useEffect(() => {
    if (!spec.shake) return;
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

  const listenMs = spec.listenMs ?? 8000;
  useSimTelemetry(program.running || Date.now() - pressedAtRef.current < listenMs, () => spec.judge(snapRef.current()), onTelemetry);

  const state = snapshot(out.display, out.toneHz, out.beepCount, out.memory);
  return (
    <div className="flex flex-col gap-3">
      <div className={cn("flex flex-col items-center gap-4 rounded-2xl border-2 border-ink/10 p-5", spec.tint ?? "bg-sky/10")}>
        {spec.scene?.({ ...state, presses: counts })}
        <motion.div animate={controls}>
          <MicrobitBoardView display={out.display} />
        </motion.div>
        {out.toneHz !== null && <p className="rounded-2xl bg-white px-4 py-1 text-sm font-extrabold tabular-nums">Đang phát {Math.round(out.toneHz)} Hz</p>}
        <div className="flex flex-wrap justify-center gap-2">
          {spec.shake && (
            <Button variant="cta" size="lg" onClick={shake} aria-label="Lắc micro:bit">
              <Dices className="h-5 w-5" aria-hidden /> Lắc micro:bit
            </Button>
          )}
          {spec.buttons?.map((b) => (
            <Button key={b} variant={b === "A" ? "cta" : "soft"} size="lg" onClick={() => press(b)} aria-label={`Bấm nút ${b}`}>
              Bấm nút {b}
            </Button>
          ))}
          {spec.logo && (
            <Button variant="soft" size="lg" onClick={touchLogo}>
              <Hand className="h-5 w-5" aria-hidden /> Chạm logo
            </Button>
          )}
        </div>
        {spec.note && <p className="text-center text-sm font-bold text-ink-soft">{spec.note}</p>}
      </div>

      {spec.choices && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Chọn nơi để đo">
          {spec.choices.map((c, i) => (
            <Button key={c.label} variant="soft" className={cn(choice === i && "ring-2 ring-ink")} onClick={() => choose(i)}>
              {c.emoji} {c.label}
            </Button>
          ))}
        </div>
      )}

      {sliders.map((s) => (
        <div key={s.key} className="rounded-2xl bg-sun/20 p-3">
          <label htmlFor={`slider-${s.key}`} className="flex items-center justify-between font-bold">
            <span>{s.label}</span>
            <span className="rounded-2xl bg-white px-3 py-1 tabular-nums">{values[s.key]}{s.unit ?? ""}</span>
          </label>
          <input
            id={`slider-${s.key}`} type="range" min={s.min} max={s.max} step={1} value={values[s.key]}
            onChange={(e) => setValue(s.key, Number(e.target.value))}
            className="mt-2 h-3 w-full cursor-pointer accent-[#ffc83d]"
          />
          {s.presets && (
            <div className="mt-2 flex flex-wrap gap-2">
              {s.presets.map((p) => (
                <Button key={p.label} variant="soft" onClick={() => setValue(s.key, p.value)}>{p.label}</Button>
              ))}
            </div>
          )}
        </div>
      ))}
      <ProgramBar program={program} />
    </div>
  );
}
