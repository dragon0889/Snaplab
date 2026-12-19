"use client";

import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { motion, useAnimationControls } from "motion/react";
import { Radio } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBlockProgram, type UseBlockProgram } from "@/hooks/use-block-program";
import { useSimTelemetry } from "@/hooks/use-sim-telemetry";
import type { EventKind, Inputs, LedDisplay, RadioMessage, SerializedWorkspace } from "@/lib/blockly/interpreter";
import type { SimTelemetry } from "@/lib/lesson";
import { cn } from "@/lib/utils";
import { MicrobitBoardView } from "./MicrobitBoardView";
import { ProgramBar } from "./ProgramBar";

/**
 * One configurable simulation for the MakeCode projects ("Các dự án với microbit"). A lesson lists its controls (buttons
 * that can be held, touch pins, gestures, an AI model's answers, sliders) and a `judge` that turns what the boards did into
 * telemetry. With `twoBoards`, a second micro:bit runs the same program and the two talk by radio, like the MakeCode simulator.
 */

export type Pin = "P0" | "P1" | "P2";

export type ProjectControl =
  /** `hold`: the button stays down while pressed, for "button A is pressed" loops. */
  | { kind: "button"; key: "A" | "B" | "AB"; hold?: boolean }
  | { kind: "pin"; pin: Pin; label: string; hold?: boolean }
  /** `toggle`: one click puts the finger on the logo, the next takes it off (so another control can be used meanwhile). */
  | { kind: "logo"; hold?: boolean; toggle?: boolean }
  | { kind: "gesture"; key: string; label: string; emoji: string }
  /** What the trained AI model recognises when the student makes this movement. */
  | { kind: "ml"; action: string; label: string; emoji: string }
  /** Anything else the world can do (release a car, send a train...). */
  | { kind: "action"; label: string; emoji?: string; run: (api: SimApi) => void };

export interface ProjectSlider {
  /** "light" and "sound" use the MakeCode scale 0..255; "P0".."P2" set the analog reading of that pin (0..1023). */
  key: "light" | "sound" | Pin;
  label: string;
  unit?: string;
  min: number;
  max: number;
  init: number;
  presets?: { label: string; value: number }[];
}

export interface BoardView {
  display: LedDisplay;
  servo: Record<string, number>;
  servoSpeed: Record<string, number>;
  pins: Record<string, number>;
  lastNumber: number | null;
  /** Every picture the board showed, oldest first. `t` is ms since the run started. */
  displayLog: { t: number; kind: LedDisplay["kind"]; value: string | number }[];
  /** Every servo angle the board reached (a change within one frame only keeps the last one, as a real servo would). */
  servoLog: { t: number; pin: string; angle: number }[];
  /** Radio packets this board heard. */
  heard: number;
}

export interface ProjectState {
  boards: BoardView[];
  values: Record<string, number>;
  /** Controls held down right now: "A", "B", "logo", "P0"... */
  held: Record<string, boolean>;
  /** Presses per control: "A", "B", "AB", "logo", "P0", "SHAKE", "TOSS", or an action's label. */
  presses: Record<string, number>;
  /** ms since the run started. */
  elapsedMs: number;
  /** Scratch space shared by `tick`, `judge` and `scene`; cleared when the program starts. */
  store: Record<string, number | string | boolean>;
  radioLog: { t: number; from: number; kind: RadioMessage["kind"]; value: number | string }[];
  running: boolean;
}

export interface SimApi {
  /** Fires an event on the first board. */
  fire: (kind: EventKind, key: string) => void;
  /** Touches a pin of the first board for `ms` (fires "when pin pressed" too). */
  touchPin: (pin: Pin, ms: number) => void;
  setValue: (key: string, value: number) => void;
  store: Record<string, number | string | boolean>;
  /** ms since the run started. */
  now: () => number;
  /** Runs `fn` later; pending calls are dropped when the simulation closes. */
  later: (ms: number, fn: () => void) => void;
}

