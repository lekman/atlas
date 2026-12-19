import { describe, expect, it } from "bun:test";

import { Baseline } from "./baseline";
import { Reformatted } from "./reformatted";

const main: Record<string, string> = {
  "a.ts": "const a = {a:1}\n",
  "b.ts": "const b = 1;\n",
  "c.ts": "const c = 1;\n",
  "d.md": "# D\n",
};
const branch: Record<string, string> = {
  "a.ts": "const a = { a: 1 };\n",
  "b.ts": `// biome-ignore-all lint/style/x: ${Baseline.REASON}\nconst b = 1;\n`,
  "c.ts": "const c = 2;\n",
  "d.md": "# D\n",
  "e.ts": "const e = 1;\n",
};
const before = (p: string) => main[p] ?? null;
const now = (p: string) => branch[p] ?? null;
const layOut = (_: string, text: string) => text.replace("{a:1}", "{ a: 1 };");

describe("Reformatted", () => {
  it("leaves out files changed only by layout or baseline lines", () => {
    expect(
      Reformatted.touched(Object.keys(branch), before, now, layOut),
    ).toEqual(["c.ts", "d.md", "e.ts"]);
  });

  it("lays out both sides, so a blank line left by baseline lines does not count", () => {
    const tidy = (_: string, text: string) => text.replace(/^\n+/, "");
    const blank = (p: string) =>
      p === "f.ts"
        ? `// biome-ignore-all lint/style/x: ${Baseline.REASON}\n\nconst f = 1;\n`
        : null;
    const old = (p: string) => (p === "f.ts" ? "const f = 1;\n" : null);
    expect(Reformatted.only("f.ts", old, blank, tidy)).toBe(true);
  });

  it("counts a file as touched when Biome cannot lay it out", () => {
    expect(Reformatted.only("a.ts", before, now, () => null)).toBe(false);
  });
});
