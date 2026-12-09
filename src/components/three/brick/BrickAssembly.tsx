"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { loadLDrawModel } from "@/lib/assembly/load-ldraw";
import { anchorNameVi, partNameVi } from "@/lib/assembly/part-names";
import { DROP_CM, LDU_CM, anchorPose, parseAssemblySteps, stepOfBuildingStep, type AssemblySteps } from "@/lib/assembly/steps";
import { Servo, Sonar, SuperbitBoard, Wire } from "@/components/three/electronics/Electronics";

interface Props {
  /** URL of the packed .mpd, e.g. "/models/lesson-05.mpd". */
  model: string;
  /** URL of its steps.json. */
  steps: string;
  initialStep?: number;
  onStepChange?: (step: number) => void;
}

interface Loaded {
  group: THREE.Group;
  info: AssemblySteps;
}

function useAssembly(modelUrl: string, stepsUrl: string): { data: Loaded | null; error: string | null } {
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    (async () => {
      const [mpd, json] = await Promise.all([
        fetch(modelUrl).then((r) => (r.ok ? r.text() : Promise.reject(new Error(`${modelUrl}: ${r.status}`)))),
        fetch(stepsUrl).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${stepsUrl}: ${r.status}`)))),
      ]);
      const info = parseAssemblySteps(json);
      const group = await loadLDrawModel(mpd);
      if (alive) setData({ group, info });
    })().catch((e: unknown) => alive && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      alive = false;
    };
  }, [modelUrl, stepsUrl]);
  return { data, error };
}

/** The part is shown from its step on; the ones of the current step fall in. Progress lives on userData, not in React state. */
function approach(p: number, shown: boolean, delta: number) {
  const target = shown ? 1 : 0;
  return p + (target - p) * (1 - Math.exp(-delta * 8));
}

function Model({ data, current, replay }: { data: Loaded; current: number; replay: number }) {
  const { group, info } = data;
  const stateRef = useRef({ current, replay });
  stateRef.current = { current, replay };
  const lastReplay = useRef(replay);
  const electronicRefs = useRef<Record<string, THREE.Group | null>>({});
  const wireRef = useRef<THREE.Group>(null);

  const children = useMemo(
    () =>
      group.children.map((child) => {
        child.userData.baseY = child.position.y;
        child.userData.p = 0;
        return { child, step: stepOfBuildingStep(child.userData.buildingStep) };
      }),
    [group],
  );
  const anchors = useMemo(() => info.steps.flatMap((s) => s.anchors.map((a) => ({ ...a, step: s.step, pose: anchorPose(a) }))), [info]);

  useEffect(
    () => () => {
      group.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose?.();
      });
    },
    [group],
  );

  useFrame((_, delta) => {
    const { current: cur, replay: rep } = stateRef.current;
    const reset = rep !== lastReplay.current;
    lastReplay.current = rep;
    for (const { child, step } of children) {
      if (reset && step === cur) child.userData.p = 0;
      const p = approach(child.userData.p as number, step <= cur, delta);
      child.userData.p = p;
      // LDraw: -Y is up, so a part above its place has a smaller y.
      child.position.y = (child.userData.baseY as number) - (1 - p) * (DROP_CM / LDU_CM);
      child.visible = p > 0.02;
    }
    for (const a of anchors) {
      const g = electronicRefs.current[a.name];
      if (!g) continue;
      if (reset && a.step === cur) g.userData.p = 0;
      const p = approach((g.userData.p as number) ?? 0, a.step <= cur, delta);
      g.userData.p = p;
      g.position.y = a.pose.position[1] + (1 - p) * DROP_CM;
      g.visible = p > 0.02;
    }
    if (wireRef.current) wireRef.current.visible = cur >= info.stepCount;
  });

  const byName = (name: string) => anchors.find((a) => a.name === name);
  const wires = useMemo(() => {
    const board = byName("board");
    const sonar = byName("sonar");
    const servo = byName("servo1");
    if (!board || !sonar || !servo) return [];
    const v = (a: typeof board, dy: number) => new THREE.Vector3(a.pose.position[0], a.pose.position[1] + dy, a.pose.position[2]);
    const arc = (from: THREE.Vector3, to: THREE.Vector3, lift: number) => [from, from.clone().lerp(to, 0.5).add(new THREE.Vector3(0, lift, 0)), to];
    return [
      { color: "#c91a09", points: arc(v(board, 0.9), v(sonar, 0.6), 2.5) },
      { color: "#f2cd37", points: arc(v(board, 0.9), v(servo, 0.8), 3) },
      { color: "#1b2a34", points: arc(v(board, 0.9), v(sonar, 1.4), 3.4) },
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchors]);

  return (
    <group position={[0, 0.02, 0]}>
      {/* Half a turn about Z: LDraw's -Y (up) becomes +Y and its front (+Z) still faces the viewer. */}
      <group scale={LDU_CM} rotation={[0, 0, Math.PI]}>
        <primitive object={group} />
      </group>
      {anchors.map((a) => {
        const m = new THREE.Matrix4().set(
          a.pose.rotation[0], a.pose.rotation[1], a.pose.rotation[2], 0,
          a.pose.rotation[3], a.pose.rotation[4], a.pose.rotation[5], 0,
          a.pose.rotation[6], a.pose.rotation[7], a.pose.rotation[8], 0,
          0, 0, 0, 1,
        );
        const q = new THREE.Quaternion().setFromRotationMatrix(m);
        return (
          <group
            key={a.name}
            ref={(g) => {
              electronicRefs.current[a.name] = g;
            }}
            position={a.pose.position}
            quaternion={q}
            visible={false}
          >
            {a.name === "sonar" ? <Sonar /> : a.name.startsWith("servo") ? <Servo /> : <SuperbitBoard />}
          </group>
        );
      })}
      <group ref={wireRef} visible={false}>
        {wires.map((w) => (
          <Wire key={w.color} color={w.color} points={w.points} />
        ))}
      </group>
    </group>
  );
}

export function BrickAssembly({ model, steps, initialStep = 1, onStepChange }: Props) {
  const { data, error } = useAssembly(model, steps);
  const count = data?.info.stepCount ?? 4;
  const [step, setStepState] = useState(Math.max(1, initialStep));
  const [replay, setReplay] = useState(0);
  const setStep = (next: number) => {
    const clamped = Math.min(count, Math.max(1, next));
    setStepState(clamped);
    onStepChange?.(clamped);
  };
  const info = data?.info.steps[step - 1];

  if (error) {
    return <p role="alert" className="rounded-2xl bg-coral/20 p-4 font-bold">Chưa tải được mô hình 3D. Con thử tải lại trang nhé!</p>;
  }

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="relative min-h-[260px] flex-1 overflow-hidden rounded-2xl bg-gradient-to-b from-sky/20 to-cream">
        <Canvas dpr={[1, 2]} camera={{ position: [-15, 10, 19], fov: 40 }}>
          <ambientLight intensity={0.8} />
          <directionalLight position={[-6, 12, 8]} intensity={1.3} />
          <hemisphereLight args={["white", "tan", 0.8]} />
          {data && <Model data={data} current={step} replay={replay} />}
          <ContactShadows position={[0, 0, 0]} opacity={0.35} scale={30} blur={2.5} far={6} />
          <OrbitControls target={[-6, 2.5, 0]} enablePan={false} enableDamping minDistance={12} maxDistance={45} maxPolarAngle={Math.PI / 2 - 0.05} />
        </Canvas>
        {!data && <p className="absolute inset-0 grid place-items-center font-bold text-ink-soft">Đang tải mô hình 3D…</p>}
        <p className="pointer-events-none absolute bottom-2 left-3 text-xs font-bold text-ink/60">Kéo để xoay 360° · Cuộn để phóng to</p>
      </div>

      {info && (
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 350, damping: 28 }}
          className="rounded-2xl bg-sun/20 p-3"
          aria-live="polite"
        >
          <p className="font-extrabold">Bước {step}/{count}</p>
          {info.textVi && <p className="text-sm text-ink/80">{info.textVi}</p>}
          <p className="mt-1 text-xs font-bold text-ink/70">
            {[...info.parts.map((p) => `${p.qty}× ${partNameVi(p.part)}`), ...info.anchors.map((a) => anchorNameVi(a.name))].join(" · ")}
          </p>
        </motion.div>
      )}

      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon" onClick={() => setStep(step - 1)} disabled={step === 1} aria-label="Bước trước">
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <div className="flex flex-1 justify-center gap-2">
          {Array.from({ length: count }, (_, i) => (
            <button
              key={i}
              onClick={() => setStep(i + 1)}
              aria-label={`Bước ${i + 1}`}
              aria-current={step === i + 1}
              className={cn(
                "h-10 w-10 cursor-pointer rounded-2xl text-sm font-extrabold transition-colors",
                step === i + 1 ? "bg-sky text-white" : i + 1 < step ? "bg-mint/40" : "bg-ink/5 hover:bg-ink/10",
              )}
            >
              {i + 1}
            </button>
          ))}
        </div>
        <Button variant="outline" size="icon" onClick={() => setReplay((r) => r + 1)} aria-label="Xem lại bước này">
          <RotateCcw className="h-5 w-5" />
        </Button>
        <Button size="icon" onClick={() => setStep(step + 1)} disabled={step === count} aria-label="Bước tiếp theo">
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}
