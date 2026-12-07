import * as Blockly from "blockly/core";
import { beforeAll, describe, expect, it } from "vitest";
import { registerSnapLabBlocks } from "@/lib/blockly/blocks";
import { generateMicroPython } from "@/lib/blockly/python";
import { commandChunks } from "@/lib/hardware/board-commands";

describe("commandChunks", () => {
  it("keeps a short command in one piece, ending the line", () => {
    expect(commandChunks("gesture:OPEN")).toEqual(["gesture:OPEN\n"]);
  });

  it("splits a long Vietnamese sentence into pieces that fit one USB packet", () => {
    const line = "speech:bật hết đèn và mở cửa phòng khách giúp mình với nhé";
    const chunks = commandChunks(line);
    expect(chunks.join("")).toBe(`${line}\n`);
    for (const chunk of chunks) expect(new TextEncoder().encode(chunk).length).toBeLessThanOrEqual(62);
  });

  it("never lets a command break into two lines", () => {
    expect(commandChunks("speech:bật\nđèn").join("")).toBe("speech:bật đèn\n");
  });
});

describe("MicroPython for blocks that listen to the browser", () => {
  beforeAll(() => registerSnapLabBlocks());

  const codeFor = (type: string, fields: Record<string, string>) => {
    const ws = new Blockly.Workspace();
    const block = ws.newBlock(type);
    for (const [k, v] of Object.entries(fields)) block.setFieldValue(v, k);
    return generateMicroPython(ws, "test").code;
  };

  it("matches a spoken word in lower case, including Đ", () => {
    expect(codeFor("snaplab_ai_speech_contains", { WORD: "Đèn " })).toContain('speech_has("đèn")');
  });

  it("asks the shared reader instead of consuming one line per condition", () => {
    const code = codeFor("snaplab_ai_hand_gesture_is", { GESTURE: "FIST" });
    expect(code).toContain('gesture_is("FIST")');
    expect(code).toContain("def _read_browser():");
    expect(code).not.toContain("browser_event");
  });
});
