"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useSimTelemetry } from "@/hooks/use-sim-telemetry";
import type { SimTelemetry } from "@/lib/lesson";
import { cn } from "@/lib/utils";
import type { CourseSimProps } from "./CourseSim";

/**
 * A tiny "teach the micro:bit to recognise gestures" lab for the AI lessons (22, 24, 31).
 * A gesture is a point (how hard, how fast) on a 0-100 plane; the model is a nearest-centroid classifier.
 * Pure data: nothing here needs a program, the student interacts with the lab directly.
 */

type Gesture = 0 | 1 | 2;
type Point = [number, number];
const GESTURES: { id: Gesture; label: string; emoji: string }[] = [
  { id: 0, label: "Đứng yên", emoji: "🧍" },
  { id: 1, label: "Vẫy tay", emoji: "👋" },
  { id: 2, label: "Lắc mạnh", emoji: "🫨" },
];
const NOISE = 8;
const TEST_PER_GESTURE = 20;
const COLORS = ["#4aa8ff", "#ffc83d", "#ff6b5b"];

const CENTERS_A: Point[] = [[10, 10], [50, 40], [85, 85]];
const CENTERS_B: Point[] = [[10, 10], [70, 70], [95, 95]];

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleAround(rand: () => number, c: Point, noise = NOISE): Point {
  const g = () => (rand() + rand() + rand() - 1.5) * 2 * noise;
  return [Math.max(0, Math.min(100, c[0] + g())), Math.max(0, Math.min(100, c[1] + g()))];
}

function testSet(centers: Point[], seed: number): { p: Point; y: Gesture }[] {
  const rand = mulberry32(seed);
  const out: { p: Point; y: Gesture }[] = [];
  for (let i = 0; i < TEST_PER_GESTURE; i++) for (const g of GESTURES) out.push({ p: sampleAround(rand, centers[g.id]), y: g.id });
  return out;
}

const TEST_A = testSet(CENTERS_A, 11);
const TEST_B = testSet(CENTERS_B, 23);

type Model = Point[];

function predict(model: Model, p: Point): Gesture {
  let best: Gesture = 0;
  let bestD = Infinity;
  for (const g of GESTURES) {
    const d = (model[g.id][0] - p[0]) ** 2 + (model[g.id][1] - p[1]) ** 2;
    if (d < bestD) { bestD = d; best = g.id; }
  }
  return best;
}

function accuracy(model: Model, set: { p: Point; y: Gesture }[]): number {
  const ok = set.filter((s) => predict(model, s.p) === s.y).length;
  return Math.round((ok / set.length) * 100);
}

/** Mean of every gesture's samples, or null when a gesture has none yet. */
function train(samples: { p: Point; y: Gesture }[], prior?: { model: Model; weight: number }): Model | null {
  const model: Point[] = [];
  for (const g of GESTURES) {
    const mine = samples.filter((s) => s.y === g.id);
    const w = prior?.weight ?? 0;
    const n = mine.length + w;
    if (n === 0) return null;
    const sx = mine.reduce((a, s) => a + s.p[0], 0) + (prior ? prior.model[g.id][0] * w : 0);
    const sy = mine.reduce((a, s) => a + s.p[1], 0) + (prior ? prior.model[g.id][1] * w : 0);
    model.push([sx / n, sy / n]);
  }
  return model;
}

