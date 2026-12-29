import { describe, expect, it } from "bun:test";

import { FINISH } from "./hull-finish";

describe("FINISH", () => {
  it("keeps every finish in the range a signed byte can carry", () => {
    for (const finish of Object.values(FINISH)) {
      expect(finish).toHaveLength(4);
      for (const value of finish)
        expect(Math.abs(value)).toBeLessThanOrEqual(1);
    }
  });

  it("puts each glow in its own band: windows, lamps, then a bell's throat and the drive", () => {
    expect(FINISH.window[1]).toBeGreaterThan(0.14);
    expect(FINISH.window[1]).toBeLessThan(0.34);
    expect(FINISH.lamp[1]).toBeGreaterThan(0.56);
    expect(FINISH.lamp[1]).toBeLessThan(0.64);
    expect(FINISH.ember[1]).toBeGreaterThan(0.74);
    expect(FINISH.ember[1]).toBeLessThan(FINISH.drive[1]);
    expect(FINISH.drive[1]).toBeGreaterThanOrEqual(0.88);
  });

  it("makes soot the darkest finish, dark enough for the shader to blacken", () => {
    const darkest = Math.max(
      ...Object.values(FINISH).map((finish) => finish[0]),
    );
    expect(FINISH.soot[0] as number).toBe(darkest);
    expect(FINISH.soot[0]).toBeGreaterThan(0.85);
  });
});