export interface ProjectSpec {
  demo: SerializedWorkspace;
  twoBoards?: { labels: [string, string] };
  controls: ProjectControl[];
  sliders?: ProjectSlider[];
  /** Extra sensor values computed from the state (soil that dries, a train over the light sensor...). */
  inputs?: (s: ProjectState) => Partial<Inputs>;
  /** Moves the world forward every 100 ms. */
  tick?: (s: ProjectState, api: SimApi) => void;
  judge: (s: ProjectState) => SimTelemetry;
  scene?: (s: ProjectState) => ReactNode;
  note?: string;
  tint?: string;
  /** How long the simulation keeps reporting after a press, for programs that only wait for events. */
  listenMs?: number;
}

export interface ProjectSimProps {
  program: SerializedWorkspace | null;
  onTelemetry?: (data: SimTelemetry) => void;
  onRunStart?: () => void;
}

const LIGHT_SCALE = 1000 / 255;

interface BoardRecord {
  lastDisplay: LedDisplay | null;
  lastServo: Record<string, number>;
  displayLog: BoardView["displayLog"];
  servoLog: BoardView["servoLog"];
  heard: number;
}
const freshRecord = (): BoardRecord => ({ lastDisplay: null, lastServo: {}, displayLog: [], servoLog: [], heard: 0 });

