import { describe, expect, it } from "bun:test";

import { HullClasses } from "./hull-classes";

describe("HullClasses", () => {
  it("gives a script the corvette, an agent the frigate and the commander the carrier", () => {
    expect(HullClasses.of("script").length).toBe(44);
    expect(HullClasses.of("agent").length).toBe(108);
    expect(HullClasses.of("commander").length).toBe(630);
  });

  it("sizes them on a square-root curve from the frigate: about 0.6, 1 and 2.4", () => {
    expect(HullClasses.factor("script")).toBeCloseTo(0.64, 2);
    expect(HullClasses.factor("agent")).toBe(1);
    expect(HullClasses.factor("commander")).toBeCloseTo(2.42, 2);
  });

  it("builds each hull once and hands every ship its own copy", () => {
    const a = HullClasses.geometry("script");
    const b = HullClasses.geometry("script");
    expect(a).not.toBe(b);
    expect(a.getAttribute("position").count).toBe(
      b.getAttribute("position").count,
    );
    expect(a.boundingBox).not.toBeNull();
  });
});
