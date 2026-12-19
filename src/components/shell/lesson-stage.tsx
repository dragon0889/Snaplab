"use client";

import type { Flasher } from "@/components/hardware/flash-panel";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import { ViewportChrome } from "@/components/ui/viewport-chrome";
import type { LessonConfig, SimulationType } from "@/lib/lessons-data/curriculum";
import type { BlocklySummary, SimOutcome, SimTelemetry, WorkspaceTab } from "@/lib/lesson";
import { MatterSimulation } from "@/components/simulations/MatterSimulation";
import { TrafficLightSim } from "@/components/simulations/TrafficLightSim";
import { ThereminWaveSim } from "@/components/simulations/ThereminWaveSim";
import { TempAlarmSim } from "@/components/simulations/TempAlarmSim";
import { SonarSim } from "@/components/simulations/SonarSim";
import { TrashLidSim } from "@/components/simulations/TrashLidSim";
import { FanWindSim } from "@/components/simulations/FanWindSim";
import { GearCurtainSim } from "@/components/simulations/GearCurtainSim";
import { Lesson10Sim } from "@/components/simulations/Lesson10Sim";
import { Lesson11Sim } from "@/components/simulations/Lesson11Sim";
import { Lesson12Sim } from "@/components/simulations/Lesson12Sim";
import { Lesson14Sim } from "@/components/simulations/Lesson14Sim";
import { Lesson15Sim } from "@/components/simulations/Lesson15Sim";
import { Lesson16Sim } from "@/components/simulations/Lesson16Sim";
import { Lesson17Sim } from "@/components/simulations/Lesson17Sim";
import { Lesson18Sim } from "@/components/simulations/Lesson18Sim";
import { Lesson19Sim } from "@/components/simulations/Lesson19Sim";
import { Lesson21Sim } from "@/components/simulations/Lesson21Sim";
import { Lesson22Sim } from "@/components/simulations/Lesson22Sim";
import { Lesson23Sim } from "@/components/simulations/Lesson23Sim";
import { Lesson24Sim } from "@/components/simulations/Lesson24Sim";
import { Lesson25Sim } from "@/components/simulations/Lesson25Sim";
import { Lesson26Sim } from "@/components/simulations/Lesson26Sim";
import { Lesson27Sim } from "@/components/simulations/Lesson27Sim";
import { Lesson28Sim } from "@/components/simulations/Lesson28Sim";
import { Lesson29Sim } from "@/components/simulations/Lesson29Sim";
import { Lesson30Sim } from "@/components/simulations/Lesson30Sim";
import { Lesson31Sim } from "@/components/simulations/Lesson31Sim";
import { Lesson32Sim } from "@/components/simulations/Lesson32Sim";
import { Lesson33Sim } from "@/components/simulations/Lesson33Sim";
import { Lesson34Sim } from "@/components/simulations/Lesson34Sim";
import { Lesson35Sim } from "@/components/simulations/Lesson35Sim";
import { Lesson36Sim } from "@/components/simulations/Lesson36Sim";
import { Lesson37Sim } from "@/components/simulations/Lesson37Sim";
import { Lesson38Sim } from "@/components/simulations/Lesson38Sim";
import { RoverArenaSim } from "@/components/simulations/RoverArenaSim";
import type { SerializedWorkspace } from "@/lib/blockly/interpreter";
import { isWireFree, usesLegacyViewer } from "@/lib/lesson-steps";
import type { ComponentType } from "react";
import { PortDiagram } from "@/components/hardware/PortDiagram";
import { ManualSteps } from "@/components/interactive/ManualSteps";

const BlocklyWorkspace = dynamic(
  () => import("@/components/interactive/BlocklyWorkspace").then((m) => m.BlocklyWorkspace),
  { ssr: false, loading: () => <p className="p-6 text-center font-bold text-ink-soft">Đang tải khối lệnh…</p> },
);
// three.js is heavy and browser-only: load it lazily on the 3D step.
const LegoViewer3D = dynamic(
  () => import("@/components/simulations/LegoViewer3D").then((m) => m.LegoViewer3D),
  { ssr: false, loading: () => <p className="p-6 text-center font-bold text-ink-soft">Đang tải mô hình 3D…</p> },
);
const BrickAssembly = dynamic(
  () => import("@/components/three/brick/BrickAssembly").then((m) => m.BrickAssembly),
  { ssr: false, loading: () => <p className="p-6 text-center font-bold text-ink-soft">Đang tải mô hình 3D…</p> },
);

