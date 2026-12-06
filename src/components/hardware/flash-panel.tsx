"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Usb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BOARD_LABEL, type MicrobitBoard } from "@/lib/hardware/boards";
import { HardwareError, type FlashProgress } from "@/lib/hardware";

/** What the lesson page offers to the code editor: the state of the link and a way to flash. */
export interface Flasher {
  /** Some link (serial, USB or simulator) is open. */
  connected: boolean;
  /** The link is WebUSB, the only one that can flash. */
  canFlash: boolean;
  /** The micro:bit that is plugged in, once known. */
  boardVersion: MicrobitBoard | null;
  /** Opens the device picker for a WebUSB link (replacing any other link). Must be called from a click. */
  connectUsb: () => void;
  flash: (python: string, onProgress: (p: FlashProgress) => void) => Promise<void>;
}

type Phase = { kind: "idle" } | { kind: "flashing"; progress: FlashProgress } | { kind: "done" } | { kind: "error"; message: string };

/** A friendly Vietnamese explanation for each way a flash can fail. */
export function flashErrorMessage(e: unknown): string {
  const code = e instanceof HardwareError ? e.code : "failed";
  switch (code) {
    case "cancelled":
      return "Con chưa chọn micro:bit nào. Bấm lại và chọn “BBC micro:bit CMSIS-DAP” nhé!";
    case "busy":
      return "Một tab khác đang dùng micro:bit. Con đóng các tab khác rồi thử lại nhé!";
    case "firmware-update":
      return "Phần mềm bên trong micro:bit hơi cũ. Con nhờ thầy cô cập nhật micro:bit rồi thử lại nhé!";
    case "disconnected":
      return "Micro:bit vừa bị rút ra. Con cắm cáp lại rồi nạp lại nhé!";
    case "unsupported":
      return "Trình duyệt này chưa nạp được. Con dùng Chrome hoặc Edge nhé!";
    default:
      return "Nạp chưa được. Con thử rút cáp cắm lại, rồi bấm nạp lần nữa nhé!";
  }
}

/** The "load onto the micro:bit" button of the code editor, with progress and result. */
export function FlashPanel({
  code,
  lessonBoard,
  unsupported,
  flasher,
}: {
  code: string;
  lessonBoard: MicrobitBoard;
  /** Labels of blocks the board cannot run yet: flashing is off until they are removed. */
  unsupported: string[];
  flasher: Flasher;
}) {
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const busy = phase.kind === "flashing";
  // A V2 can run a V1 lesson, but a V1 cannot run a V2 lesson (it has no speaker and little memory).
  const tooOld = lessonBoard === "v2" && flasher.boardVersion === "v1";

  const run = async () => {
    setPhase({ kind: "flashing", progress: { stage: "connecting" } });
    try {
      await flasher.flash(code, (progress) => setPhase({ kind: "flashing", progress }));
      setPhase({ kind: "done" });
    } catch (e) {
      setPhase({ kind: "error", message: flashErrorMessage(e) });
    }
  };

  let hint: string | null = null;
  if (unsupported.length > 0) hint = "Có khối lệnh chưa chạy được trên micro:bit. Con bỏ khối đó đi rồi nạp nhé!";
  else if (tooOld) hint = `Bài này cần ${BOARD_LABEL[lessonBoard]}, còn mạch của con là ${BOARD_LABEL.v1}. Con đổi sang mạch ${BOARD_LABEL.v2} nhé!`;
  else if (flasher.connected && !flasher.canFlash) hint = "Muốn nạp, con cần kết nối micro:bit bằng WebUSB. Bấm nút bên cạnh nhé!";

  const needsUsb = !flasher.canFlash;
  const percent = phase.kind === "flashing" && phase.progress.fraction !== undefined ? Math.round(phase.progress.fraction * 100) : null;

  return (
    <div className="flex flex-col gap-2 rounded-card border border-line bg-surface p-3">
      <div className="flex flex-wrap items-center gap-2">
        {needsUsb ? (
          <Button variant="cta" size="lg" onClick={flasher.connectUsb} disabled={busy}>
            <Usb className="h-5 w-5" aria-hidden /> Kết nối micro:bit để nạp
          </Button>
        ) : (
          <Button variant="cta" size="lg" onClick={run} disabled={busy || hint !== null}>
            {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Usb className="h-5 w-5" aria-hidden />}
            {busy ? "Đang nạp…" : "Nạp lên micro:bit"}
          </Button>
        )}
        {flasher.boardVersion && <span className="rounded-full bg-sunken px-3 py-1 text-xs font-bold">{BOARD_LABEL[flasher.boardVersion]}</span>}
      </div>

      {busy && (
        <div role="status" aria-live="polite" className="flex flex-col gap-1">
          <div className="h-3 overflow-hidden rounded-full bg-sunken">
            <div className="h-full rounded-full bg-go transition-[width]" style={{ width: `${percent ?? 8}%` }} />
          </div>
          <p className="text-sm font-bold text-ink-soft">
            {percent === null ? "Đang tìm micro:bit…" : phase.kind === "flashing" && phase.progress.stage === "partial" ? `Đang cập nhật phần thay đổi… ${percent}%` : `Đang nạp chương trình… ${percent}%`}
          </p>
        </div>
      )}
      {phase.kind === "done" && (
        <p role="status" className="flex items-center gap-2 text-sm font-bold text-go">
          <CheckCircle2 className="h-5 w-5" aria-hidden /> Nạp xong rồi! Chương trình đang chạy trên micro:bit.
        </p>
      )}
      {phase.kind === "error" && <p role="alert" className="text-sm font-bold text-stop">{phase.message}</p>}
      {hint && phase.kind !== "flashing" && <p className="text-sm font-bold text-ink-soft">{hint}</p>}
    </div>
  );
}
