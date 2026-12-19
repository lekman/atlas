import { describe, expect, it } from "bun:test";

import { Baseline } from "./baseline";

const line = (rule: string) =>
  `// biome-ignore-all lint/${rule}: ${Baseline.REASON}`;
const files: Record<string, string> = {
  "a.ts": `${line("style/noNonNullAssertion")}\nexport const a = 1;\n`,
  "b.css": `/* biome-ignore-all lint/style/x: ${Baseline.REASON} */\na {}\n`,
  "c.ts": "export const c = 1;\n",
};
const read = (path: string) => files[path] ?? "";

describe("Baseline", () => {
  it("reads the rule and reason of each biome-ignore-all line", () => {
    expect(Baseline.suppressions(read("a.ts"))).toEqual([
      { rule: "style/noNonNullAssertion", reason: Baseline.REASON },
    ]);
    expect(Baseline.suppressions(read("b.css"))[0]?.rule).toBe("style/x");
  });

  it("passes when the lines and the list agree", () => {
    const list = { "style/noNonNullAssertion": ["a.ts"], "style/x": ["b.css"] };
    expect(Baseline.check(list, Object.keys(files), read)).toEqual([]);
  });

  it("fails a line the list does not have, and an entry with no line", () => {
    const list = { "style/x": ["b.css", "c.ts"] };
    const found = Baseline.check(list, Object.keys(files), read);
    expect(found.map((f) => `${f.path} ${f.rule}`)).toEqual([
      "a.ts baseline-only-shrinks",
      "c.ts baseline-only-shrinks",
    ]);
  });

  it("fails a whole-file suppression with any other reason", () => {
    const text = "// biome-ignore-all lint/style/x: it is fine\n";
    const found = Baseline.check({}, ["d.ts"], () => text);
    expect(found[0]?.message).toContain("biome-ignore-all is kept");
  });

  it("fails a pair that main does not list, and allows one that went", () => {
    const base = { "style/x": ["a.ts", "b.ts"] };
    expect(Baseline.raised(base, { "style/x": ["a.ts"] })).toEqual([]);
    const raised = Baseline.raised(base, { "style/x": ["a.ts", "c.ts"] });
    expect(raised.map((f) => f.path)).toEqual(["c.ts"]);
  });

  it("leaves baseline lines out of the length, and keeps other lines", () => {
    expect(Baseline.strip(read("a.ts"))).toBe("export const a = 1;\n");
    const other = "// biome-ignore-all lint/style/x: other\n";
    expect(Baseline.strip(other)).toBe(other);
  });
});
