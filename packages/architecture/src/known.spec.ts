import { describe, expect, it } from "bun:test";

import { Known } from "./known";

const at = (path: string, rule = "line-cap") => ({ path, rule, message: "m" });

describe("Known", () => {
  it("takes off findings up to the known count", () => {
    expect(Known.apply([at("a.ts")], { "line-cap": { "a.ts": 1 } })).toEqual(
      [],
    );
  });

  it("fails every finding at a path once the count is passed", () => {
    expect(
      Known.apply([at("a.ts"), at("a.ts")], { "line-cap": { "a.ts": 1 } }),
    ).toHaveLength(2);
  });

  it("asks for a count to be lowered when findings fall", () => {
    const left = Known.apply([], { "line-cap": { "a.ts": 2 } });
    expect(left[0]?.rule).toBe("known-only-shrinks");
  });
});
