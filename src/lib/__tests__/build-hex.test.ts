import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MicropythonFsHex, microbitBoardId } from "@microbit/microbit-fs";
import { BASE_HEX_URL, buildProgramHex, stripComments, type BaseHexLoader } from "@/lib/microbit/build-hex";

const load: BaseHexLoader = async (board) => readFileSync(join(process.cwd(), "public", BASE_HEX_URL[board]), "utf8");

describe("stripComments", () => {
  it("drops comment lines and trailing comments but keeps strings with a #", () => {
    const src = ["# header", "x = 1  # note", 'print("a # b")', "", "", "", "y = 2"].join("\n");
    expect(stripComments(src)).toBe(['x = 1', 'print("a # b")', "", "y = 2"].join("\n"));
  });
});

describe("buildProgramHex", () => {
  it.each([
    ["v1", microbitBoardId.V1],
    ["v2", microbitBoardId.V2],
  ] as const)("stores the program as main.py in the %s runtime", async (board, id) => {
    const code = "# Xin chào\nfrom microbit import *\ndisplay.show(Image.HEART)\n";
    const hex = await buildProgramHex(code, board, load);
    const back = new MicropythonFsHex([{ hex: await load(board), boardId: id }]);
    back.importFilesFromHex(hex);
    expect(back.ls()).toContain("main.py");
    expect(back.read("main.py")).toContain("display.show(Image.HEART)");
    expect(back.read("main.py")).not.toContain("Xin chào");
  });
});
