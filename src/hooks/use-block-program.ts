"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  countBlocks, createOutputs, execute, executeEvent, extractStacks, hasEventHandler, usesEventRuntime, type EventKind,
  type ExecContext, type Inputs, type Outputs, type RadioMessage, type SerializedWorkspace,
} from "@/lib/blockly/interpreter";
import { useSimRunChannel } from "./use-sim-run";

export interface UseBlockProgram {
  running: boolean;
  /** True when the student has no blocks yet and the sample program is used. */
  usingDemo: boolean;
  error: string | null;
  /** Mutated in place while the program runs; read it from a render loop or after `version` changes. */
  outputs: Outputs;
  /** Changes whenever an output changes, so React components re-render. */
  version: number;
  start: () => void;
  stop: () => void;
  /** True when the student's blocks react to this gamepad key ("UP", "LEFT", ...). */
  hasGamepadHandler: (key: string) => boolean;
  /** Runs the student's handlers for one gamepad key press, even when the main program is not running. */
  fireGamepad: (key: string) => void;
  /** Same for the onboard buttons ("A" / "B"). */
  hasButtonHandler: (button: string) => boolean;
  fireButton: (button: string) => void;
  /** Any event: a touched pin ("pin", "P0"), a gesture ("gesture", "TILT_LEFT"), an AI action ("ml", "TOSS")... */
  hasHandler: (kind: EventKind, key: string) => boolean;
  fire: (kind: EventKind, key: string) => void;
  /** A radio packet from another simulated board; ignored unless it is on this board's group. */
  receiveRadio: (msg: RadioMessage) => void;
  /** True when the program runs the MakeCode way (on start, several forever loops, event handlers). */
  eventRuntime: boolean;
}

/**
 * Runs the student's Blockly program (or `demo` when empty) against simulated sensor inputs.
 * Sensor values are read through `getInputs` at the moment a block asks for them.
 */
export function useBlockProgram(options: {
  program: SerializedWorkspace | null;
  demo: SerializedWorkspace;
  getInputs: () => Inputs;
  onStart?: () => void;
  /** Called when the program sends a radio packet (a two-board simulation passes it to the other board). */
  onRadioSend?: (msg: RadioMessage) => void;
}): UseBlockProgram {
  const { program, demo } = options;
  const onRadioRef = useRef(options.onRadioSend);
  onRadioRef.current = options.onRadioSend;
  // Variables, the last radio message and the start time are shared by the main program and every handler.
  const sharedRef = useRef<{ vars: Map<string, number>; radio: { number: number; text: string }; startedAt: number }>({
    vars: new Map(), radio: { number: 0, text: "" }, startedAt: Date.now(),
  });
  const getInputsRef = useRef(options.getInputs);
  getInputsRef.current = options.getInputs;
  const onStartRef = useRef(options.onStart);
  onStartRef.current = options.onStart;

  const channel = useSimRunChannel();
  const channelRef = useRef(channel);
  channelRef.current = channel;

  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const outputsRef = useRef<Outputs>(createOutputs());
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const genRef = useRef<Generator<number, void> | null>(null);
  const rafRef = useRef<number | null>(null);

  const studentStacks = extractStacks(program);
  const usingDemo = countBlocks(studentStacks) === 0;
  /** Events go to the student's blocks, or to the sample program while there are none (its frames are not graded). */
  const eventStacks = () => (usingDemo ? extractStacks(demo) : studentStacks);

  const bump = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      setVersion((v) => v + 1);
    });
  }, []);

  const stop = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    genRef.current?.return();
    genRef.current = null;
    setRunning(false);
  }, []);

  const start = useCallback(() => {
    stop();
    setError(null);
    onStartRef.current?.();
    const demoRun = countBlocks(studentStacks) === 0;
    // Frames from the sample program are shown but never graded (see `isGradedFrame`).
    channelRef.current?.reportRun(demoRun ? "demo" : "student");
    const stacks = demoRun ? extractStacks(demo) : studentStacks;
    const out = createOutputs();
    outputsRef.current = out;
    sharedRef.current = { vars: new Map(), radio: { number: 0, text: "" }, startedAt: Date.now() };
    const gen = execute(stacks, contextFor(out));
    genRef.current = gen;
    setRunning(true);
    bump();

    const step = () => {
      try {
        const r = gen.next();
        if (r.done) {
          genRef.current = null;
          setRunning(false);
          bump();
          return;
        }
        timerRef.current = setTimeout(step, Math.max(r.value, 0));
      } catch (e) {
        genRef.current = null;
        setRunning(false);
        setError(e instanceof Error ? e.message : "Chương trình gặp lỗi");
      }
    };
    step();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [program, demo, stop, bump]);

  // The lesson page may stop this program (e.g. once the lesson is passed).
  useEffect(() => channelRef.current?.registerStopper(stop), [stop]);

  const contextFor = (out: Outputs): ExecContext => ({
    inputs: () => getInputsRef.current(),
    out,
    now: () => Date.now(),
    changed: bump,
    vars: sharedRef.current.vars,
    radio: sharedRef.current.radio,
    startedAt: sharedRef.current.startedAt,
    send: (msg) => onRadioRef.current?.(msg),
  });

  const handlerGens = useRef(new Set<Generator<number, void>>());
  const handlerTimers = useRef(new Set<ReturnType<typeof setTimeout>>());

  const hasHandler = useCallback((kind: EventKind, key: string) => hasEventHandler(eventStacks(), kind, key),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [program, demo]);

  const fireEvent = useCallback((kind: EventKind, key: string) => {
    const stacks = eventStacks();
    if (!hasEventHandler(stacks, kind, key)) return;
    // A handler can run before "Chạy" was pressed: say whose program it is, so the sample's frames stay ungraded.
    if (!genRef.current) channelRef.current?.reportRun(usingDemo ? "demo" : "student");
    const gen = executeEvent(stacks, kind, key, contextFor(outputsRef.current));
    handlerGens.current.add(gen);
    const step = () => {
      try {
        const r = gen.next();
        if (r.done) {
          handlerGens.current.delete(gen);
          return;
        }
        const t = setTimeout(() => {
          handlerTimers.current.delete(t);
          step();
        }, Math.max(r.value, 0));
        handlerTimers.current.add(t);
      } catch (e) {
        handlerGens.current.delete(gen);
        setError(e instanceof Error ? e.message : "Chương trình gặp lỗi");
      }
    };
    step();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [program, demo, bump]);

  useEffect(() => {
    const gens = handlerGens.current;
    const timers = handlerTimers.current;
    return () => {
      timers.forEach(clearTimeout);
      gens.forEach((g) => g.return());
      if (timerRef.current) clearTimeout(timerRef.current);
      genRef.current?.return();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const receiveRadio = (msg: RadioMessage) => {
    if (msg.group !== outputsRef.current.radioGroup) return;
    const radio = sharedRef.current.radio;
    if (msg.kind === "number") radio.number = Number(msg.value) || 0;
    else radio.text = String(msg.value);
    fireEvent(msg.kind === "number" ? "radio-number" : "radio-string", "");
  };

  return {
    running, usingDemo, error, outputs: outputsRef.current, version, start, stop,
    hasGamepadHandler: (key) => hasHandler("gamepad", key),
    fireGamepad: (key) => fireEvent("gamepad", key),
    hasButtonHandler: (button) => hasHandler("button", button),
    fireButton: (button) => fireEvent("button", button),
    hasHandler,
    fire: fireEvent,
    receiveRadio,
    eventRuntime: usesEventRuntime(eventStacks()),
  };
}