// The 3D arm pulls in three.js, so it loads lazily like the LEGO viewer.
const RobotArmSim = dynamic(() => import("@/components/simulations/RobotArmSim").then((m) => m.default), {
  ssr: false,
  loading: () => <p className="p-6 text-center font-bold text-ink-soft">Đang tải mô hình 3D…</p>,
});

const Lesson13Sim = dynamic(() => import("@/components/simulations/Lesson13Sim").then((m) => m.default), {
  ssr: false,
  loading: () => <p className="p-6 text-center font-bold text-ink-soft">Đang tải mô hình 3D…</p>,
});

const SIM_LABEL: Record<SimulationType, string> = {
  "ui-motion": "Mô phỏng chuyển động",
  "canvas-wave": "Mô phỏng sóng",
  "svg-sonar": "Mô phỏng sóng siêu âm",
  "matter-2d": "Mô phỏng vật lý 2D",
  "r3f-3d": "Mô phỏng 3D",
  "ai-vision": "Mô phỏng thị giác máy tính",
  "ai-speech": "Mô phỏng giọng nói",
  "rover-arena": "Mô phỏng xe robot",
};

const STEP_SCENE_LABEL: Partial<Record<WorkspaceTab, string>> = {
  lego3d: "Lắp ráp 3D",
  wiring: "Nối dây",
  blockly: "Lập trình khối",
};

function ComingSoon({ title, note }: { title: string; note: string }) {
  return (
    <div className="grid h-full min-h-[240px] place-items-center rounded-card border border-dashed border-line bg-surface p-6 text-center">
      <div>
        <p className="font-display text-xl font-extrabold">{title}</p>
        <p className="mt-1 text-[15px] text-ink-soft">{note}</p>
      </div>
    </div>
  );
}

/** Shown in place of a scene that failed to load (no WebGL, blocked download, ...). */
function SceneFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="grid h-full min-h-[240px] place-items-center rounded-card border border-dashed border-line bg-surface p-6 text-center">
      <div className="flex flex-col items-center gap-3">
        <p className="font-display text-xl font-extrabold">Chưa tải được mô hình 3D</p>
        <p className="text-[15px] text-ink-soft">Con thử tải lại nhé. Nếu vẫn chưa được, nhờ thầy cô kiểm tra trình duyệt giúp con.</p>
        <Button variant="solid" onClick={onRetry}>Thử lại</Button>
      </div>
    </div>
  );
}

interface BlockSimProps {
  program: SerializedWorkspace | null;
  onTelemetry?: (data: SimTelemetry) => void;
  onRunStart?: () => void;
  /** Set when a real micro:bit is connected: the on-screen controls then drive it too. */
  onCommand?: (line: string) => void;
}

/** Blocks that wait for a command from the browser. */
const BROWSER_BLOCKS = ["snaplab_on_gamepad_key", "snaplab_ai_hand_gesture_is", "snaplab_ai_speech_contains"];

/**
 * Interactive simulations that run the student's Blockly program. A lesson uses one only when its
 * `simulationType` in curriculum.ts matches, so changing the type there swaps it back to the placeholder.
 */
