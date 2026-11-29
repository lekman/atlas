import { describe, expect, it } from "bun:test";
import type { LineBasicMaterial, Line } from "three";

import { Beams } from "./beams";

describe("Beams", () => {
  it("draws a beam as the frame fades it, and hides beams no longer live", () => {
    const beams = new Beams();
    beams.update([
      {
        from: [0, 0, 0],
        to: [10, 0, 0],
        age: 0,
        opacity: 0,
        pulse: 0,
        pulseOpacity: 1,
      },
    ]);
    const line = beams.group.children[0] as Line;
    expect((line.material as LineBasicMaterial).opacity).toBe(0);
    beams.update([
      {
        from: [0, 0, 0],
        to: [10, 0, 0],
        age: 2,
        opacity: 0.9,
        pulse: 0.5,
        pulseOpacity: 1,
      },
    ]);
    expect((line.material as LineBasicMaterial).opacity).toBe(0.9);
    beams.update([]);
    expect(beams.group.children.filter((c) => c.visible)).toHaveLength(0);
  });
});
