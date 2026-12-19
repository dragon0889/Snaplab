"use client";

import type { ComponentType } from "react";
import { motion } from "motion/react";
import { blocks as B, type BlockNode, type SerializedWorkspace } from "@/lib/blockly/interpreter";
import type { SimTelemetry } from "@/lib/lesson";
import { ProjectSim, type BoardView, type Pin, type ProjectSimProps, type ProjectSpec, type ProjectState, type SimApi } from "./ProjectSim";

/**
 * The MakeCode projects ("Các dự án với microbit"): what the student can do in each simulation, how the model reacts,
 * and how progress is judged. Lesson texts: lessons-data/microbit-projects.ts.
 */

const { b } = B;
const num = (n: number) => ({ shadow: { type: "math_number", fields: { NUM: n } } });
const chain = (...nodes: BlockNode[]): BlockNode => {
  for (let i = 0; i < nodes.length - 1; i++) nodes[i].next = { block: nodes[i + 1] };
  return nodes[0];
};
const body = (...nodes: BlockNode[]) => ({ DO: { block: chain(...nodes) } });
/** A sample program made of several stacks, top to bottom (hat blocks each start their own stack). */
const program = (...stacks: BlockNode[]): SerializedWorkspace => ({ blocks: { blocks: stacks.map((s, i) => ({ ...s, x: 20, y: 20 + i * 220 })) } });
const onStart = (...nodes: BlockNode[]) => b("snaplab_on_start", {}, body(...nodes));
const forever = (...nodes: BlockNode[]) => b("snaplab_forever", {}, body(...nodes));
const onButton = (btn: string, ...nodes: BlockNode[]) => b("snaplab_on_button_pressed", { BTN: btn }, body(...nodes));
const onPin = (pin: Pin, ...nodes: BlockNode[]) => b("snaplab_on_pin_pressed", { PIN: pin }, body(...nodes));
const onGesture = (gesture: string, ...nodes: BlockNode[]) => b("snaplab_on_gesture", { GESTURE: gesture }, body(...nodes));
const servo = (pin: Pin, angle: number) => b("snaplab_servo_write_pin", { PIN: pin }, { ANGLE: num(angle) });
const wait = (ms: number) => b("snaplab_wait_ms", { MS: ms });
const showText = (text: string) => b("snaplab_show_text", { TEXT: text });
const showNumber = (n: number) => b("snaplab_show_number", {}, { VALUE: num(n) });
const pinWrite = (pin: Pin, v: number) => b("snaplab_digital_write_pin", { PIN: pin }, { VALUE: num(v) });
const leds = (rows: string) => b("snaplab_show_leds", Object.fromEntries([...rows.replace(/[^#.]/g, "")].map((c, i) => [`L${i}`, c === "#"])));
const barGraph = (value: BlockNode, high: number) => b("snaplab_plot_bar_graph", {}, { VALUE: { block: value }, HIGH: num(high) });

// ---- judging helpers --------------------------------------------------------------------------------------------------

const n = (s: ProjectState, key: string, fallback = 0) => (typeof s.store[key] === "number" ? (s.store[key] as number) : fallback);
const servoAt = (s: ProjectState, board: number, pin: string): number | undefined => s.boards[board]?.servo[pin];
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** True once `cond` has held for `ms` without a break (the start time is kept in the store under `key`). */
function holdFor(s: ProjectState, key: string, cond: boolean, ms: number): boolean {
  if (!cond) {
    delete s.store[key];
    return false;
  }
  if (typeof s.store[key] !== "number") s.store[key] = s.elapsedMs;
  return s.elapsedMs - n(s, key) >= ms;
}

/** True when `value` has not changed for `ms` (remembered under `key`). */
function steadyFor(s: ProjectState, key: string, value: number, ms: number): boolean {
  if (s.store[`${key}_v`] !== value) {
    s.store[`${key}_v`] = value;
    s.store[`${key}_t`] = s.elapsedMs;
  }
  return s.elapsedMs - n(s, `${key}_t`) >= ms;
}

/** Times a servo went down to `low` and later up to `high`, at least `gap` ms apart: one full back-and-forth each. */
function servoCycles(log: BoardView["servoLog"], pin: string, low: number, high: number, gap = 300): number[] {
  const starts: number[] = [];
  let downAt: number | null = null;
  for (const e of log) {
    if (e.pin !== pin) continue;
    if (e.angle <= low) downAt ??= e.t;
    else if (e.angle >= high && downAt !== null) {
      if (e.t - downAt >= gap) starts.push(downAt);
      downAt = null;
    }
  }
  return starts;
}

/**
 * Reports the progress of an ordered checklist: the step count under `metric`, and the tokens reached so far as `event`,
 * one per frame in order, so the grader sees every step even when two are reached at once.
 */
function steps(s: ProjectState, metric: string, tokens: string[], reached: number): SimTelemetry {
  const sent = n(s, "sentSteps");
  const next = Math.min(reached, sent + 1);
  s.store.sentSteps = next;
  return next > 0 ? { [metric]: reached, event: tokens[next - 1] } : { [metric]: reached };
}

const LIGHT = 1000 / 255;

// ---- 1. Inchworm -------------------------------------------------------------------------------------------------------

const inchwormSteps = (s: ProjectState) => servoCycles(s.boards[0].servoLog, "P0", 20, 160).length;

function InchwormScene({ angle, count }: { angle: number | undefined; count: number }) {
  // 0° pulls the back up into a hump, 180° stretches the worm flat.
  const hump = angle === undefined ? 4 : 4 + ((180 - angle) / 180) * 30;
  const length = 96 - hump * 1.2;
  const x = 14 + (count % 7) * 34;
  return (
    <svg viewBox="0 0 360 120" className="w-full max-w-md" role="img" aria-label={`Chú sâu đã bò ${count} bước`}>
      <rect x="0" y="96" width="360" height="24" rx="8" fill="#8bd17c" />
      <text x="336" y="90" fontSize="26" textAnchor="middle" aria-hidden>🍃</text>
      <motion.g animate={{ x }} transition={{ duration: 0.5 }}>
        <motion.path
          animate={{ d: `M0 92 Q ${length / 2} ${92 - hump * 2.2} ${length} 92` }}
          transition={{ duration: 0.35 }}
          stroke="#2fb35a" strokeWidth="16" strokeLinecap="round" fill="none"
        />
        <motion.g animate={{ x: length }} transition={{ duration: 0.35 }}>
          <circle cx="6" cy="84" r="12" fill="#2fb35a" />
          <circle cx="10" cy="80" r="3" fill="#1d2b4f" />
        </motion.g>
      </motion.g>
      <text x="12" y="24" fontSize="15" fontWeight="800" fill="#1d2b4f">Đã bò: {count} bước</text>
    </svg>
  );
}

const SPEC_01: ProjectSpec = {
  demo: program(onButton("A", servo("P0", 0), wait(500))),
  controls: [{ kind: "button", key: "A" }],
  note: "Bấm nút A: servo ở chân P0 là khớp lưng của chú sâu.",
  tint: "bg-mint/15",
  scene: (s) => <InchwormScene angle={servoAt(s, 0, "P0")} count={inchwormSteps(s)} />,
  judge: (s) => ({ inchworm_steps: inchwormSteps(s), servo_deg: servoAt(s, 0, "P0") ?? -1 }),
};

// ---- 2. Milk carton robot ----------------------------------------------------------------------------------------------

function CartonScene({ angle, light }: { angle: number | undefined; light: number }) {
  const open = angle === undefined ? 0 : clamp((175 - angle) / 80, 0, 1);
  const sky = `hsl(205 80% ${12 + (light / 255) * 70}%)`;
  return (
    <svg viewBox="0 0 240 170" className="w-full max-w-xs rounded-2xl" style={{ background: sky }} role="img" aria-label={open > 0.5 ? "Robot hộp sữa đang há miệng" : "Robot hộp sữa đang ngậm miệng"}>
      <polygon points="70,40 120,12 170,40" fill="#ffc83d" />
      <rect x="70" y="40" width="100" height="112" rx="8" fill="#ffffff" stroke="#3b9eff" strokeWidth="4" />
      <circle cx="98" cy="70" r="9" fill="#1d2b4f" />
      <circle cx="142" cy="70" r="9" fill="#1d2b4f" />
      <rect x="92" y="96" width="56" height="8" rx="4" fill="#1d2b4f" />
      <motion.rect x="92" width="56" height="10" rx="4" fill="#ff5a5f" animate={{ y: 104 + open * 30 }} transition={{ duration: 0.3 }} />
      <motion.rect x="94" y="104" width="52" rx="4" fill="#5b1a1a" animate={{ height: open * 30 }} transition={{ duration: 0.3 }} />
      <text x="120" y="166" textAnchor="middle" fontSize="12" fontWeight="800" fill="#fffaf0">Servo P0: {angle === undefined ? "—" : `${Math.round(angle)}°`}</text>
    </svg>
  );
}

const SPEC_02: ProjectSpec = {
  demo: program(forever(barGraph(b("snaplab_light_level"), 255))),
  controls: [],
  sliders: [{ key: "light", label: "Ánh sáng chiếu vào micro:bit", min: 0, max: 255, init: 128, presets: [{ label: "🤚 Lấy tay che", value: 5 }, { label: "🏠 Trong phòng", value: 128 }, { label: "🔦 Đèn pin chiếu", value: 250 }] }],
  note: "Kéo thanh ánh sáng hoặc bấm các nút bên dưới để thử trời tối và trời sáng.",
  tint: "bg-sky/10",
  scene: (s) => <CartonScene angle={servoAt(s, 0, "P0")} light={s.values.light ?? 128} />,
  judge: (s) => {
    const light = s.values.light ?? 128;
    const angle = servoAt(s, 0, "P0");
    // Only judge once the program has had time to react to the new light.
    if (angle !== undefined && steadyFor(s, "light", light, 400)) {
      if (light <= 30 && angle >= 88 && angle <= 105) s.store.dark = 1;
      if (light >= 225 && angle >= 165 && angle <= 180) s.store.bright = 1;
    }
    const bars = s.boards[0].displayLog.some((e) => e.kind === "leds");
    return { light, servo_deg: angle ?? -1, carton_mouth_ok: s.store.dark && s.store.bright && bars ? 1 : 0 };
  },
};

// ---- 3. Ticklebot ------------------------------------------------------------------------------------------------------

const TICKLE = ["TICKLE_WIGGLE", "TICKLE_REST"];

function TicklebotScene({ left, right, touched, laughing }: { left?: number; right?: number; touched: boolean; laughing: boolean }) {
  const arm = (angle: number | undefined) => (angle === undefined ? 0 : (135 - angle) * 0.7);
  return (
    <svg viewBox="0 0 260 170" className="w-full max-w-xs" role="img" aria-label={laughing ? "Robot đang cười và vẫy tay" : "Robot đứng yên"}>
      <motion.g style={{ originX: "70px", originY: "78px" }} animate={{ rotate: -arm(left) }} transition={{ duration: 0.2 }}>
        <rect x="22" y="72" width="52" height="14" rx="7" fill="#3b9eff" />
      </motion.g>
      <motion.g style={{ originX: "190px", originY: "78px" }} animate={{ rotate: arm(right) }} transition={{ duration: 0.2 }}>
        <rect x="186" y="72" width="52" height="14" rx="7" fill="#3b9eff" />
      </motion.g>
      <rect x="70" y="20" width="120" height="140" rx="22" fill="#ffc83d" />
      <circle cx="105" cy="52" r="8" fill="#1d2b4f" />
      <circle cx="155" cy="52" r="8" fill="#1d2b4f" />
      {laughing ? <path d="M105 74 Q130 98 155 74 Z" fill="#ff5a5f" /> : <rect x="112" y="76" width="36" height="6" rx="3" fill="#1d2b4f" />}
      <rect x="96" y="104" width="68" height="40" rx="10" fill={touched ? "#e6ecf5" : "#cbd5e1"} stroke={touched ? "#2fd6a0" : "#94a3b8"} strokeWidth="4" />
      <text x="130" y="129" textAnchor="middle" fontSize="11" fontWeight="800" fill="#1d2b4f">P2</text>
    </svg>
  );
}

const SPEC_03: ProjectSpec = {
  demo: program(onStart(servo("P0", 135), servo("P1", 135))),
  controls: [{ kind: "pin", pin: "P2", label: "Giữ tay trên giấy bạc", hold: true }],
  note: "Nhấn và giữ để cù lét robot, thả ra để dừng.",
  tint: "bg-sun/15",
  scene: (s) => {
    const last = s.boards[0].servoLog.at(-1)?.t ?? -1e9;
    return <TicklebotScene left={servoAt(s, 0, "P0")} right={servoAt(s, 0, "P1")} touched={Boolean(s.held.P2)} laughing={s.elapsedMs - last < 400} />;
  },
  judge: (s) => {
    const touching = Boolean(s.held.P2);
    const wasTouching = Boolean(s.store.wasTouching);
    const log = s.boards[0].servoLog;
    for (let i = n(s, "seen"); i < log.length; i++) {
      const e = log[i];
      if ((touching || wasTouching) && e.angle <= 60) s.store[`low_${e.pin}`] = n(s, `low_${e.pin}`) + 1;
    }
    s.store.seen = log.length;
    if (wasTouching && !touching) s.store.releasedAt = s.elapsedMs;
    s.store.wasTouching = touching;
    const wiggles = Math.min(n(s, "low_P0"), n(s, "low_P1"));
    const lastMove = log.at(-1)?.t ?? 0;
    let p = n(s, "p");
    if (p === 0 && wiggles >= 3) p = 1;
    if (
      p === 1 && !touching && typeof s.store.releasedAt === "number" && s.elapsedMs - n(s, "releasedAt") >= 1000 &&
      s.elapsedMs - lastMove >= 700 && (servoAt(s, 0, "P0") ?? 0) >= 120 && (servoAt(s, 0, "P1") ?? 0) >= 120
    ) p = 2;
    s.store.p = p;
    return { ...steps(s, "ticklebot_steps", TICKLE, p), wiggles, touch_p2: touching ? 1 : 0 };
  },
};

// ---- 4. Soil moisture --------------------------------------------------------------------------------------------------

function SoilScene({ moisture, shown, nails = true }: { moisture: number; shown: number | null; nails?: boolean }) {
  const wet = clamp(moisture / 1023, 0, 1);
  const soil = `hsl(28 ${45 + wet * 10}% ${48 - wet * 30}%)`;
  return (
    <svg viewBox="0 0 240 160" className="w-full max-w-xs" role="img" aria-label={`Chậu đất, số đo ${moisture}`}>
      <polygon points="50,70 190,70 172,150 68,150" fill="#d9773f" />
      <rect x="44" y="60" width="152" height="18" rx="6" fill="#e8894f" />
      <rect x="56" y="78" width="128" height="22" fill={soil} />
      {nails && (
        <>
          <rect x="98" y="34" width="6" height="62" rx="2" fill="#9aa4b5" />
          <rect x="136" y="34" width="6" height="62" rx="2" fill="#9aa4b5" />
          <text x="101" y="28" textAnchor="middle" fontSize="11" fontWeight="800" fill="#1d2b4f">P0</text>
          <text x="139" y="28" textAnchor="middle" fontSize="11" fontWeight="800" fill="#1d2b4f">3V</text>
        </>
      )}
      {shown !== null && (
        <g>
          <rect x="150" y="6" width="84" height="28" rx="12" fill="#ffffff" stroke="#1d2b4f" strokeWidth="2" />
          <text x="192" y="25" textAnchor="middle" fontSize="13" fontWeight="800" fill="#1d2b4f">Hiện: {shown}</text>
        </g>
      )}
    </svg>
  );
}

const SPEC_04: ProjectSpec = {
  demo: program(forever(barGraph(b("snaplab_analog_read_pin", { PIN: "P0" }), 1023))),
  controls: [{ kind: "button", key: "A" }],
  sliders: [{ key: "P0", label: "Độ ẩm của đất (số đo ở chân P0)", min: 0, max: 1023, init: 480, presets: [{ label: "🏜️ Đất khô", value: 120 }, { label: "🌱 Đất hơi ẩm", value: 480 }, { label: "💧 Vừa tưới", value: 880 }] }],
  note: "Chọn một chậu đất, rồi bấm nút A để micro:bit đọc số đo.",
  tint: "bg-mint/15",
  scene: (s) => <SoilScene moisture={s.values.P0 ?? 0} shown={s.boards[0].lastNumber} />,
  judge: (s) => {
    const reading = s.values.P0 ?? 0;
    const presses = s.presses.A ?? 0;
    if (presses > n(s, "handled")) {
      if (n(s, "pressCount") !== presses) {
        s.store.pressCount = presses;
        s.store.pressAt = s.elapsedMs;
      }
      const shown = s.boards[0].lastNumber;
      if (shown !== null && Math.abs(shown - reading) <= 25) {
        s.store[`bucket_${Math.round(reading / 150)}`] = 1;
        s.store.handled = presses;
      } else if (s.elapsedMs - n(s, "pressAt") > 1500) s.store.handled = presses;
    }
    const buckets = Object.keys(s.store).filter((k) => k.startsWith("bucket_")).length;
    const bars = s.boards[0].displayLog.some((e) => e.kind === "leds");
    return { soil_p0: reading, shown: s.boards[0].lastNumber ?? -1, soil_readings: bars ? buckets : Math.min(buckets, 2) };
  },
};

// ---- 5. Railway crossing -----------------------------------------------------------------------------------------------

const RAIL = ["CROSSING_OPEN", "TRAIN_WARNING", "CROSSING_REOPEN"];
/** The train covers the light sensor from 0.8 s to 3.8 s after it sets off, and has left the picture at 5.5 s. */
const TRAIN_OVER: [number, number] = [800, 3800];
const TRAIN_GONE = 5500;

function RailwayScene({ s }: { s: ProjectState }) {
  const angle = servoAt(s, 0, "P0");
  const pins = s.boards[0].pins;
  const trainT = typeof s.store.trainAt === "number" ? s.elapsedMs - s.store.trainAt : null;
  const trainX = trainT === null ? -170 : -170 + (trainT / TRAIN_GONE) * 560;
  // 90° holds the arm up, 180° lays it across the road.
  const armRotate = angle === undefined ? -90 : angle - 180;
  return (
    <svg viewBox="0 0 360 180" className="w-full max-w-md overflow-hidden rounded-2xl bg-[#cdeccd]" role="img" aria-label={`Thanh chắn ${angle !== undefined && angle >= 170 ? "đang đóng" : "đang mở"}`}>
      <rect x="150" y="0" width="60" height="180" fill="#9aa4b5" />
      <rect x="0" y="62" width="360" height="40" fill="#b08a5c" />
      {Array.from({ length: 18 }, (_, i) => <rect key={i} x={i * 20 + 4} y="62" width="8" height="40" fill="#7a5a36" />)}
      <rect x="0" y="68" width="360" height="5" fill="#5b6475" />
      <rect x="0" y="91" width="360" height="5" fill="#5b6475" />
      <motion.g animate={{ x: trainX }} transition={{ duration: 0.1, ease: "linear" }}>
        <rect x="0" y="56" width="150" height="50" rx="10" fill="#ff5a5f" />
        <rect x="12" y="64" width="26" height="18" rx="4" fill="#e6f4ff" />
        <rect x="50" y="64" width="26" height="18" rx="4" fill="#e6f4ff" />
        <rect x="88" y="64" width="26" height="18" rx="4" fill="#e6f4ff" />
      </motion.g>
      <rect x="232" y="108" width="34" height="26" rx="6" fill="#1d2b4f" />
      <text x="249" y="146" textAnchor="middle" fontSize="10" fontWeight="800" fill="#1d2b4f">cảm biến</text>
      <rect x="128" y="110" width="8" height="56" fill="#1d2b4f" />
      <motion.g style={{ originX: "132px", originY: "116px" }} animate={{ rotate: armRotate }} transition={{ duration: 0.5 }}>
        <rect x="132" y="111" width="96" height="10" rx="5" fill="#ffffff" stroke="#ff5a5f" strokeWidth="3" strokeDasharray="10 8" />
      </motion.g>
      {(["P1", "P2"] as const).map((pin, i) => (
        <g key={pin}>
          <circle cx={96 + i * 22} cy="146" r="9" fill={pins[pin] ? "#ff2d2d" : "#5b1a1a"} stroke="#1d2b4f" strokeWidth="2" />
          <text x={96 + i * 22} y="170" textAnchor="middle" fontSize="9" fontWeight="800" fill="#1d2b4f">{pin}</text>
        </g>
      ))}
    </svg>
  );
}

const SPEC_05: ProjectSpec = {
  demo: program(forever(pinWrite("P1", 1), pinWrite("P2", 0), wait(300), pinWrite("P1", 0), pinWrite("P2", 1), wait(300))),
  controls: [
    {
      kind: "action", label: "Cho tàu chạy qua", emoji: "🚆",
      run: (api: SimApi) => {
        if (typeof api.store.trainAt === "number") return;
        api.store.trainAt = api.now();
      },
    },
    { kind: "button", key: "A" },
    { kind: "button", key: "B" },
  ],
  sliders: [{ key: "light", label: "Ánh sáng ở cảm biến khi không có tàu", min: 0, max: 255, init: 150 }],
  tick: (s) => {
    const t = typeof s.store.trainAt === "number" ? s.elapsedMs - s.store.trainAt : null;
    s.store.over = t !== null && t >= TRAIN_OVER[0] && t <= TRAIN_OVER[1] ? 1 : 0;
    if (t !== null && t > TRAIN_GONE) delete s.store.trainAt;
  },
  inputs: (s) => (s.store.over ? { light: 8 * LIGHT } : {}),
  note: "Tàu chạy qua sẽ che bóng cảm biến ánh sáng của micro:bit.",
  tint: "bg-mint/10",
  scene: (s) => <RailwayScene s={s} />,
  judge: (s) => {
    const angle = servoAt(s, 0, "P0");
    const pins = s.boards[0].pins;
    const p1 = pins.P1 ?? 0;
    const p2 = pins.P2 ?? 0;
    const train = typeof s.store.trainAt === "number";
    const open = angle !== undefined && angle >= 80 && angle <= 100;
    const closed = angle !== undefined && angle >= 170;
    const lightsOff = !p1 && !p2;
    let p = n(s, "p");
    if (p === 0 && holdFor(s, "openHold", !train && open && lightsOff, 500)) p = 1;
    // Lights that swap while the barrier is down, during a train's passage.
    const pair = `${p1}${p2}`;
    if (p >= 1 && train && closed && (pair === "10" || pair === "01") && pair !== s.store.pair) s.store.flips = n(s, "flips") + 1;
    s.store.pair = pair;
    if (p === 1 && n(s, "flips") >= 4) p = 2;
    if (p === 2 && holdFor(s, "reopenHold", open && lightsOff && !s.store.over, 1000)) p = 3;
    s.store.p = p;
    return { ...steps(s, "railway_steps", RAIL, p), servo_deg: angle ?? -1, led_p1: p1, led_p2: p2, train_over: n(s, "over") };
  },
};

// ---- 6. Timing gates ---------------------------------------------------------------------------------------------------

const SLOPES = { low: { label: "dốc thấp", ms: 1400 }, mid: { label: "dốc vừa", ms: 950 }, high: { label: "dốc cao", ms: 650 } } as const;
type Slope = keyof typeof SLOPES;
const LEAD_MS = 500;

function releaseCar(api: SimApi, slope: Slope) {
  const st = api.store;
  if (typeof st.carAt === "number" && api.now() - st.carAt < LEAD_MS + 1400 + 900) return;
  const travel = SLOPES[slope].ms + Math.round((Math.random() - 0.5) * 80);
  st.carAt = api.now();
  st.slope = slope;
  st.travel = travel;
  delete st.gate1;
  delete st.gate2;
  st.judged = 0;
  api.later(LEAD_MS, () => {
    st.gate1 = api.now();
    api.touchPin("P0", 120);
  });
  api.later(LEAD_MS + travel, () => {
    st.gate2 = api.now();
    api.touchPin("P1", 120);
  });
}

function GatesScene({ s }: { s: ProjectState }) {
  const carAt = s.store.carAt;
  const travel = n(s, "travel", 1000);
  const total = LEAD_MS + travel + 500;
  const g1 = s.store.gate1;
  const g2 = s.store.gate2;
  return (
    <svg viewBox="0 0 360 140" className="w-full max-w-md" role="img" aria-label="Đường chạy có hai cổng bấm giờ">
      <polygon points="0,40 70,104 0,104" fill="#ffc83d" />
      <rect x="0" y="104" width="360" height="10" fill="#9aa4b5" />
      {[{ x: 150, pin: "P0" }, { x: 290, pin: "P1" }].map((g) => (
        <g key={g.pin}>
          <rect x={g.x - 6} y="100" width="12" height="16" fill={s.held[g.pin] ? "#2fd6a0" : "#cbd5e1"} stroke="#1d2b4f" strokeWidth="1.5" />
          <text x={g.x} y="132" textAnchor="middle" fontSize="11" fontWeight="800" fill="#1d2b4f">Cổng {g.pin}</text>
        </g>
      ))}
      <motion.text
        key={String(carAt ?? "idle")}
        y="102" fontSize="26" textAnchor="middle"
        initial={{ x: 22 }}
        animate={typeof carAt === "number" ? { x: [22, 150, 290, 345] } : { x: 22 }}
        transition={typeof carAt === "number" ? { duration: total / 1000, times: [0, LEAD_MS / total, (LEAD_MS + travel) / total, 1], ease: "linear" } : undefined}
        aria-hidden
      >
        🚗
      </motion.text>
      {typeof g1 === "number" && typeof g2 === "number" && (
        <text x="180" y="24" textAnchor="middle" fontSize="13" fontWeight="800" fill="#1d2b4f">
          Xe đi giữa hai cổng hết {g2 - g1} ms · micro:bit hiện: {s.boards[0].lastNumber ?? "—"}
        </text>
      )}
    </svg>
  );
}

const SPEC_06: ProjectSpec = {
  demo: program(onStart(leds("..... ..... ..#.. ..... .....")), onPin("P0", leds("#.... #.... #.... #.... #...."))),
  controls: (Object.keys(SLOPES) as Slope[]).map((slope) => ({
    kind: "action" as const, label: `Thả xe từ ${SLOPES[slope].label}`, emoji: "🚗", run: (api: SimApi) => releaseCar(api, slope),
  })),
  note: "Xe chạm cổng P0 trước, rồi tới cổng P1. Con đo thử với các độ dốc khác nhau nhé.",
  tint: "bg-sun/15",
  scene: (s) => <GatesScene s={s} />,
  judge: (s) => {
    const g1 = s.store.gate1;
    const g2 = s.store.gate2;
    if (typeof g1 === "number" && typeof g2 === "number" && !s.store.judged) {
      const actual = g2 - g1;
      const shown = s.boards[0].lastNumber;
      if (s.elapsedMs - g2 >= 200 && shown !== null && Math.abs(shown - actual) <= 60) {
        s.store[`ok_${String(s.store.slope)}`] = 1;
        s.store.judged = 1;
      } else if (s.elapsedMs - g2 > 3000) s.store.judged = 1;
    }
    const ok = (Object.keys(SLOPES) as Slope[]).filter((k) => s.store[`ok_${k}`]).length;
    return { gate_times_ok: ok, shown: s.boards[0].lastNumber ?? -1, ...(typeof g1 === "number" && typeof g2 === "number" ? { actual_ms: g2 - g1 } : {}) };
  },
};

// ---- 7. Plant watering -------------------------------------------------------------------------------------------------

const PLANT = ["PLANT_DRY_WATERED", "PLANT_WATER_STOPPED", "PLANT_WATERED_AGAIN"];

function PlantScene({ moisture, angle }: { moisture: number; angle: number | undefined }) {
  const pouring = angle !== undefined && angle <= 20;
  const tilt = angle === undefined ? 0 : clamp((80 - angle) * 1.3, 0, 110);
  return (
    <svg viewBox="0 0 260 170" className="w-full max-w-xs" role="img" aria-label={pouring ? "Chai đang đổ nước vào chậu" : "Chai đang dựng đứng"}>
      <motion.g style={{ originX: "70px", originY: "70px" }} animate={{ rotate: tilt }} transition={{ duration: 0.5 }}>
        <rect x="56" y="10" width="28" height="60" rx="8" fill="#9ad4ff" stroke="#3b9eff" strokeWidth="3" />
        <rect x="64" y="2" width="12" height="10" rx="3" fill="#3b9eff" />
      </motion.g>
      {pouring && (
        <motion.text x="118" y="70" fontSize="18" animate={{ y: [60, 96] }} transition={{ repeat: Infinity, duration: 0.6 }} aria-hidden>💧</motion.text>
      )}
      <text x="150" y="86" fontSize="40" textAnchor="middle" aria-hidden>{moisture < 250 ? "🥀" : "🌱"}</text>
      <g transform="translate(40 0)">
        <SoilPot moisture={moisture} />
      </g>
      <text x="218" y="160" textAnchor="middle" fontSize="11" fontWeight="800" fill="#1d2b4f">P2: {angle === undefined ? "—" : `${Math.round(angle)}°`}</text>
      {moisture > 980 && <text x="130" y="22" textAnchor="middle" fontSize="13" fontWeight="800" fill="#3b9eff">Ngập nước rồi!</text>}
    </svg>
  );
}

function SoilPot({ moisture }: { moisture: number }) {
  const wet = clamp(moisture / 1023, 0, 1);
  return (
    <g>
      <polygon points="64,100 156,100 146,160 74,160" fill="#d9773f" />
      <rect x="60" y="94" width="100" height="12" rx="5" fill="#e8894f" />
      <rect x="70" y="106" width="80" height="14" fill={`hsl(28 50% ${48 - wet * 30}%)`} />
    </g>
  );
}

const SPEC_07: ProjectSpec = {
  demo: program(forever(barGraph(b("snaplab_analog_read_pin", { PIN: "P0" }), 1023))),
  controls: [{ kind: "action", label: "Nắng gắt làm khô đất", emoji: "☀️", run: (api) => {
    const moisture = typeof api.store.moisture === "number" ? api.store.moisture : 650;
    api.store.moisture = Math.max(0, moisture - 200);
  } }],
  tick: (s) => {
    const angle = servoAt(s, 0, "P2");
    const pouring = angle !== undefined && angle <= 20;
    s.store.moisture = clamp(n(s, "moisture", 650) + (pouring ? 15 : -6), 0, 1023);
  },
  inputs: (s) => ({ analog: { P0: Math.round(n(s, "moisture", 650)) } }),
  note: "Đất tự khô dần theo thời gian. Máy của con phải tự tưới khi đất khô.",
  tint: "bg-mint/15",
  scene: (s) => <PlantScene moisture={n(s, "moisture", 650)} angle={servoAt(s, 0, "P2")} />,
  judge: (s) => {
    const moisture = n(s, "moisture", 650);
    const angle = servoAt(s, 0, "P2");
    const pouring = angle !== undefined && angle <= 20;
    const upright = angle !== undefined && angle >= 60;
    const umbrella = s.boards[0].displayLog.some((e) => e.kind === "icon" && e.value === "UMBRELLA");
    if (pouring && !s.store.wasPouring) {
      if (moisture < 560 && umbrella) s.store.goodStarts = n(s, "goodStarts") + 1;
      else s.store.overwater = 1;
    }
    if (upright && s.store.wasPouring) s.store.stops = n(s, "stops") + 1;
    if (pouring) s.store.wasPouring = 1;
    else if (upright) delete s.store.wasPouring;
    let p = n(s, "p");
    if (p === 0 && n(s, "goodStarts") >= 1) p = 1;
    if (p === 1 && n(s, "stops") >= 1) p = 2;
    if (p === 2 && n(s, "goodStarts") >= 2) p = 3;
    s.store.p = p;
    return { ...steps(s, "plant_steps", PLANT, p), soil_p0: Math.round(moisture), servo_deg: angle ?? -1 };
  },
};

// ---- 8. States of matter -----------------------------------------------------------------------------------------------

const MATTER: Record<Pin, { icon: string; label: string; emoji: string; state: string }> = {
  P0: { icon: "CHESSBOARD", label: "Rất nóng", emoji: "🔥", state: "hơi nước" },
  P1: { icon: "UMBRELLA", label: "Ấm", emoji: "🌤️", state: "nước lỏng" },
  P2: { icon: "SQUARE", label: "Lạnh", emoji: "❄️", state: "nước đá" },
};
const PICTURE_OF: Record<string, string> = { SQUARE: "🧊", UMBRELLA: "💧", CHESSBOARD: "♨️" };

const SPEC_08: ProjectSpec = {
  demo: program(onPin("P0", showText("KHI")), onPin("P1", showText("LONG")), onPin("P2", showText("RAN"))),
  controls: [
    ...(["P0", "P1", "P2"] as const).map((pin) => ({ kind: "pin" as const, pin, label: `${MATTER[pin].emoji} ${MATTER[pin].label} (${pin})` })),
    { kind: "gesture", key: "SHAKE", label: "Lắc để làm nóng", emoji: "🫨" },
  ],
  note: "Chạm một miếng giấy bạc để đặt cốc nước vào môi trường đó, rồi quan sát.",
  tint: "bg-sky/15",
  scene: (s) => {
    const lastIcon = [...s.boards[0].displayLog].reverse().find((e) => e.kind === "icon" && String(e.value) in PICTURE_OF);
    const env = s.store.env as Pin | undefined;
    return (
      <div className="flex items-center gap-4" aria-live="polite">
        <span className="rounded-2xl bg-white px-3 py-1 text-sm font-extrabold">Môi trường: {env ? `${MATTER[env].emoji} ${MATTER[env].label}` : "chưa chọn"}</span>
        <span className="grid h-20 w-16 place-items-center rounded-b-2xl border-4 border-t-0 border-sky bg-white text-4xl" aria-label="Cốc nước">
          {lastIcon ? PICTURE_OF[String(lastIcon.value)] : "💧"}
        </span>
      </div>
    );
  },
  judge: (s) => {
    for (const pin of ["P0", "P1", "P2"] as const) {
      const c = s.presses[pin] ?? 0;
      if (c > n(s, `c_${pin}`)) {
        s.store[`c_${pin}`] = c;
        s.store.env = pin;
        s.store.envAt = s.elapsedMs;
      }
    }
    const env = s.store.env as Pin | undefined;
    if (env) {
      const want = MATTER[env].icon;
      const seen = s.boards[0].displayLog.filter((e) => e.t >= n(s, "envAt") && e.kind === "icon" && e.value === want).length;
      if (seen >= 3) s.store[`ok_${env}`] = 1;
    }
    const display = s.boards[0].display;
    return { matter_states: (["P0", "P1", "P2"] as const).filter((p) => s.store[`ok_${p}`]).length, icon: display.kind === "icon" ? String(display.value) : "" };
  },
};

// ---- 9. Milky monster by radio -----------------------------------------------------------------------------------------

function MonsterScene({ angle, gulps }: { angle: number | undefined; gulps: number }) {
  const open = angle === undefined ? 0 : clamp((180 - angle) / 180, 0, 1);
  const milk = clamp(1 - gulps / 6, 0, 1);
  return (
    <svg viewBox="0 0 260 150" className="w-full max-w-xs" role="img" aria-label={`Quái vật đã uống ${gulps} ngụm sữa`}>
      <rect x="40" y="20" width="110" height="120" rx="14" fill="#2fd6a0" />
      <circle cx="72" cy="50" r="11" fill="#fffaf0" />
      <circle cx="118" cy="50" r="11" fill="#fffaf0" />
      <circle cx="74" cy="52" r="5" fill="#1d2b4f" />
      <circle cx="120" cy="52" r="5" fill="#1d2b4f" />
      <rect x="58" y="78" width="74" height="8" rx="4" fill="#1d2b4f" />
      <motion.rect x="60" y="86" width="70" rx="6" fill="#5b1a1a" animate={{ height: open * 40 }} transition={{ duration: 0.3 }} />
      <rect x="186" y="40" width="44" height="80" rx="6" fill="#ffffff" stroke="#9aa4b5" strokeWidth="3" />
      <motion.rect x="189" width="38" rx="4" fill="#fffaf0" stroke="#e6ecf5" animate={{ y: 117 - milk * 74, height: milk * 74 }} transition={{ duration: 0.4 }} />
      <text x="208" y="138" textAnchor="middle" fontSize="11" fontWeight="800" fill="#1d2b4f">Sữa</text>
    </svg>
  );
}

const monsterGulps = (s: ProjectState) => {
  const board = s.boards[1];
  if (!board) return 0;
  const sends = s.radioLog.filter((r) => r.from === 0).map((r) => r.t);
  return servoCycles(board.servoLog, "P0", 20, 160, 250).filter((t) => sends.some((sent) => t >= sent && t - sent <= 1500)).length;
};

const SPEC_09: ProjectSpec = {
  demo: program(onStart(showText("calibrate")), onButton("A", servo("P0", 180), showNumber(180)), onButton("B", servo("P0", 0), showNumber(0))),
  twoBoards: { labels: ["micro:bit của con", "micro:bit trên quái vật"] },
  controls: [{ kind: "button", key: "A" }, { kind: "button", key: "B" }],
  note: "Hai micro:bit chạy cùng một chương trình. Các nút bấm là của micro:bit thứ nhất; servo quái vật nối vào micro:bit thứ hai.",
  tint: "bg-mint/10",
  scene: (s) => <MonsterScene angle={servoAt(s, 1, "P0")} gulps={monsterGulps(s)} />,
  judge: (s) => ({ monster_gulps: monsterGulps(s), servo_deg: servoAt(s, 1, "P0") ?? -1, radio_sent: s.radioLog.filter((r) => r.from === 0).length }),
};

// ---- 10. Octobot -------------------------------------------------------------------------------------------------------

const OCTO = ["OCTO_FORWARD", "OCTO_BACKWARD", "OCTO_DANCE"];

function OctobotScene({ rotation, speed }: { rotation: number; speed: number }) {
  return (
    <svg viewBox="0 0 220 170" className="w-full max-w-[240px]" role="img" aria-label={speed === 0 ? "Bạch tuộc đứng yên" : speed > 0 ? "Xúc tu quay thuận" : "Xúc tu quay ngược"}>
      <motion.g style={{ originX: "110px", originY: "100px" }} animate={{ rotate: rotation }} transition={{ duration: 0.1, ease: "linear" }}>
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d="M110 100 q 14 30 0 62" stroke="#a259ff" strokeWidth="10" strokeLinecap="round" fill="none" transform={`rotate(${i * 45} 110 100)`} />
        ))}
      </motion.g>
      <ellipse cx="110" cy="76" rx="48" ry="44" fill="#c084fc" />
      <circle cx="92" cy="72" r="8" fill="#fffaf0" />
      <circle cx="128" cy="72" r="8" fill="#fffaf0" />
      <circle cx="93" cy="74" r="4" fill="#1d2b4f" />
      <circle cx="129" cy="74" r="4" fill="#1d2b4f" />
      <text x="110" y="18" textAnchor="middle" fontSize="12" fontWeight="800" fill="#1d2b4f">Servo P1: {speed > 0 ? "+" : ""}{speed}</text>
    </svg>
  );
}

const SPEC_10: ProjectSpec = {
  demo: program(forever(
    b("controls_whileUntil", { MODE: "WHILE" }, {
      BOOL: { block: b("snaplab_button_is_pressed", { BTN: "A" }) },
      DO: { block: b("snaplab_servo_run_pin", { PIN: "P1" }, { SPEED: num(100) }) },
    }),
    b("snaplab_servo_stop_pin", { PIN: "P1" }),
  )),
  controls: [
    { kind: "button", key: "A", hold: true },
    { kind: "button", key: "B", hold: true },
    { kind: "logo", toggle: true },
    {
      kind: "action", label: "Vỗ tay thật to", emoji: "👏",
      run: (api) => {
        api.setValue("sound", 220);
        api.later(1200, () => api.setValue("sound", 20));
      },
    },
  ],
  sliders: [{ key: "sound", label: "Tiếng ồn quanh micro:bit", min: 0, max: 255, init: 20 }],
  tick: (s) => {
    s.store.rot = (n(s, "rot") + (s.boards[0].servoSpeed.P1 ?? 0) * 0.6) % 3600;
  },
  note: "Nhấn và giữ nút A hoặc B. Muốn bạch tuộc múa: đặt tay lên logo rồi vỗ tay.",
  tint: "bg-grape/15",
  scene: (s) => <OctobotScene rotation={n(s, "rot")} speed={s.boards[0].servoSpeed.P1 ?? 0} />,
  judge: (s) => {
    const speed = s.boards[0].servoSpeed.P1 ?? 0;
    const { A, B: heldB, logo } = s.held;
    const sound = s.values.sound ?? 0;
    if (A && speed > 0) s.store.fwd = 1;
    if (heldB && speed < 0) s.store.back = 1;
    if (!A && !heldB && speed === 0) {
      if (s.store.fwd) s.store.fwdOk = 1;
      if (s.store.back) s.store.backOk = 1;
    }
    if (logo && sound > 128 && typeof s.store.danceAt !== "number") s.store.danceAt = s.elapsedMs;
    if (typeof s.store.danceAt === "number" && !A && !heldB) {
      if (holdFor(s, "spinFrom", speed > 0, 3000)) s.store.spunLong = 1;
      if (s.store.spunLong && speed < 0) s.store.danceOk = 1;
    }
    let p = n(s, "p");
    if (p === 0 && s.store.fwdOk) p = 1;
    if (p === 1 && s.store.backOk) p = 2;
    if (p === 2 && s.store.danceOk) p = 3;
    s.store.p = p;
    return { ...steps(s, "octobot_steps", OCTO, p), servo_speed: speed, sound };
  },
};

// ---- 11. Robot unicorn -------------------------------------------------------------------------------------------------

function UnicornScene({ s }: { s: ProjectState }) {
  const x = n(s, "x", 160);
  const y = n(s, "y", 110);
  const heading = n(s, "h", -90);
  const wheels = s.boards[1]?.servoSpeed ?? {};
  return (
    <div className="flex flex-col items-center gap-1">
      <svg viewBox="0 0 320 220" className="w-full max-w-md rounded-2xl bg-[#fff3d6]" role="img" aria-label="Sân chơi của kỳ lân">
        <rect x="4" y="4" width="312" height="212" rx="16" fill="none" stroke="#ffc83d" strokeWidth="6" />
        <motion.g animate={{ x, y, rotate: heading + 90 }} transition={{ duration: 0.1, ease: "linear" }}>
          <circle r="18" fill="#ffffff" stroke="#c084fc" strokeWidth="3" />
          <text y="9" textAnchor="middle" fontSize="24" aria-hidden>🦄</text>
          <polygon points="0,-26 -6,-16 6,-16" fill="#ff5a5f" />
        </motion.g>
      </svg>
      <p className="text-sm font-extrabold text-ink-soft">Bánh trái P0: {wheels.P0 ?? 0} · bánh phải P1: {wheels.P1 ?? 0}</p>
    </div>
  );
}

const SPEC_11: ProjectSpec = {
  demo: program(
    onStart(b("snaplab_radio_set_group", { GROUP: 1 })),
    onGesture("LOGO_DOWN", b("snaplab_radio_send_number", {}, { VALUE: num(0) }), leds("..#.. .###. #.#.# ..#.. ..#..")),
    onGesture("TILT_LEFT", b("snaplab_radio_send_number", {}, { VALUE: num(3) }), leds("..#.. .#... ##### .#... ..#..")),
  ),
  twoBoards: { labels: ["Tay cầm", "micro:bit trên kỳ lân"] },
  controls: [
    { kind: "gesture", key: "LOGO_DOWN", label: "Cúi về trước", emoji: "⬆️" },
    { kind: "gesture", key: "TILT_LEFT", label: "Nghiêng trái", emoji: "⬅️" },
    { kind: "gesture", key: "TILT_RIGHT", label: "Nghiêng phải", emoji: "➡️" },
    { kind: "gesture", key: "SHAKE", label: "Lắc", emoji: "🫨" },
    { kind: "button", key: "AB" },
  ],
  tick: (s) => {
    const wheels = s.boards[1]?.servoSpeed ?? {};
    const left = (wheels.P0 ?? 0) / 100;
    const right = (wheels.P1 ?? 0) / 100;
    // A faster left wheel turns the robot to the right (clockwise on screen).
    const h = n(s, "h", -90) + (left - right) * 9;
    const v = ((left + right) / 2) * 6;
    s.store.h = h;
    s.store.x = clamp(n(s, "x", 160) + v * Math.cos((h * Math.PI) / 180), 22, 298);
    s.store.y = clamp(n(s, "y", 110) + v * Math.sin((h * Math.PI) / 180), 22, 198);
  },
  note: "Các cử chỉ là của micro:bit tay cầm. Kỳ lân chỉ nghe radio.",
  tint: "bg-grape/10",
  listenMs: 15000,
  scene: (s) => <UnicornScene s={s} />,
  judge: (s) => {
    const robot = s.boards[1];
    const left = robot?.servoSpeed.P0 ?? 0;
    const right = robot?.servoSpeed.P1 ?? 0;
    if ((robot?.heard ?? 0) > 0) {
      let move = "";
      if (left > 20 && right > 20 && Math.abs(left - right) < 30) move = "FORWARD";
      else if (left < -20 && right < -20) move = "BACKWARD";
      else if (right - left >= 30) move = "LEFT";
      else if (left - right >= 30) move = "RIGHT";
      else if (left === 0 && right === 0 && s.store.moved) move = "STOP";
      if (move && move !== "STOP") s.store.moved = 1;
      if (move) s.store[`move_${move}`] = 1;
    }
    const moves = ["FORWARD", "LEFT", "RIGHT", "STOP"].filter((m) => s.store[`move_${m}`]).length;
    return { unicorn_moves: moves, wheel_left: left, wheel_right: right };
  },
};

// ---- 12. AI sports trainer ---------------------------------------------------------------------------------------------

const ML_LABEL: Record<string, { label: string; emoji: string }> = {
  TOSS: { label: "Ném bóng", emoji: "🏀" },
  KICK: { label: "Đá bóng", emoji: "⚽" },
  STILL: { label: "Đứng yên", emoji: "🧍" },
};

function TrainerScene({ s }: { s: ProjectState }) {
  const moving = typeof s.store.mlMoving === "string" && s.store.mlMoving ? s.store.mlMoving : null;
  const last = typeof s.store.mlLast === "string" ? s.store.mlLast : null;
  const score = s.boards[1]?.lastNumber;
  return (
    <div className="flex flex-wrap items-center justify-center gap-4" aria-live="polite">
      <motion.span
        key={moving ?? "rest"}
        className="text-5xl"
        animate={moving ? { rotate: [0, -20, 25, 0], y: [0, -10, 0] } : undefined}
        transition={{ duration: 0.6 }}
        aria-hidden
      >
        {moving ? ML_LABEL[moving]?.emoji : "🏃"}
      </motion.span>
      <span className="rounded-2xl bg-white px-3 py-2 text-sm font-extrabold">
        {moving ? "AI đang xem động tác…" : last ? `AI nhận ra: ${ML_LABEL[last]?.label ?? last}` : "AI đã được huấn luyện sẵn"}
      </span>
      <span className="rounded-2xl bg-ink px-4 py-2 text-lg font-extrabold text-white tabular-nums">Bảng điểm: {score ?? "—"}</span>
    </div>
  );
}

const SPEC_12: ProjectSpec = {
  demo: program(
    onStart(b("snaplab_radio_set_group", { GROUP: 1 })),
    b("snaplab_on_ml_start", { ACTION: "TOSS" }, body(b("snaplab_show_icon", { ICON: "STICK_FIGURE" }), b("snaplab_radio_send_number", {}, { VALUE: num(1) }))),
  ),
  twoBoards: { labels: ["micro:bit đeo tay", "Bảng điểm"] },
  controls: (["TOSS", "KICK", "STILL"] as const).map((action) => ({ kind: "ml" as const, action, label: ML_LABEL[action].label, emoji: ML_LABEL[action].emoji })),
  note: "Bấm một động tác: micro:bit đeo tay đo chuyển động, AI đoán xem đó là động tác gì.",
  tint: "bg-coral/10",
  listenMs: 12000,
  scene: (s) => <TrainerScene s={s} />,
  judge: (s) => {
    const toss = n(s, "ml_TOSS");
    const kick = n(s, "ml_KICK");
    const moves = toss + kick;
    const score = s.boards[1]?.lastNumber ?? null;
    return { trainer_count: toss > 0 && kick > 0 && score === moves ? moves : 0, moves, score: score ?? -1 };
  },
};

// ---------------------------------------------------------------------------------------------------------------------

const make = (spec: ProjectSpec) => {
  const Sim = (props: ProjectSimProps) => <ProjectSim spec={spec} {...props} />;
  return Sim;
};

export const PROJECT_SPECS: Record<string, ProjectSpec> = {
  "project-01": SPEC_01,
  "project-02": SPEC_02,
  "project-03": SPEC_03,
  "project-04": SPEC_04,
  "project-05": SPEC_05,
  "project-06": SPEC_06,
  "project-07": SPEC_07,
  "project-08": SPEC_08,
  "project-09": SPEC_09,
  "project-10": SPEC_10,
  "project-11": SPEC_11,
  "project-12": SPEC_12,
};

export const PROJECT_SIMS: Record<string, ComponentType<ProjectSimProps>> = Object.fromEntries(
  Object.entries(PROJECT_SPECS).map(([id, spec]) => [id, make(spec)]),
);