const BLOCK_SIMS: Record<string, { type: SimulationType; Component: ComponentType<BlockSimProps> }> = {
  "lesson-01": { type: "ui-motion", Component: TrafficLightSim },
  "lesson-02": { type: "canvas-wave", Component: ThereminWaveSim },
  "lesson-03": { type: "ui-motion", Component: TempAlarmSim },
  "lesson-04": { type: "svg-sonar", Component: SonarSim },
  "lesson-06": { type: "matter-2d", Component: TrashLidSim },
  "lesson-07": { type: "r3f-3d", Component: RobotArmSim },
  "lesson-08": { type: "canvas-wave", Component: FanWindSim },
  "lesson-09": { type: "matter-2d", Component: GearCurtainSim },
  "lesson-10": { type: "ui-motion", Component: Lesson10Sim },
  "lesson-11": { type: "matter-2d", Component: Lesson11Sim },
  "lesson-12": { type: "ui-motion", Component: Lesson12Sim },
  "lesson-13": { type: "r3f-3d", Component: Lesson13Sim },
  "lesson-14": { type: "ai-vision", Component: Lesson14Sim },
  "lesson-15": { type: "ai-speech", Component: Lesson15Sim },
  "lesson-16": { type: "svg-sonar", Component: Lesson16Sim },
  "lesson-17": { type: "matter-2d", Component: Lesson17Sim },
  "lesson-18": { type: "ui-motion", Component: Lesson18Sim },
  "lesson-19": { type: "ai-vision", Component: Lesson19Sim },
  "lesson-21": { type: "ui-motion", Component: Lesson21Sim },
  "lesson-22": { type: "ui-motion", Component: Lesson22Sim },
  "lesson-23": { type: "ui-motion", Component: Lesson23Sim },
  "lesson-24": { type: "canvas-wave", Component: Lesson24Sim },
  "lesson-25": { type: "ui-motion", Component: Lesson25Sim },
  "lesson-26": { type: "ui-motion", Component: Lesson26Sim },
  "lesson-27": { type: "ui-motion", Component: Lesson27Sim },
  "lesson-28": { type: "ui-motion", Component: Lesson28Sim },
  "lesson-29": { type: "ui-motion", Component: Lesson29Sim },
  "lesson-30": { type: "ui-motion", Component: Lesson30Sim },
  "lesson-31": { type: "ui-motion", Component: Lesson31Sim },
  "lesson-32": { type: "ui-motion", Component: Lesson32Sim },
  "lesson-33": { type: "ui-motion", Component: Lesson33Sim },
  "lesson-34": { type: "ui-motion", Component: Lesson34Sim },
  "lesson-35": { type: "ui-motion", Component: Lesson35Sim },
  "lesson-36": { type: "ui-motion", Component: Lesson36Sim },
  "lesson-37": { type: "ui-motion", Component: Lesson37Sim },
  "lesson-38": { type: "ui-motion", Component: Lesson38Sim },
};

/** Simulations already rebuilt on `ViewportChrome` (they draw their own stage). The rest are wrapped for now. */
const OWN_CHROME = new Set(["lesson-04", "lesson-11"]);

/** Only Lesson 5 has a dedicated simulation (the barrier) so far. */
const HAS_BARRIER_SIM = (lesson: LessonConfig) => lesson.id === "lesson-05";

export interface LessonStageProps {
  lesson: LessonConfig;
  step: WorkspaceTab;
  onSimResult?: (outcome: SimOutcome, thresholdCm: number) => void;
  onSimTelemetry?: (data: SimTelemetry) => void;
  onSimRunStart?: () => void;
  onLegoStep?: (step: number) => void;
  /** The student's saved Blockly program, used by the simulations. */
  program?: SerializedWorkspace | null;
  /** The link to the micro:bit, so the code editor can flash the program. */
  flasher?: Flasher;
  onBlocksChange?: (summary: BlocklySummary, state: SerializedWorkspace) => void;
  onBlocksCheck?: (summary: BlocklySummary) => void;
  onCommand?: (line: string) => void;
}

