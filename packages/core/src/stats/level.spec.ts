import { describe, expect, test } from "bun:test";

import { PilotLevel } from "./level";

describe("PilotLevel", () => {
  test("starts level n at round(100 × (n − 1)^1.5)", () => {
    expect(PilotLevel.start(1)).toBe(0);
    expect(PilotLevel.start(2)).toBe(100);
    expect(PilotLevel.start(3)).toBe(283);
    expect(PilotLevel.start(10)).toBe(2700);
  });

  test("finds the level, its floor and the next level's start", () => {
    expect(PilotLevel.of(0)).toEqual({ level: 1, floor: 0, ceiling: 100 });
    expect(PilotLevel.of(99)).toEqual({ level: 1, floor: 0, ceiling: 100 });
    expect(PilotLevel.of(100)).toEqual({ level: 2, floor: 100, ceiling: 283 });
    expect(PilotLevel.of(2700).level).toBe(10);
  });
});