export function ProjectSim({ spec, program: workspace, onTelemetry, onRunStart }: ProjectSimProps & { spec: ProjectSpec }) {
  const sliders = spec.sliders ?? [];
  const initial = Object.fromEntries(sliders.map((s) => [s.key, s.init])) as Record<string, number>;
  const [values, setValues] = useState<Record<string, number>>(initial);
  const valuesRef = useRef<Record<string, number>>(initial);
  const heldRef = useRef<Record<string, boolean>>({});
  const [held, setHeld] = useState<Record<string, boolean>>({});
  const pressesRef = useRef<Record<string, number>>({});
  const storeRef = useRef<Record<string, number | string | boolean>>({});
  const startRef = useRef(Date.now());
  const touchedAtRef = useRef(0);
  const shakeRef = useRef(false);
  const mlRef = useRef<string>("STILL");
  const radioLogRef = useRef<ProjectState["radioLog"]>([]);
  const recordsRef = useRef<BoardRecord[]>([freshRecord(), freshRecord()]);
  const timersRef = useRef(new Set<ReturnType<typeof setTimeout>>());
  const controls = useAnimationControls();
  const [, setFrame] = useState(0);
  const two = Boolean(spec.twoBoards);

  const later = (ms: number, fn: () => void) => {
    const t = setTimeout(() => {
      timersRef.current.delete(t);
      fn();
    }, ms);
    timersRef.current.add(t);
  };
  useEffect(() => {
    const timers = timersRef.current;
    return () => timers.forEach(clearTimeout);
  }, []);

  const environment = (): Inputs => {
    const v = valuesRef.current;
    const analog: Record<string, number> = {};
    for (const pin of ["P0", "P1", "P2"] as const) if (pin in v) analog[pin] = v[pin];
    return { light: (v.light ?? 128) * LIGHT_SCALE, temp: 22, distance: 0, sound: v.sound ?? 0, analog };
  };
  const stateRef = useRef<() => ProjectState>(() => snapshot());

  const programs = useRef<UseBlockProgram[]>([]);
  const deliver = (from: number) => (msg: RadioMessage) => {
    radioLogRef.current = [...radioLogRef.current, { t: Date.now() - startRef.current, from, kind: msg.kind, value: msg.value }];
    const to = programs.current[1 - from];
    if (!two || !to) return;
    // A real radio takes a moment; this also keeps one board's handler from starting inside the other's step.
    later(20, () => {
      if (msg.group !== to.outputs.radioGroup) return;
      recordsRef.current[1 - from].heard += 1;
      to.receiveRadio(msg);
    });
  };

  const p1 = useBlockProgram({
    program: workspace,
    demo: spec.demo,
    getInputs: () => {
      const shake = shakeRef.current;
      shakeRef.current = false;
      const h = heldRef.current;
      const base: Inputs = {
        ...environment(),
        shake,
        logoTouched: Boolean(h.logo),
        mlLabel: mlRef.current,
        pinTouched: { P0: Boolean(h.P0), P1: Boolean(h.P1), P2: Boolean(h.P2) },
        buttonsDown: { A: Boolean(h.A), B: Boolean(h.B) },
      };
      const extra = spec.inputs?.(stateRef.current()) ?? {};
      return { ...base, ...extra, analog: { ...base.analog, ...extra.analog } };
    },
    onStart: () => {
      pressesRef.current = {};
      storeRef.current = {};
      radioLogRef.current = [];
      recordsRef.current = [freshRecord(), freshRecord()];
      startRef.current = Date.now();
      onRunStart?.();
    },
    onRadioSend: deliver(0),
  });
  const p2 = useBlockProgram({
    program: workspace,
    demo: spec.demo,
    getInputs: () => {
      const extra = spec.inputs?.(stateRef.current()) ?? {};
      const base = environment();
      return { ...base, ...extra, analog: { ...base.analog, ...extra.analog } };
    },
    onRadioSend: deliver(1),
  });
  programs.current = [p1, p2];

  // Remember what each board showed and where its servos went.
  const boardsInUse = two ? [p1, p2] : [p1];
  boardsInUse.forEach((p, i) => {
    const rec = recordsRef.current[i];
    const t = Date.now() - startRef.current;
    const out = p.outputs;
    if (out.display !== rec.lastDisplay) {
      rec.lastDisplay = out.display;
      if (out.display.kind !== "none") rec.displayLog = [...rec.displayLog, { t, kind: out.display.kind, value: out.display.value }];
    }
    for (const [pin, angle] of Object.entries(out.servo)) {
      if (rec.lastServo[pin] !== angle) {
        rec.lastServo[pin] = angle;
        rec.servoLog = [...rec.servoLog, { t, pin, angle }];
      }
    }
  });

  function snapshot(): ProjectState {
    return {
      boards: (two ? [p1, p2] : [p1]).map((p, i) => ({
        display: p.outputs.display,
        servo: { ...p.outputs.servo },
        servoSpeed: { ...p.outputs.servoSpeed },
        pins: { ...p.outputs.pins },
        lastNumber: p.outputs.lastNumber,
        displayLog: recordsRef.current[i].displayLog,
        servoLog: recordsRef.current[i].servoLog,
        heard: recordsRef.current[i].heard,
      })),
      values: valuesRef.current,
      held: { ...heldRef.current },
      presses: { ...pressesRef.current },
      elapsedMs: Date.now() - startRef.current,
      store: storeRef.current,
      radioLog: radioLogRef.current,
      running: p1.running || p2.running,
    };
  }
  stateRef.current = snapshot;

  const setValue = (key: string, v: number) => {
    valuesRef.current = { ...valuesRef.current, [key]: v };
    setValues(valuesRef.current);
  };
  const count = (key: string) => {
    pressesRef.current = { ...pressesRef.current, [key]: (pressesRef.current[key] ?? 0) + 1 };
    touchedAtRef.current = Date.now();
  };
  const setHeldKey = (key: string, down: boolean) => {
    heldRef.current = { ...heldRef.current, [key]: down };
    setHeld(heldRef.current);
  };
  const touchPin = (pin: Pin, ms: number) => {
    count(pin);
    setHeldKey(pin, true);
    p1.fire("pin", pin);
    later(ms, () => setHeldKey(pin, false));
  };
  const api: Omit<SimApi, "store"> = {
    fire: (kind, key) => p1.fire(kind, key),
    touchPin,
    setValue,
    now: () => Date.now() - startRef.current,
    later,
  };
  const apiRef = useRef(api);
  apiRef.current = api;
  /** The store is replaced when the program starts, so hand out the current one each time. */
  const currentApi = (): SimApi => ({ ...apiRef.current, store: storeRef.current });

  // The world moves on its own (soil dries, the car rolls), and the scene follows it.
  const tickRef = useRef(spec.tick);
  tickRef.current = spec.tick;
  useEffect(() => {
    const id = setInterval(() => {
      tickRef.current?.(stateRef.current(), currentApi());
      setFrame((f) => f + 1);
    }, 100);
    return () => clearInterval(id);
  }, []);

  /** Starts a press: fires the event and, for held controls, keeps the key down until `release`. */
  const pressDown = (c: ProjectControl) => {
    switch (c.kind) {
      case "button":
        count(c.key);
        if (c.key === "AB") {
          setHeldKey("A", true);
          setHeldKey("B", true);
        } else setHeldKey(c.key, true);
        p1.fire("button", c.key);
        if (!c.hold) later(200, () => release(c));
        break;
      case "pin":
        count(c.pin);
        setHeldKey(c.pin, true);
        p1.fire("pin", c.pin);
        if (!c.hold) later(250, () => release(c));
        break;
      case "logo":
        count("logo");
        setHeldKey("logo", true);
        p1.fire("logo", "");
        if (!c.hold && !c.toggle) later(300, () => release(c));
        break;
      case "gesture":
        count(c.key);
        if (c.key === "SHAKE") shakeRef.current = true;
        p1.fire("gesture", c.key);
        void controls.start(
          c.key === "SHAKE"
            ? { rotate: [0, -14, 12, -10, 8, 0], transition: { duration: 0.45 } }
            : c.key === "TILT_LEFT"
              ? { rotate: [0, -25, -25, 0], transition: { duration: 0.9 } }
              : c.key === "TILT_RIGHT"
                ? { rotate: [0, 25, 25, 0], transition: { duration: 0.9 } }
                : { rotateX: [0, 40, 40, 0], y: [0, 8, 8, 0], transition: { duration: 0.9 } },
        );
        break;
      case "ml":
        count(c.action);
        storeRef.current.mlMoving = c.action;
        // The model needs the whole movement before it answers.
        later(600, () => {
          mlRef.current = c.action;
          storeRef.current.mlMoving = "";
          storeRef.current.mlLast = c.action;
          const key = `ml_${c.action}`;
          storeRef.current[key] = (Number(storeRef.current[key]) || 0) + 1;
          p1.fire("ml", c.action);
          later(1200, () => (mlRef.current = "STILL"));
        });
        break;
      case "action":
        count(c.label);
        c.run(currentApi());
        break;
    }
  };
  const release = (c: ProjectControl) => {
    if (c.kind === "button") {
      if (c.key === "AB") {
        setHeldKey("A", false);
        setHeldKey("B", false);
      } else setHeldKey(c.key, false);
    } else if (c.kind === "pin") setHeldKey(c.pin, false);
    else if (c.kind === "logo") setHeldKey("logo", false);
    touchedAtRef.current = Date.now();
  };

  const listenMs = spec.listenMs ?? 10000;
  const running = p1.running || p2.running;
  useSimTelemetry(running || Date.now() - touchedAtRef.current < listenMs, () => spec.judge(stateRef.current()), onTelemetry);

  const bar: UseBlockProgram = two
    ? {
        ...p1,
        running,
        error: p1.error ?? p2.error,
        start: () => {
          p1.start();
          p2.start();
        },
        stop: () => {
          p1.stop();
          p2.stop();
        },
      }
    : p1;

  const state = snapshot();
  const labels = spec.twoBoards?.labels ?? ["micro:bit", ""];
  return (
    <div className="flex flex-col gap-3">
      <div className={cn("flex flex-col items-center gap-4 rounded-2xl border-2 border-ink/10 p-5", spec.tint ?? "bg-sky/10")}>
        {spec.scene?.(state)}
        <div className="flex flex-wrap items-center justify-center gap-4">
          <figure className="flex flex-col items-center gap-1">
            <motion.div animate={controls}>
              <MicrobitBoardView display={p1.outputs.display} />
            </motion.div>
            {two && <figcaption className="text-sm font-extrabold text-ink-soft">{labels[0]}</figcaption>}
          </figure>
          {two && (
            <>
              <RadioWaves active={state.radioLog.length} />
              <figure className="flex flex-col items-center gap-1">
                <MicrobitBoardView display={p2.outputs.display} />
                <figcaption className="text-sm font-extrabold text-ink-soft">{labels[1]}</figcaption>
              </figure>
            </>
          )}
        </div>
        <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Điều khiển micro:bit">
          {spec.controls.map((c, i) => (
            <ControlButton key={i} control={c} held={held} onDown={() => pressDown(c)} onUp={() => release(c)} moving={storeRef.current.mlMoving} />
          ))}
        </div>
        {spec.note && <p className="text-center text-sm font-bold text-ink-soft">{spec.note}</p>}
      </div>

      {sliders.map((s) => (
        <div key={s.key} className="rounded-2xl bg-sun/20 p-3">
          <label htmlFor={`project-slider-${s.key}`} className="flex items-center justify-between font-bold">
            <span>{s.label}</span>
            <span className="rounded-2xl bg-white px-3 py-1 tabular-nums">{values[s.key]}{s.unit ?? ""}</span>
          </label>
          <input
            id={`project-slider-${s.key}`} type="range" min={s.min} max={s.max} step={1} value={values[s.key]}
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
      <ProgramBar program={bar} />
    </div>
  );
}

function controlLabel(c: ProjectControl): { text: string; aria: string } {
  switch (c.kind) {
    case "button": {
      const name = c.key === "AB" ? "A+B" : c.key;
      return { text: c.hold ? `Giữ nút ${name}` : `Bấm nút ${name}`, aria: c.hold ? `Giữ nút ${name}` : `Bấm nút ${name}` };
    }
    case "pin":
      return { text: `${c.hold ? "✋" : "👆"} ${c.label}`, aria: `${c.label} (chân ${c.pin})` };
    case "logo":
      return c.toggle
        ? { text: "✋ Đặt tay lên logo", aria: "Đặt hoặc nhấc tay khỏi logo" }
        : { text: c.hold ? "✋ Giữ logo" : "✋ Chạm logo", aria: c.hold ? "Giữ tay trên logo" : "Chạm logo" };
    case "gesture":
      return { text: `${c.emoji} ${c.label}`, aria: c.label };
    case "ml":
      return { text: `${c.emoji} ${c.label}`, aria: c.label };
    case "action":
      return { text: `${c.emoji ?? ""} ${c.label}`.trim(), aria: c.label };
  }
}

const holds = (c: ProjectControl) => (c.kind === "button" || c.kind === "pin" || c.kind === "logo") && Boolean(c.hold);
const heldKeys = (c: ProjectControl): string[] =>
  c.kind === "button" ? (c.key === "AB" ? ["A", "B"] : [c.key]) : c.kind === "pin" ? [c.pin] : c.kind === "logo" ? ["logo"] : [];

/** A control button. Held controls stay down while the pointer (or Space/Enter) is down, like a real button or a finger on foil. */
function ControlButton({
  control, held, onDown, onUp, moving,
}: { control: ProjectControl; held: Record<string, boolean>; onDown: () => void; onUp: () => void; moving: unknown }) {
  const { text, aria } = controlLabel(control);
  const isDown = heldKeys(control).length > 0 && heldKeys(control).every((k) => held[k]);
  const busy = control.kind === "ml" && moving === control.action;
  const variant = control.kind === "button" && control.key === "A" ? "cta" : "soft";
  if (control.kind === "logo" && control.toggle) {
    return (
      <Button variant={variant} size="lg" aria-label={aria} aria-pressed={isDown} className={cn(isDown && "ring-4 ring-ink")} onClick={isDown ? onUp : onDown}>
        {isDown ? "✋ Nhấc tay khỏi logo" : text}
      </Button>
    );
  }
  if (!holds(control)) {
    return (
      <Button variant={variant} size="lg" onClick={onDown} aria-label={aria} className={cn(busy && "animate-pulse")}>
        {text}
      </Button>
    );
  }
  const keyDown = (e: ReactKeyboardEvent) => {
    if ((e.key === " " || e.key === "Enter") && !e.repeat) {
      e.preventDefault();
      onDown();
    }
  };
  const keyUp = (e: ReactKeyboardEvent) => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      onUp();
    }
  };
  return (
    <Button
      variant={variant}
      size="lg"
      aria-label={aria}
      aria-pressed={isDown}
      className={cn("touch-none select-none", isDown && "ring-4 ring-ink")}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        onDown();
      }}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onKeyDown={keyDown}
      onKeyUp={keyUp}
    >
      {text}
    </Button>
  );
}

/** Little waves between the two boards; they pulse once per radio packet. */
function RadioWaves({ active }: { active: number }) {
  return (
    <div className="flex flex-col items-center gap-1 text-grape" aria-label={`Đã gửi ${active} tin radio`}>
      <motion.div key={active} initial={{ scale: 0.6, opacity: 0.4 }} animate={{ scale: [0.6, 1.3, 1], opacity: [0.4, 1, 0.7] }} transition={{ duration: 0.6 }}>
        <Radio className="h-10 w-10" aria-hidden />
      </motion.div>
      <span className="text-xs font-extrabold tabular-nums">{active} tin</span>
    </div>
  );
}
