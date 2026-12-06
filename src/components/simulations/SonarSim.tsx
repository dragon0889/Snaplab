"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, motionValue, useAnimationFrame } from "motion/react";
import { RotateCcw, Star } from "lucide-react";
import { StatTile } from "@/components/ui/stat-tile";
import { ViewportChrome } from "@/components/ui/viewport-chrome";
import { useBlockProgram } from "@/hooks/use-block-program";
import { useSimTelemetry } from "@/hooks/use-sim-telemetry";
import type { SerializedWorkspace } from "@/lib/blockly/interpreter";
import { demoProgram } from "@/lib/blockly/interpreter";
import type { SimTelemetry } from "@/lib/lesson";
import { cn } from "@/lib/utils";
import { ProgramBar } from "./ProgramBar";

// World: the bat's mouth is at MOUTH_X, the firefly hovers `cm` centimetres to the right of it.
const VB_W = 800;
const VB_H = 560;
const MOUTH_X = 205;
const PX_PER_CM = 5;
const BAT_Y = 215;
const RULER_Y = 315;
const MIN_CM = 2;
const MAX_CM = 100;
const SOUND_CM_PER_MS = 34.3; // 343 m/s

/** Targets of the lesson, in order. Same rule as the evaluator: within 1 cm for 0.8 s. */
const TARGETS = [10, 20, 30] as const;
const TOLERANCE_CM = 1;
const HOLD_MS = 800;

/** Round-trip time of the pulse, in milliseconds. */
export const timeOfFlightMs = (cm: number) => (2 * cm) / SOUND_CM_PER_MS;

const DEMO = demoProgram();
const xOf = (cm: number) => MOUTH_X + cm * PX_PER_CM;

