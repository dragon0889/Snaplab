"use client";

import type { MicrobitBoard } from "@/lib/hardware/boards";
import { useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatTile } from "@/components/ui/stat-tile";
import { ViewportChrome } from "@/components/ui/viewport-chrome";
import { useBlockProgram } from "@/hooks/use-block-program";
import { useSimLoop } from "@/hooks/use-sim-loop";
import { useSimTelemetry } from "@/hooks/use-sim-telemetry";
import type { SerializedWorkspace } from "@/lib/blockly/interpreter";
import type { SimTelemetry } from "@/lib/lesson";
import type { RoverLessonConfig } from "@/lib/lessons-data/curriculum";
import { ROVER_DEMOS } from "@/lib/lessons-data/rover-demos";
import {
  carCorners, castRay, createWorld, forwardVector, getArena, resetWorld, roverFrame, sensorOrigin, sonarCm, stepWorld,
  type RoverOutputs, type RoverWorld,
} from "@/lib/rover";
import { readThemeColors, type ThemeColors } from "@/lib/theme-colors";
import { ProgramBar } from "./ProgramBar";

/** Frames keep flowing this long after the program ends, so the evaluator can see the car standing still. */
const END_TAIL_MS = 4000;
const EMPTY_PROGRAM: SerializedWorkspace = { blocks: { blocks: [] } };
/** Half-width (cm) of the painted parking lane. */
const LANE_HALF_WIDTH_CM = 28;
/** Room kept free for the floating HUD (top) and controls (bottom). */
const TOP_INSET = 136;
const bottomInset = (width: number) => (width < 900 ? 212 : 140);
const SIDE_INSET = 16;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

interface View {
  w: number;
  h: number;
  dpr: number;
}

/** Everything the renderer and the telemetry read; it lives in a ref and never goes through React state. */
interface Sim {
  world: RoverWorld;
  outputs: RoverOutputs;
  /** Latest sonar reading in cm (what `read ultrasonic` returns to the program). */
  sonarCm: number;
  /** A run has started since the last reset, so a stopped program means "finished". */
  started: boolean;
  beepUntil: number;
  beepCount: number;
  rgb: string;
}

// A fixed seed: the first HUD reading is rendered on the server and again on the client, so it must not depend on the clock
// (a Date.now() seed caused a hydration mismatch). The noise still changes from reading to reading as the generator advances.
function createSim(rover: RoverLessonConfig, board: MicrobitBoard): Sim {
  const world = createWorld({ arena: getArena(rover.arena), start: rover.start, board, sonarNoise: true, seed: 1 });
  return {
    world,
    outputs: { motorA: 0, motorB: 0, servoDeg: 90 },
    sonarCm: sonarCm(world, world.servoDeg),
    started: false,
    beepUntil: 0,
    beepCount: 0,
    rgb: "OFF",
  };
}

function resetSim(s: Sim, rover: RoverLessonConfig) {
  resetWorld(s.world, rover.start);
  s.outputs = { motorA: 0, motorB: 0, servoDeg: 90 };
  s.sonarCm = sonarCm(s.world, s.world.servoDeg);
  s.beepUntil = 0;
  s.beepCount = 0;
  s.rgb = "OFF";
}

/** A short 1 kHz beep, like the buzzer on the car. Audio is optional: any failure is ignored. */
function playBeep(ctx: AudioContext) {
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 1000;
    gain.gain.value = 0.06;
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.12);
  } catch {
    /* no audio available */
  }
}

/** The painted parking band: points at `fromCm`..`toCm` from the wall along the start heading. */
function parkingBand(s: Sim, rover: RoverLessonConfig) {
  if (!rover.parkWindowCm) return null;
  const { world } = s;
  const start = rover.start ?? world.arena.start;
  const origin = sensorOrigin(start, world.tuning);
  const wallDist = castRay(world.arena, origin, start.headingDeg);
  if (!Number.isFinite(wallDist)) return null;
  const f = forwardVector(start.headingDeg);
  const wall = { x: origin.x + f.x * wallDist, y: origin.y + f.y * wallDist };
  const side = { x: f.y, y: -f.x };
  const [lo, hi] = rover.parkWindowCm;
  const at = (distance: number, lane: number) => ({
    x: wall.x - f.x * distance + side.x * lane,
    y: wall.y - f.y * distance + side.y * lane,
  });
  return { near: [at(lo, -LANE_HALF_WIDTH_CM), at(lo, LANE_HALF_WIDTH_CM)], far: [at(hi, -LANE_HALF_WIDTH_CM), at(hi, LANE_HALF_WIDTH_CM)] };
}

