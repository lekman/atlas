import { afterAll, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { lastLines, wholeLastLines } from "./tail";

const folder = mkdtempSync(join(tmpdir(), "collector-tail-"));
afterAll(() => rmSync(folder, { recursive: true, force: true }));

describe("wholeLastLines", () => {
  test("keeps the last lines of a whole text", () => {
    expect(wholeLastLines("a\nb\nc", 2, false)).toEqual(["b", "c"]);
  });

  test("drops the first line of a cut text, because it is only part of a line", () => {
    expect(wholeLastLines("lf\nb\nc", 5, true)).toEqual(["b", "c"]);
  });
});

describe("lastLines", () => {
  test("reads a small file whole", () => {
    const path = join(folder, "small.jsonl");
    writeFileSync(path, '{"n":1}\n{"n":2}\n{"n":3}\n');
    expect(lastLines(path, 2)).toEqual(['{"n":3}', ""]);
  });

  test("reads only the end of a large file, and returns whole lines", () => {
    const path = join(folder, "large.jsonl");
    const lines = Array.from({ length: 1000 }, (_, i) => `{"n":${i}}`);
    writeFileSync(path, lines.join("\n"));
    const tail = lastLines(path, 400, 100);
    expect(tail.length).toBeLessThan(20);
    expect(tail.at(-1)).toBe('{"n":999}');
    for (const line of tail) expect(() => JSON.parse(line)).not.toThrow();
  });

  test("gives the same lines as reading the whole file when the end holds them", () => {
    const path = join(folder, "same.jsonl");
    const lines = Array.from({ length: 1000 }, (_, i) => `{"n":${i}}`);
    writeFileSync(path, lines.join("\n"));
    expect(lastLines(path, 400)).toEqual(lines.slice(-400));
  });
});