function Plane({ samples, model, tests }: { samples: { p: Point; y: Gesture }[]; model: Model | null; tests?: { p: Point; y: Gesture; ok: boolean }[] }) {
  return (
    <svg viewBox="0 0 100 100" className="h-56 w-56 rounded-2xl border-2 border-ink/10 bg-white" role="img" aria-label="Bản đồ cử chỉ">
      <text x="50" y="98" fontSize="5" textAnchor="middle" fill="#666">mạnh →</text>
      <text x="4" y="50" fontSize="5" fill="#666" transform="rotate(-90 4 50)" textAnchor="middle">nhanh →</text>
      {samples.map((s, i) => <circle key={i} cx={s.p[0]} cy={100 - s.p[1]} r="2" fill={COLORS[s.y]} opacity="0.85" />)}
      {tests?.map((t, i) => <circle key={`t${i}`} cx={t.p[0]} cy={100 - t.p[1]} r="2.4" fill="none" stroke={t.ok ? "#22a06b" : "#e0312b"} strokeWidth="1" />)}
      {model?.map((m, i) => <rect key={`m${i}`} x={m[0] - 2.5} y={100 - m[1] - 2.5} width="5" height="5" fill={COLORS[i]} stroke="#222" strokeWidth="1" />)}
    </svg>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col gap-3 rounded-2xl border-2 border-ink/10 bg-sky/10 p-5">{children}</div>;
}

const pct = (n: number) => `${n}%`;

/** Lesson 22: collect labelled samples, train, then test. */
export function Course22Sim({ onTelemetry, onRunStart }: CourseSimProps) {
  const rand = useRef(mulberry32(5));
  const [samples, setSamples] = useState<{ p: Point; y: Gesture }[]>([]);
  const [model, setModel] = useState<Model | null>(null);
  const [trainedWith, setTrainedWith] = useState(0);
  const [touched, setTouched] = useState(false);

  const counts = GESTURES.map((g) => samples.filter((s) => s.y === g.id).length);
  const minCount = Math.min(...counts);
  const acc = model ? accuracy(model, TEST_A) : 0;
  const ready = model !== null && trainedWith >= 5 && acc >= 80;

  const add = (g: Gesture) => {
    if (!touched) { setTouched(true); onRunStart?.(); }
    setSamples((s) => [...s, { p: sampleAround(rand.current, CENTERS_A[g]), y: g }]);
  };
  const doTrain = () => {
    setTouched(true);
    const m = train(samples);
    if (!m) return;
    setModel(m);
    setTrainedWith(minCount);
  };
  const reset = () => { setSamples([]); setModel(null); setTrainedWith(0); };

  useSimTelemetry(touched, (): SimTelemetry => ({ ml_model_ready: ready ? 1 : 0, ml_accuracy: acc, ml_min_samples: minCount }), onTelemetry);

  return (
    <Frame>
      <div className="flex flex-wrap items-start justify-center gap-4">
        <Plane samples={samples} model={model} />
        <div className="flex flex-col gap-2">
          {GESTURES.map((g) => (
            <Button key={g.id} variant="soft" size="lg" onClick={() => add(g.id)}>
              {g.emoji} Thu mẫu “{g.label}” <span className="ml-2 rounded-2xl bg-white px-2 tabular-nums">{counts[g.id]}</span>
            </Button>
          ))}
          <Button variant="cta" size="lg" onClick={doTrain} disabled={minCount === 0}>Huấn luyện</Button>
          <Button variant="soft" onClick={reset}>Làm lại</Button>
        </div>
      </div>
      <p className={cn("rounded-2xl bg-white px-4 py-2 text-center font-extrabold", model && (acc >= 80 ? "text-green-700" : "text-coral"))}>
        {model ? `Kiểm thử với 60 mẫu mới: đoán đúng ${pct(acc)}` : "Thu mẫu rồi bấm Huấn luyện để xem mô hình đoán đúng bao nhiêu."}
      </p>
    </Frame>
  );
}

/** Lesson 24: a model trained on one person is tested on a second person. */
export function Course24Sim({ onTelemetry, onRunStart }: CourseSimProps) {
  const rand = useRef(mulberry32(9));
  const [samplesB, setSamplesB] = useState<{ p: Point; y: Gesture }[]>([]);
  const [model, setModel] = useState<Model>(CENTERS_A);
  const [touched, setTouched] = useState(false);

  const accA = accuracy(model, TEST_A);
  const accB = accuracy(model, TEST_B);
  const counts = GESTURES.map((g) => samplesB.filter((s) => s.y === g.id).length);

  const add = (g: Gesture) => {
    if (!touched) { setTouched(true); onRunStart?.(); }
    setSamplesB((s) => [...s, { p: sampleAround(rand.current, CENTERS_B[g]), y: g }]);
  };
  const retrain = () => {
    setTouched(true);
    // The old data from person A counts as 10 samples per gesture.
    const m = train(samplesB, { model: CENTERS_A, weight: 10 });
    if (m) setModel(m);
  };
  const reset = () => { setSamplesB([]); setModel(CENTERS_A); };

  useSimTelemetry(touched, (): SimTelemetry => ({ ml_fair_accuracy: Math.min(accA, accB), ml_acc_a: accA, ml_acc_b: accB }), onTelemetry);

  return (
    <Frame>
      <div className="flex flex-wrap items-start justify-center gap-4">
        <Plane samples={samplesB} model={model} />
        <div className="flex flex-col gap-2">
          <p className="rounded-2xl bg-white px-3 py-2 text-sm font-bold">Mô hình đang đoán đúng bạn A: {pct(accA)}, bạn B: {pct(accB)}</p>
          {GESTURES.map((g) => (
            <Button key={g.id} variant="soft" size="lg" onClick={() => add(g.id)}>
              {g.emoji} Mẫu của bạn B: {g.label} <span className="ml-2 rounded-2xl bg-white px-2 tabular-nums">{counts[g.id]}</span>
            </Button>
          ))}
          <Button variant="cta" size="lg" onClick={retrain} disabled={samplesB.length === 0}>Huấn luyện lại</Button>
          <Button variant="soft" onClick={reset}>Làm lại</Button>
        </div>
      </div>
    </Frame>
  );
}

/** Lesson 31: test a lopsided model, then find the gesture it gets wrong the most. */
const WEAK_MODEL: Model = [[10, 10], [70, 60], [80, 80]];
const WEAK_CENTERS: Point[] = [[10, 10], [35, 30], [85, 85]];
const WEAKEST: Gesture = 1;

export function Course31Sim({ onTelemetry, onRunStart }: CourseSimProps) {
  const rand = useRef(mulberry32(31));
  const [tests, setTests] = useState<{ p: Point; y: Gesture; ok: boolean }[]>([]);
  const [pick, setPick] = useState<Gesture | null>(null);

  const run = (n: number) => {
    if (tests.length === 0) onRunStart?.();
    const next = [...tests];
    for (let i = 0; i < n; i++) {
      const y = (next.length % 3) as Gesture;
      const p = sampleAround(rand.current, WEAK_CENTERS[y]);
      next.push({ p, y, ok: predict(WEAK_MODEL, p) === y });
    }
    setTests(next);
  };

  const enough = tests.length >= 20;
  const ok = enough && pick === WEAKEST;
  useSimTelemetry(tests.length > 0, (): SimTelemetry => ({ weakest_ok: ok ? 1 : 0, ml_tests: tests.length }), onTelemetry);

  return (
    <Frame>
      <div className="flex flex-wrap items-start justify-center gap-4">
        <Plane samples={[]} model={WEAK_MODEL} tests={tests} />
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-3 gap-2 text-center text-sm font-bold">
            {GESTURES.map((g) => {
              const mine = tests.filter((t) => t.y === g.id);
              return (
                <div key={g.id} className="rounded-2xl bg-white p-2">
                  <div>{g.emoji} {g.label}</div>
                  <div className="tabular-nums">{mine.filter((t) => t.ok).length}/{mine.length} đúng</div>
                </div>
              );
            })}
          </div>
          <div className="flex gap-2">
            <Button variant="cta" onClick={() => run(1)}>Thử 1 lần</Button>
            <Button variant="soft" onClick={() => run(10)}>Thử 10 lần</Button>
          </div>
          <p className="text-sm font-bold text-ink-soft">Đã thử {tests.length} lần{enough ? "" : " (cần ít nhất 20)"}.</p>
          <p className="text-sm font-extrabold">Cử chỉ nào mô hình nhận sai nhiều nhất?</p>
          <div className="flex flex-wrap gap-2">
            {GESTURES.map((g) => (
              <Button key={g.id} variant="soft" className={cn(pick === g.id && "ring-2 ring-ink")} disabled={!enough} onClick={() => setPick(g.id)}>
                {g.emoji} {g.label}
              </Button>
            ))}
          </div>
          {pick !== null && !ok && <p className="rounded-2xl bg-white px-3 py-2 text-sm font-bold">Hãy so sánh số lần đúng của từng cử chỉ trong bảng. Cử chỉ nào có tỉ lệ đúng thấp nhất?</p>}
          {ok && <p className="rounded-2xl bg-white px-3 py-2 text-sm font-bold text-green-700">Đúng rồi, bạn đã tìm ra điểm yếu của mô hình!</p>}
        </div>
      </div>
    </Frame>
  );
}