function draw(ctx: CanvasRenderingContext2D, s: Sim, rover: RoverLessonConfig, view: View, c: ThemeColors) {
  const { w, h, dpr } = view;
  const { world } = s;
  const { arena, car, tuning } = world;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = c.sunken;
  ctx.fillRect(0, 0, w, h);

  const availW = w - 2 * SIDE_INSET;
  const availH = h - TOP_INSET - bottomInset(w);
  const scale = Math.max(0.5, Math.min(availW / arena.width, availH / arena.height));
  const ox = (w - arena.width * scale) / 2;
  const oy = TOP_INSET + (availH - arena.height * scale) / 2;
  // Arena cm (y up) -> canvas px (y down).
  const X = (x: number) => ox + x * scale;
  const Y = (y: number) => oy + (arena.height - y) * scale;

  // Floor and a 10 cm grid
  ctx.fillStyle = c.canvas;
  ctx.fillRect(X(0), Y(arena.height), arena.width * scale, arena.height * scale);
  ctx.strokeStyle = c.line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 10; x < arena.width; x += 10) {
    ctx.moveTo(X(x), Y(0));
    ctx.lineTo(X(x), Y(arena.height));
  }
  for (let y = 10; y < arena.height; y += 10) {
    ctx.moveTo(X(0), Y(y));
    ctx.lineTo(X(arena.width), Y(y));
  }
  ctx.stroke();

  if (rover.showGoals !== false) {
    ctx.fillStyle = c.go;
    ctx.globalAlpha = 0.25;
    for (const g of arena.goals) ctx.fillRect(X(g.x - g.w / 2), Y(g.y + g.h / 2), g.w * scale, g.h * scale);
    ctx.globalAlpha = 1;
  }

  // Parking band between the two distances: the target zone for the nose of the car.
  const band = parkingBand(s, rover);
  if (band) {
    const pts = [band.near[0], band.near[1], band.far[1], band.far[0]];
    ctx.fillStyle = c.sun;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(X(p.x), Y(p.y)) : ctx.lineTo(X(p.x), Y(p.y))));
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = c.ink;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    for (const edge of [band.near, band.far]) {
      ctx.beginPath();
      ctx.moveTo(X(edge[0].x), Y(edge[0].y));
      ctx.lineTo(X(edge[1].x), Y(edge[1].y));
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.fillStyle = c.ink;
    ctx.font = `800 ${Math.max(11, Math.round(scale * 5))}px system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("Vạch đỗ", X(band.far[1].x) + 6, (Y(band.far[1].y) + Y(band.near[1].y)) / 2);
  }

  // Obstacles and walls
  ctx.fillStyle = c["ink-soft"];
  ctx.strokeStyle = c.ink;
  ctx.lineWidth = 3;
  for (const o of arena.obstacles) {
    if (o.kind === "box") {
      ctx.fillRect(X(o.x - o.w / 2), Y(o.y + o.h / 2), o.w * scale, o.h * scale);
      ctx.strokeRect(X(o.x - o.w / 2), Y(o.y + o.h / 2), o.w * scale, o.h * scale);
    } else {
      ctx.beginPath();
      ctx.arc(X(o.x), Y(o.y), o.r * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.strokeRect(X(0), Y(arena.height), arena.width * scale, arena.height * scale);

  // Ultrasonic beam: from the sensor along its aim, as long as the reading.
  if (rover.showSonarBeam) {
    const o = sensorOrigin(car, tuning);
    const aim = forwardVector(car.headingDeg + 90 - world.servoDeg);
    const len = clamp(s.sonarCm, 0, 400);
    const hit = { x: o.x + aim.x * len, y: o.y + aim.y * len };
    const win = rover.parkWindowCm;
    const tone = win ? (s.sonarCm < win[0] ? c.stop : s.sonarCm <= win[1] ? c.go : c.info) : c.info;
    ctx.strokeStyle = tone;
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(X(o.x), Y(o.y));
    ctx.lineTo(X(hit.x), Y(hit.y));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    // Readable distance label next to the middle of the beam.
    const label = `${s.sonarCm.toFixed(1)} cm`;
    ctx.font = `800 ${Math.max(13, Math.round(scale * 6))}px system-ui, sans-serif`;
    const tw = ctx.measureText(label).width;
    const lx = X((o.x + hit.x) / 2) + 14;
    const ly = Y((o.y + hit.y) / 2);
    ctx.fillStyle = c.surface;
    ctx.strokeStyle = tone;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(lx - 6, ly - 13, tw + 12, 26, 13);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c.ink;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(label, lx, ly);
  }

  // Car body from its oriented corners, then wheels, eyes, and the beeping / RGB lights.
  const body = carCorners(car, tuning);
  ctx.fillStyle = c.sun;
  ctx.strokeStyle = c.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  body.forEach((p, i) => (i === 0 ? ctx.moveTo(X(p.x), Y(p.y)) : ctx.lineTo(X(p.x), Y(p.y))));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.save();
  ctx.translate(X(car.x), Y(car.y));
  ctx.rotate((car.headingDeg * Math.PI) / 180);
  const L = tuning.carLengthCm * scale;
  const Wd = tuning.carWidthCm * scale;
  ctx.fillStyle = c.ink;
  ctx.fillRect(-Wd / 2 - 3, -L / 2 + L * 0.15, 5, L * 0.35);
  ctx.fillRect(Wd / 2 - 2, -L / 2 + L * 0.15, 5, L * 0.35);
  ctx.fillRect(-Wd / 2 - 3, L / 2 - L * 0.5, 5, L * 0.35);
  ctx.fillRect(Wd / 2 - 2, L / 2 - L * 0.5, 5, L * 0.35);
  ctx.fillStyle = c.canvas;
  ctx.beginPath();
  ctx.arc(-Wd * 0.22, -L / 2 + L * 0.1, Math.max(2.5, scale * 1.6), 0, Math.PI * 2);
  ctx.arc(Wd * 0.22, -L / 2 + L * 0.1, Math.max(2.5, scale * 1.6), 0, Math.PI * 2);
  ctx.fill();
  const led = s.rgb === "GREEN" ? c.go : s.rgb === "RED" ? c.stop : s.rgb === "YELLOW" ? c.sun : c.line;
  ctx.fillStyle = led;
  ctx.strokeStyle = c.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, L * 0.12, Math.max(3, scale * 2), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  const beeping = Date.now() < s.beepUntil;
  if (beeping) {
    ctx.strokeStyle = c.stop;
    ctx.lineWidth = 3;
    for (const r of [1.1, 1.6]) {
      ctx.globalAlpha = r < 1.5 ? 0.9 : 0.5;
      ctx.beginPath();
      ctx.arc(0, -L / 2, Math.max(8, scale * 7) * r, (-Math.PI * 3) / 4, -Math.PI / 4);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

export function RoverArenaSim({
  lessonId,
  rover,
  board,
  program: workspace,
  onTelemetry,
  onRunStart,
}: {
  lessonId: string;
  rover: RoverLessonConfig;
  /** The micro:bit of the lesson: sets the car's speed constants. */
  board: MicrobitBoard;
  program: SerializedWorkspace | null;
  onTelemetry?: (data: SimTelemetry) => void;
  onRunStart?: () => void;
}) {
  const simRef = useRef<Sim | null>(null);
  if (!simRef.current) simRef.current = createSim(rover, board);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef<View>({ w: 0, h: 0, dpr: 1 });
  const colorsRef = useRef<ThemeColors | null>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const endedAtRef = useRef(0);
  const roverRef = useRef(rover);
  roverRef.current = rover;
  // The HUD re-renders at the telemetry rate (10 Hz) or when the car is reset; the physics never touches React state.
  const [, setResetCount] = useState(0);

  const program = useBlockProgram({
    program: workspace,
    demo: ROVER_DEMOS[lessonId] ?? EMPTY_PROGRAM,
    getInputs: () => ({ light: 0, temp: 0, distance: simRef.current!.sonarCm }),
    onStart: () => {
      const s = simRef.current!;
      resetSim(s, roverRef.current);
      s.started = true;
      endedAtRef.current = 0;
      // Browsers only allow sound after a click: the run button is that click.
      audioRef.current ??= typeof window !== "undefined" && window.AudioContext ? new window.AudioContext() : null;
      void audioRef.current?.resume();
      onRunStart?.();
    },
  });

  // Canvas size follows its on-screen size; design tokens are read once.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    colorsRef.current = readThemeColors();
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      viewRef.current = { w, h, dpr };
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  // Release the audio device when the stage goes away.
  useEffect(
    () => () => {
      void audioRef.current?.close();
      audioRef.current = null;
    },
    [],
  );

  const outRef = useRef(program.outputs);
  outRef.current = program.outputs;
  const runningRef = useRef(program.running);
  if (runningRef.current && !program.running) endedAtRef.current = Date.now();
  runningRef.current = program.running;

  useSimLoop(
    (dt) => {
      const s = simRef.current!;
      const out = outRef.current;
      const r = roverRef.current;
      // A finished or stopped program leaves the wheels off.
      const running = runningRef.current;
      s.outputs.motorA = running ? clamp(out.motor["MOTOR-A"] ?? 0, -100, 100) : 0;
      s.outputs.motorB = running ? clamp(out.motor["MOTOR-B"] ?? 0, -100, 100) : 0;
      s.outputs.servoDeg = r.sensorOnServo && running ? clamp(out.servo["SERVO-1"] ?? 90, 0, 180) : 90;
      s.rgb = running ? out.rgb : s.rgb;
      s.beepUntil = out.beepUntil;
      if (running && out.beepCount !== s.beepCount) {
        s.beepCount = out.beepCount;
        if (audioRef.current) playBeep(audioRef.current);
      }
      stepWorld(s.world, s.outputs, dt);
      s.sonarCm = sonarCm(s.world, s.world.servoDeg);
    },
    () => {
      const ctx = canvasRef.current?.getContext("2d");
      const colors = colorsRef.current;
      if (ctx && colors && viewRef.current.w > 0) draw(ctx, simRef.current!, roverRef.current, viewRef.current, colors);
    },
  );

  useSimTelemetry(
    program.running || Date.now() - endedAtRef.current < END_TAIL_MS,
    () => {
      const s = simRef.current!;
      const frame = roverFrame(s.world, s.outputs);
      // 1 once the program has ended (or was stopped): a car standing still then counts as parked.
      frame.program_done = s.started && !runningRef.current ? 1 : 0;
      return frame;
    },
    onTelemetry,
  );

  const s = simRef.current;
  const win = rover.parkWindowCm;
  const reading = s.sonarCm;
  const parked = Boolean(win) && s.outputs.motorA === 0 && s.outputs.motorB === 0 && reading >= win![0] && reading <= win![1];
  const speed = Math.round(Math.max(Math.abs(s.outputs.motorA), Math.abs(s.outputs.motorB)));

  return (
    <ViewportChrome
      label="Mô phỏng xe robot"
      hud={
        <>
          <StatTile
            variant="onDark"
            label="Siêu âm"
            value={reading.toFixed(1)}
            unit="cm"
            tone={parked && s.started ? "go" : "neutral"}
            badge={parked && s.started ? "Đúng vạch!" : undefined}
          />
          <StatTile variant="onDark" label="Tốc độ" value={speed} unit="%" />
          <StatTile variant="onDark" label="Va chạm" value={s.world.stats.collisions} tone={s.world.stats.collisions > 0 ? "alert" : "neutral"} />
        </>
      }
      overlay={
        <>
          <p className="max-w-full rounded-full border border-line bg-surface/90 px-4 py-1.5 text-center text-sm font-bold shadow-float backdrop-blur">
            Cho mũi xe dừng trong vạch vàng và giữ yên một lúc nhé!
          </p>
          <div className="flex w-full flex-wrap items-end justify-center gap-3">
            <Button
              variant="soft"
              size="icon-lg"
              aria-label="Đặt lại xe"
              onClick={() => {
                program.stop();
                resetSim(s, rover);
                s.started = false;
                endedAtRef.current = 0;
                onRunStart?.();
                setResetCount((n) => n + 1);
              }}
            >
              <RotateCcw className="h-5 w-5" aria-hidden />
            </Button>
            <ProgramBar variant="floating" program={program} label="Chạy chương trình của con" demoLabel="Xem xe mẫu chạy" />
          </div>
        </>
      }
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        role="img"
        aria-label="Sa bàn nhìn từ trên xuống: xe tiến về phía bức tường gara, mắt siêu âm ở mũi xe đo khoảng cách và vạch đỗ màu vàng gần tường"
      />
    </ViewportChrome>
  );
}
