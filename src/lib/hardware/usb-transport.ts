import { DeviceError, ConnectionStatus, ProgressStage } from "@microbit/microbit-connection";
import { createUSBConnection, DeviceSelectionMode, type MicrobitUSBConnection } from "@microbit/microbit-connection/usb";
import type { MicrobitBoard } from "./boards";
import { HardwareError, type FlashProgress, type FlashSource, type Transport, type TransportOptions } from "./types";

/** Turns the library's error codes into the codes the UI already knows how to explain. */
export function toHardwareError(e: unknown): HardwareError {
  if (e instanceof HardwareError) return e;
  if (e instanceof DeviceError) {
    switch (e.code) {
      case "no-device-selected":
      case "aborted":
        return new HardwareError("cancelled", e.message);
      case "unsupported":
        return new HardwareError("unsupported", e.message);
      case "device-in-use":
        return new HardwareError("busy", e.message);
      case "firmware-update-required":
        return new HardwareError("firmware-update", e.message);
      case "device-disconnected":
        return new HardwareError("disconnected", e.message);
      default:
        return new HardwareError("failed", e.message);
    }
  }
  return new HardwareError("failed", e instanceof Error ? e.message : "USB error");
}

/**
 * The micro:bit over WebUSB, using the same library as MakeCode and the Python editor.
 * It reads the serial stream and can flash a program through the board's DAPLink chip.
 * The baud rate is handled by the interface chip, so `opts.baudRate` is not needed here.
 */
export function createUsbTransport(opts: TransportOptions): Transport {
  let conn: MicrobitUSBConnection | null = null;
  let closing = false;
  let flashing = false;

  const make = (mode: DeviceSelectionMode): MicrobitUSBConnection => {
    // `pauseOnHidden: false`: a student who switches tabs to read the instructions keeps the link.
    const c = createUSBConnection({ deviceSelectionMode: mode, pauseOnHidden: false });
    c.addEventListener("serialdata", (e) => opts.onData(e.data));
    c.addEventListener("status", ({ status, previousStatus }) => {
      const dropped = previousStatus === ConnectionStatus.Connected && status !== ConnectionStatus.Connected;
      if (dropped && !closing && !flashing) opts.onUnexpectedClose();
    });
    return c;
  };

  const start = async (mode: DeviceSelectionMode) => {
    closing = false;
    conn?.dispose();
    conn = make(mode);
    try {
      await conn.initialize();
      await conn.connect();
    } catch (e) {
      conn.dispose();
      conn = null;
      throw toHardwareError(e);
    }
  };

  return {
    // The first call shows the browser's device picker (it needs a click), later calls reuse the allowed device.
    open: () => start(DeviceSelectionMode.AlwaysAsk),
    reopen: () => start(DeviceSelectionMode.UseAnyAllowed),
    async close() {
      closing = true;
      const c = conn;
      conn = null;
      try {
        await c?.disconnect();
      } finally {
        c?.dispose();
      }
    },
    async write(data) {
      if (!conn) throw new HardwareError("failed", "USB device is not connected");
      try {
        await conn.serialWrite(data);
      } catch (e) {
        throw toHardwareError(e);
      }
    },
    isAlive: () => conn?.status === ConnectionStatus.Connected,
    getBoardVersion(): MicrobitBoard | null {
      try {
        return conn ? (conn.getBoardVersion() === "V1" ? "v1" : "v2") : null;
      } catch {
        return null;
      }
    },
    async flash(source: FlashSource, onProgress: (p: FlashProgress) => void) {
      if (!conn) throw new HardwareError("disconnected", "USB device is not connected");
      flashing = true;
      try {
        await conn.flash(source, {
          partial: true,
          progress: (stage, fraction) => {
            if (stage === ProgressStage.PartialFlashing) onProgress({ stage: "partial", fraction });
            else if (stage === ProgressStage.FullFlashing) onProgress({ stage: "full", fraction });
            else onProgress({ stage: "connecting" });
          },
        });
      } catch (e) {
        throw toHardwareError(e);
      } finally {
        flashing = false;
      }
    },
  };
}