/** The big stage on the left: shows what the current step is about. The steps themselves live in the step rail. */
export function LessonStage({ lesson, step, onSimResult, onSimTelemetry, onSimRunStart, onLegoStep, program = null, flasher, onBlocksChange, onBlocksCheck, onCommand }: LessonStageProps) {
  // Only on the test step: the "Hiểu" step shows the sample car and must not move the real one.
  const boardCommand = step === "sim" && lesson.defaultBlocklyBlocks.some((t) => BROWSER_BLOCKS.includes(t)) ? onCommand : undefined;
  const isSim = step === "intro" || step === "sim";
  const sceneLabel = isSim
    ? SIM_LABEL[lesson.simulationType]
    : step === "wiring" && isWireFree(lesson)
      ? "Linh kiện"
      : step === "lego3d" && lesson.manual
        ? "Sách lắp ráp"
        : STEP_SCENE_LABEL[step];
  const blockSim = BLOCK_SIMS[lesson.id]?.type === lesson.simulationType ? BLOCK_SIMS[lesson.id] : null;

  const guard = (node: React.ReactNode) => (
    <ErrorBoundary key={step} fallback={(reset) => <SceneFailed onRetry={reset} />}>
      {node}
    </ErrorBoundary>
  );

  // Rover lessons are data (`lesson.rover`): one shared simulation, no LessonXXSim file per lesson.
  const roverConfig = lesson.simulationType === "rover-arena" ? lesson.rover : undefined;

  const content = (() => {
    // A draft lesson (e.g. the Super Kit one) has no wiring, blocks or simulation yet.
    if (lesson.draft && step !== "lego3d") {
      return <ComingSoon title={sceneLabel ?? "Sắp có"} note="Phần này của bài đang được chuẩn bị. Con quay lại sau nhé!" />;
    }
    if (isSim) {
      if (roverConfig) {
        return (
          <RoverArenaSim
            lessonId={lesson.id}
            rover={roverConfig}
            board={lesson.board}
            program={step === "intro" ? null : program}
            onTelemetry={onSimTelemetry}
            onRunStart={onSimRunStart}
          />
        );
      }
      if (blockSim) {
        const { Component } = blockSim;
        // The "Hiểu" step only shows the sample car: the student's blocks are kept out of it on purpose.
        const sim = (
          <>
            {boardCommand && (
              <p role="status" className="mb-2 rounded-2xl bg-sun/30 p-3 text-sm font-bold">
                Nút bấm ở đây đang điều khiển cả mạch thật qua cáp USB. Nếu là xe, con kê cho bánh không chạm bàn nhé!
              </p>
            )}
            <Component program={step === "intro" ? null : program} onTelemetry={onSimTelemetry} onRunStart={onSimRunStart} onCommand={boardCommand} />
          </>
        );
        return lesson.simulationType === "r3f-3d" ? guard(sim) : sim;
      }
      if (HAS_BARRIER_SIM(lesson)) {
        return <MatterSimulation onResult={onSimResult} onTelemetry={onSimTelemetry} onRunStart={onSimRunStart} />;
      }
      return <ComingSoon title={SIM_LABEL[lesson.simulationType]} note="Mô phỏng của bài này đang được xây dựng. Con vẫn có thể nối dây và ghép khối lệnh nhé!" />;
    }
    if (step === "lego3d") {
      // Lessons with an `assembly` get the LDraw viewer; the old hand-built viewer remains only for lessons without one.
      if (lesson.manual) return <ManualSteps model={lesson.manual} onStepChange={onLegoStep} />;
      if (lesson.assembly) return guard(<BrickAssembly model={lesson.assembly.model} steps={lesson.assembly.steps} onStepChange={onLegoStep} />);
      return usesLegacyViewer(lesson) ? (
        guard(<LegoViewer3D onStepChange={onLegoStep} />)
      ) : (
        <ComingSoon title="Lắp ráp 3D" note={`Mô hình ${lesson.legoStepCount ?? "?"} bước của bài này đang được xây dựng.`} />
      );
    }
    if (step === "wiring") return <PortDiagram ports={lesson.hardwarePorts} board={lesson.board} />;
    return (
      <BlocklyWorkspace
        lessonId={lesson.id}
        lessonTitle={lesson.titleVi}
        board={lesson.board}
        flasher={flasher}
        blockTypes={lesson.defaultBlocklyBlocks}
        onChange={onBlocksChange}
        onCheck={onBlocksCheck}
      />
    );
  })();

  // A simulation that already draws its own stage (HUD, controls) is shown as is; everything else is wrapped.
  const ownChrome = isSim && (roverConfig !== undefined || (blockSim !== null && OWN_CHROME.has(lesson.id)));

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={step === "intro" || step === "sim" ? "sim" : step}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        className="h-full"
      >
        {ownChrome ? (
          content
        ) : (
          <ViewportChrome scroll label={sceneLabel}>
            <div className="h-full">{content}</div>
          </ViewportChrome>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
