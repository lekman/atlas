import { describe, expect, it } from "bun:test";

import { Warnings } from "./warnings";

const at = (path: string, rule = "a-rule") => ({ path, rule, message: "m" });
const present = () => true;

describe("Warnings", () => {
  it("keeps findings up to the count as warnings", () => {
    const split = Warnings.split(
      [at("a.ts"), at("a.ts")],
      { "a-rule": { "a.ts": 2 } },
      ["a.ts"],
      present,
    );
    expect(split.failing).toEqual([]);
    expect(split.warnings).toHaveLength(2);
  });

  it("fails every finding at a path once the count is passed", () => {
    const split = Warnings.split(
      [at("a.ts"), at("a.ts")],
      { "a-rule": { "a.ts": 1 } },
      ["a.ts"],
      present,
    );
    expect(split.failing).toHaveLength(2);
    expect(split.warnings).toEqual([]);
  });

  it("fails a finding in a file that is not listed, and any other rule", () => {
    const split = Warnings.split(
      [at("b.ts"), at("a.ts", "other"), at("a.ts")],
      { "a-rule": { "a.ts": 1 } },
      ["a.ts", "b.ts"],
      present,
    );
    expect(split.failing.map((f) => f.rule)).toEqual(["a-rule", "other"]);
    expect(split.warnings.map((f) => f.path)).toEqual(["a.ts"]);
  });

  it("asks for a count to be lowered only for a file the run checked", () => {
    const counts = { "a-rule": { "a.ts": 2 } };
    expect(Warnings.split([], counts, [], present).failing).toEqual([]);
    const checked = Warnings.split([at("a.ts")], counts, ["a.ts"], present);
    expect(checked.failing[0]?.rule).toBe("warnings-only-shrink");
  });

  it("asks for the entry of a file that is gone to be removed", () => {
    const split = Warnings.split(
      [],
      { "a-rule": { "a.ts": 1 } },
      [],
      () => false,
    );
    expect(split.failing[0]?.message).toContain("the file is gone");
  });

  it("refuses a count raised or added against main", () => {
    const base = { "a-rule": { "a.ts": 1 } };
    expect(Warnings.raised(base, base)).toEqual([]);
    expect(Warnings.raised(base, { "a-rule": { "a.ts": 2 } })[0]?.rule).toBe(
      "warnings-only-shrink",
    );
    expect(
      Warnings.raised(base, { "a-rule": { "a.ts": 1, "b.ts": 1 } })[0]?.path,
    ).toBe("b.ts");
  });

  it("names the files whose count fell or went", () => {
    const base = { "a-rule": { "a.ts": 2, "b.ts": 1, "c.ts": 1 } };
    const now = { "a-rule": { "a.ts": 1, "c.ts": 1 } };
    expect(Warnings.lowered(base, now)).toEqual(["a.ts", "b.ts"]);
  });

  it("adds the counts by rule", () => {
    expect(Warnings.totals({ r: { "a.ts": 2, "b.ts": 3 } })).toEqual({ r: 5 });
  });
});
