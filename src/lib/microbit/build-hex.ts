import { MicropythonFsHex, microbitBoardId } from "@microbit/microbit-fs";
import type { MicrobitBoard } from "@/lib/hardware/boards";

/** MicroPython runtimes served from `public/micropython/` (see the README there for their origin). */
export const BASE_HEX_URL: Record<MicrobitBoard, string> = {
  v1: "/micropython/micropython-microbit-v1.1.1.hex",
  v2: "/micropython/micropython-microbit-v2.1.1.hex",
};

const BOARD_ID: Record<MicrobitBoard, microbitBoardId> = { v1: microbitBoardId.V1, v2: microbitBoardId.V2 };

export type BaseHexLoader = (board: MicrobitBoard) => Promise<string>;

const cache = new Map<MicrobitBoard, Promise<string>>();

/** Downloads a runtime once per page load; a failed download is not cached so the next try can succeed. */
export const fetchBaseHex: BaseHexLoader = (board) => {
  const hit = cache.get(board);
  if (hit) return hit;
  const pending = fetch(BASE_HEX_URL[board])
    .then((res) => {
      if (!res.ok) throw new Error(`Cannot load ${BASE_HEX_URL[board]} (${res.status})`);
      return res.text();
    })
    .catch((e) => {
      cache.delete(board);
      throw e;
    });
  cache.set(board, pending);
  return pending;
};

/**
 * Drops comment-only lines and trailing comments (on lines without quotes) before flashing.
 * The generated program carries Vietnamese comments for students to read, but on a micro:bit V1 every byte
 * costs RAM at compile time, so the copy that gets flashed is trimmed.
 */
export function stripComments(python: string): string {
  return python
    .split("\n")
    .map((line) => {
      if (line.trim().startsWith("#")) return null;
      if (!/["']/.test(line)) return line.replace(/\s+#.*$/, "");
      return line;
    })
    .filter((line): line is string => line !== null)
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");
}

/** Hex for one board: the MicroPython runtime with the student's program stored as `main.py`. */
export async function buildProgramHex(python: string, board: MicrobitBoard, load: BaseHexLoader = fetchBaseHex): Promise<string> {
  const hex = await load(board);
  const fs = new MicropythonFsHex([{ hex, boardId: BOARD_ID[board] }]);
  fs.write("main.py", stripComments(python));
  return fs.getIntelHex(BOARD_ID[board]);
}

/** What `flash()` of microbit-connection wants: it asks for the hex once it knows which board is plugged in. */
export function createProgramSource(python: string, load: BaseHexLoader = fetchBaseHex) {
  return (version: "V1" | "V2") => buildProgramHex(python, version === "V1" ? "v1" : "v2", load);
}
