/**
 * Lines the browser sends to a running student program: "gamepad:UP", "gesture:FIST", "speech:bật đèn".
 * The matching reader is the "browser" helper in src/lib/blockly/helpers.ts.
 */

/**
 * The USB library packs 62 *characters* into a 64-byte packet and the micro:bit's receive buffer is small,
 * so a line goes out in short pieces: 20 characters stay under 62 bytes even for Vietnamese text.
 */
const CHUNK_CHARS = 20;
/** Pause between pieces so the board can empty its buffer. */
export const CHUNK_GAP_MS = 30;

export function commandChunks(line: string): string[] {
  const chars = Array.from(`${line.replace(/[\r\n]+/g, " ")}\n`);
  const chunks: string[] = [];
  for (let i = 0; i < chars.length; i += CHUNK_CHARS) chunks.push(chars.slice(i, i + CHUNK_CHARS).join(""));
  return chunks;
}