export function SonarSim({
  program: workspace,
  onTelemetry,
  onRunStart,
}: {
  program: SerializedWorkspace | null;
  onTelemetry?: (data: SimTelemetry) => void;
  onRunStart?: () => void;
}) {
  const [cm, setCm] = useState(30);
  const [reached, setReached] = useState(0); // how many targets are ticked, in order (visual only)
  const cmRef = useRef(30);
  const svgRef = useRef<SVGSVGElement>(null);

  // Animated values live outside React state so the 60 fps loop never re-renders the component.
  const outX = useRef(motionValue(MOUTH_X)).current;
  const backX = useRef(motionValue(MOUTH_X)).current;
  const outOpacity = useRef(motionValue(0)).current;
  const backOpacity = useRef(motionValue(0)).current;
  const hitGlow = useRef(motionValue(0)).current;
  const earGlow = useRef(motionValue(0)).current;
  const fireflyY = useRef(motionValue(0)).current;

  const setDistance = (next: number) => {
    const clamped = Math.round(Math.max(MIN_CM, Math.min(MAX_CM, next)) * 10) / 10;
    cmRef.current = clamped;
    setCm(clamped);
  };

  const dragTo = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    // The svg is letterboxed ("meet"), so convert with the actual scale.
    const scale = Math.min(rect.width / VB_W, rect.height / VB_H);
    const originX = rect.left + (rect.width - VB_W * scale) / 2;
    setDistance(((clientX - originX) / scale - MOUTH_X - 18) / PX_PER_CM);
  };

  // Slow-motion pulse: out to the firefly, then the echo comes back to the bat's ear.
  useAnimationFrame((t) => {
    const d = cmRef.current * PX_PER_CM;
    const period = 1500 + cmRef.current * 9;
    const phase = (t % period) / period;
    const going = phase < 0.5;
    const travel = going ? phase * 2 * d : (1 - (phase - 0.5) * 2) * d;
    outX.set(MOUTH_X + travel);
    backX.set(MOUTH_X + travel);
    outOpacity.set(going ? 1 : 0);
    backOpacity.set(going ? 0 : 1);
    hitGlow.set(going ? 0 : Math.max(0, 1 - (phase - 0.5) * 7));
    earGlow.set(phase > 0.88 ? (phase - 0.88) / 0.12 : phase < 0.1 ? 1 - phase / 0.1 : 0);
    fireflyY.set(Math.sin(t / 380) * 5);
  });

  // Tick the next target once the firefly rests on it long enough, like the grader does.
  useEffect(() => {
    if (reached >= TARGETS.length) return;
    if (Math.abs(cm - TARGETS[reached]) > TOLERANCE_CM) return;
    const id = setTimeout(() => setReached((n) => n + 1), HOLD_MS);
    return () => clearTimeout(id);
  }, [cm, reached]);

  const program = useBlockProgram({
    program: workspace,
    demo: DEMO,
    getInputs: () => ({ light: 0, temp: 0, distance: cmRef.current }),
    onStart: onRunStart,
  });

  // The measurement is always live, so grading can see the student hold 10, 20 and 30 cm.
  useSimTelemetry(true, () => ({ ultrasonic_cm: cmRef.current }), onTelemetry);

  const tof = timeOfFlightMs(cm);
  const fx = xOf(cm) + 18;
  const dashboard = Object.entries(program.outputs.dashboard);
  const nextTarget = reached < TARGETS.length ? TARGETS[reached] : null;
  const onTarget = nextTarget !== null && Math.abs(cm - nextTarget) <= TOLERANCE_CM;

  return (
    <ViewportChrome
      label="Dơi sonar"
      hud={
        <>
          <StatTile variant="onDark" label="Khoảng cách" value={cm.toFixed(1)} unit="cm" tone={onTarget ? "go" : "neutral"} />
          <StatTile variant="onDark" label="Sóng đi + về" value={tof.toFixed(2)} unit="ms" />
          <StatTile
            variant="onDark"
            label="Mốc đã đo"
            value={reached}
            unit={`/ ${TARGETS.length}`}
            tone={reached >= TARGETS.length ? "go" : "neutral"}
            badge={reached >= TARGETS.length ? "Đạt!" : undefined}
          />
        </>
      }
      actions={
        <button
          type="button"
          onClick={() => setReached(0)}
          aria-label="Đo lại từ đầu"
          className="grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-line bg-surface text-ink shadow-float transition active:scale-95"
        >
          <RotateCcw className="h-5 w-5" aria-hidden />
        </button>
      }
      overlay={
        <>
          <p className="max-w-full rounded-full border border-line bg-surface/90 px-4 py-1.5 text-center text-sm font-bold shadow-float backdrop-blur">
            {nextTarget === null
              ? "Giỏi quá! Dơi đã đo đúng cả 3 mốc!"
              : `Kéo đom đóm tới mốc ${nextTarget} cm rồi giữ yên nhé!`}
          </p>
          <div className="flex w-full max-w-xl flex-col gap-2 rounded-card border border-line bg-surface/90 p-3 shadow-float backdrop-blur">
            <label htmlFor="sonar-cm" className="flex items-center justify-between text-sm font-bold">
              <span>Đom đóm cách dơi</span>
              <span className="font-mono text-ink-soft">d = {tof.toFixed(2)} ms × 34,3 ÷ 2</span>
            </label>
            <input
              id="sonar-cm" type="range" min={MIN_CM} max={MAX_CM} step={0.5} value={cm}
              onChange={(e) => setDistance(Number(e.target.value))}
              className="h-3 w-full cursor-pointer accent-[#1d2b4f]"
            />
          </div>
          {(dashboard.length > 0 || program.running) && (
            <div className="rounded-card bg-ink px-4 py-2 text-white shadow-float" aria-label="Bảng điều khiển">
              {dashboard.length === 0 ? (
                <p className="text-sm">Chương trình chưa hiển thị giá trị nào.</p>
              ) : (
                dashboard.map(([label, value]) => (
                  <p key={label} className="font-mono text-base">{label}: {String(value)}</p>
                ))
              )}
            </div>
          )}
          <ProgramBar program={program} label="Chạy khối lệnh đo khoảng cách" variant="floating" />
        </>
      }
    >
      <div className="h-full w-full bg-[#cdeeff]">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VB_W} ${VB_H}`}
          preserveAspectRatio="xMidYMid meet"
          style={{ overflow: "visible" }}
          className="h-full w-full touch-none select-none"
          role="img"
          aria-label={`Dơi dùng sóng siêu âm đo đom đóm cách ${cm} cm`}
          onPointerMove={(e) => {
            if (e.buttons === 1) dragTo(e.clientX);
          }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            dragTo(e.clientX);
          }}
        >
          <defs>
            <radialGradient id="sonar-glow">
              <stop offset="0" stopColor="#fff3a8" stopOpacity="0.95" />
              <stop offset="1" stopColor="#ffe066" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="sonar-beam" x1="0" x2="1">
              <stop offset="0" stopColor="#3b9eff" stopOpacity="0.28" />
              <stop offset="1" stopColor="#3b9eff" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* sky decoration */}
          <circle cx="690" cy="96" r="34" fill="#fff3b0" />
          <circle cx="702" cy="88" r="30" fill="#cdeeff" />
          <g fill="#fff" opacity="0.9">
            <ellipse cx="300" cy="86" rx="46" ry="14" />
            <ellipse cx="330" cy="76" rx="30" ry="14" />
            <ellipse cx="520" cy="130" rx="40" ry="12" />
            <ellipse cx="546" cy="121" rx="26" ry="12" />
          </g>
          <g fill="#ffe066" opacity="0.8">
            {[[420, 60], [60, 120], [610, 54]].map(([x, y]) => (
              <path key={`${x}`} d={`M ${x} ${y - 7} L ${x + 2} ${y - 2} L ${x + 7} ${y} L ${x + 2} ${y + 2} L ${x} ${y + 7} L ${x - 2} ${y + 2} L ${x - 7} ${y} L ${x - 2} ${y - 2} Z`} />
            ))}
          </g>

          {/* ground, drawn far beyond the viewBox so letterboxing never shows */}
          <rect x="-2000" y="347" width="4800" height="2400" fill="#a9e08f" />
          <rect x="-2000" y="347" width="4800" height="10" fill="#7fc767" />

          {/* ruler on the grass */}
          <rect x={MOUTH_X} y={RULER_Y - 14} width={MAX_CM * PX_PER_CM + 36} height="30" rx="8" fill="#f6dfa6" stroke="#1d2b4f" strokeWidth="3" />
          {Array.from({ length: 11 }, (_, i) => i * 10).map((mark) => {
            const x = xOf(mark) + 18;
            return (
              <g key={mark}>
                <line x1={x} x2={x} y1={RULER_Y - 14} y2={RULER_Y + 2} stroke="#1d2b4f" strokeWidth="2.5" />
                <text x={x} y={RULER_Y + 38} textAnchor="middle" fontSize="15" fontWeight="800" fill="#1d2b4f">{mark}</text>
              </g>
            );
          })}
          <text x={MOUTH_X + MAX_CM * PX_PER_CM + 44} y={RULER_Y + 38} fontSize="13" fontWeight="800" fill="#1d2b4f">cm</text>

          {/* the three targets: stars that light up in order */}
          {TARGETS.map((target, i) => {
            const done = i < reached;
            const isNext = i === reached;
            const x = xOf(target) + 18;
            return (
              <g key={target} transform={`translate(${x} ${RULER_Y - 44})`}>
                <motion.g
                  animate={done ? { scale: [1, 1.5, 1], rotate: [0, 20, 0] } : { scale: 1 }}
                  transition={{ duration: 0.5 }}
                  style={{ transformBox: "fill-box", transformOrigin: "center" }}
                >
                  <path
                    d="M0 -17 L5 -6 L17 -5 L8 3 L11 15 L0 9 L-11 15 L-8 3 L-17 -5 L-5 -6 Z"
                    fill={done ? "#ffc83d" : "#ffffff"}
                    stroke="#1d2b4f"
                    strokeWidth="3"
                    strokeLinejoin="round"
                    opacity={done || isNext ? 1 : 0.55}
                  />
                </motion.g>
                {isNext && (
                  <motion.circle
                    r="22" fill="none" stroke="#1d2b4f" strokeWidth="2.5" strokeDasharray="4 5"
                    animate={{ scale: [1, 1.25, 1], opacity: [0.9, 0.3, 0.9] }}
                    transition={{ duration: 1.4, repeat: Infinity }}
                  />
                )}
              </g>
            );
          })}

          {/* echo beam */}
          <path d={`M ${MOUTH_X} ${BAT_Y - 4} L ${fx - 10} ${BAT_Y - 46} L ${fx - 10} ${BAT_Y + 46} L ${MOUTH_X} ${BAT_Y + 8} Z`} fill="url(#sonar-beam)" />

          {/* outgoing sound arcs (blue) */}
          <motion.g style={{ x: outX, opacity: outOpacity }}>
            {[0, 1, 2].map((i) => (
              <path
                key={i}
                d={`M ${-8 - i * 11} ${-24 - i * 5} Q ${4 + i * 3} 0 ${-8 - i * 11} ${24 + i * 5}`}
                transform={`translate(0 ${BAT_Y})`}
                fill="none" stroke="#3b9eff" strokeWidth="5" strokeLinecap="round"
              />
            ))}
          </motion.g>
          {/* returning echo arcs (yellow, pointing the other way) */}
          <motion.g style={{ x: backX, opacity: backOpacity }}>
            {[0, 1, 2].map((i) => (
              <path
                key={i}
                d={`M ${8 + i * 11} ${-24 - i * 5} Q ${-4 - i * 3} 0 ${8 + i * 11} ${24 + i * 5}`}
                transform={`translate(0 ${BAT_Y})`}
                fill="none" stroke="#ff9f1a" strokeWidth="5" strokeLinecap="round"
              />
            ))}
          </motion.g>

          {/* firefly (draggable) */}
          <motion.g style={{ y: fireflyY, cursor: "ew-resize" }}>
            <motion.circle cx={fx} cy={BAT_Y} r="46" fill="url(#sonar-glow)" style={{ opacity: hitGlow }} />
            <circle cx={fx} cy={BAT_Y} r="34" fill="url(#sonar-glow)" opacity="0.55" />
            <ellipse cx={fx - 9} cy={BAT_Y - 14} rx="10" ry="16" fill="#ffffff" stroke="#1d2b4f" strokeWidth="2.5" transform={`rotate(-25 ${fx - 9} ${BAT_Y - 14})`} />
            <ellipse cx={fx + 9} cy={BAT_Y - 14} rx="10" ry="16" fill="#ffffff" stroke="#1d2b4f" strokeWidth="2.5" transform={`rotate(25 ${fx + 9} ${BAT_Y - 14})`} />
            <ellipse cx={fx} cy={BAT_Y + 4} rx="11" ry="20" fill="#ffc83d" stroke="#1d2b4f" strokeWidth="3" />
            <ellipse cx={fx} cy={BAT_Y + 14} rx="7" ry="8" fill="#fff3a8" />
            <circle cx={fx - 4} cy={BAT_Y - 6} r="2.2" fill="#1d2b4f" />
            <circle cx={fx + 4} cy={BAT_Y - 6} r="2.2" fill="#1d2b4f" />
            <rect x={fx - 46} y={BAT_Y - 60} width="92" height="124" fill="transparent" />
          </motion.g>

          {/* bat */}
          <g transform={`translate(${MOUTH_X - 92} ${BAT_Y})`}>
            {/* wings flap */}
            <motion.g animate={{ rotate: [-14, 16, -14] }} transition={{ duration: 0.7, repeat: Infinity, ease: "easeInOut" }} style={{ transformBox: "fill-box", transformOrigin: "100% 100%" }}>
              <path d="M30 -4 C -4 -70 -58 -62 -74 -30 C -52 -38 -40 -26 -34 -16 C -24 -30 -10 -22 -4 -8 C 6 -16 18 -10 30 -4 Z" fill="#46568a" stroke="#1d2b4f" strokeWidth="3.5" strokeLinejoin="round" />
            </motion.g>
            {/* body */}
            <ellipse cx="48" cy="10" rx="46" ry="42" fill="#1d2b4f" />
            <ellipse cx="56" cy="22" rx="28" ry="24" fill="#46568a" />
            {/* ears */}
            <path d="M18 -22 L26 -62 L52 -34 Z" fill="#1d2b4f" />
            <path d="M24 -30 L28 -52 L42 -36 Z" fill="#ff8fd0" />
            <path d="M62 -30 L92 -62 L100 -18 Z" fill="#1d2b4f" />
            <path d="M70 -32 L90 -50 L94 -28 Z" fill="#ff8fd0" />
            <motion.circle cx="88" cy="-38" r="13" fill="#ffc83d" style={{ opacity: earGlow }} />
            {/* face */}
            <circle cx="34" cy="2" r="14" fill="#fff" />
            <circle cx="72" cy="2" r="14" fill="#fff" />
            <circle cx="38" cy="3" r="7" fill="#1d2b4f" />
            <circle cx="76" cy="3" r="7" fill="#1d2b4f" />
            <circle cx="40" cy="0" r="2.4" fill="#fff" />
            <circle cx="78" cy="0" r="2.4" fill="#fff" />
            <path d="M54 14 L86 12 L90 24 L58 28 Z" fill="#1d2b4f" />
            <path d="M62 24 q9 8 18 -2" fill="none" stroke="#ff8fd0" strokeWidth="3.5" strokeLinecap="round" />
          </g>

          {/* distance marker above the ruler */}
          <g>
            <line x1={MOUTH_X} x2={fx - 18} y1={RULER_Y - 74} y2={RULER_Y - 74} stroke="#1d2b4f" strokeWidth="2.5" strokeDasharray="2 7" strokeLinecap="round" />
          </g>
        </svg>
      </div>
      <AnimatePresence>
        {reached >= TARGETS.length && (
          <motion.div
            key="stars"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className={cn("pointer-events-none absolute left-1/2 top-24 flex -translate-x-1/2 gap-1")}
            aria-hidden
          >
            {TARGETS.map((t) => (
              <Star key={t} className="h-9 w-9 fill-sun text-ink" strokeWidth={2.5} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </ViewportChrome>
  );
}
