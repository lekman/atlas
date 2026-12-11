import { afterAll, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Utf8Text } from "./utf8-text";

const root = mkdtempSync(join(tmpdir(), "utf8-text-"));
afterAll(() => rmSync(root, { recursive: true, force: true }));

describe("Utf8Text", () => {
  test("keeps a byte order mark, as Python's utf-8 codec does", async () => {
    const path = join(root, "bom.md");
    writeFileSync(path, Buffer.from([0xef, 0xbb, 0xbf, 0x41]));
    expect(await Utf8Text.strict(path)).toBe("﻿A");
  });

  test("refuses bad bytes strictly, and replaces them otherwise", async () => {
    const path = join(root, "bad.md");
    writeFileSync(path, Buffer.from([0x41, 0xff, 0x42]));
    await expect(Utf8Text.strict(path)).rejects.toThrow();
    expect(await Utf8Text.replacing(path)).toBe("A�B");
  });
});
