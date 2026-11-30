import { describe, expect, it } from "bun:test";
import type { Line, LineBasicMaterial, Sprite } from "three";

import { Beams } from "./beams";

const beam = {
  from: [0, 0, 0] as const,
  to: [10, 0, 0] as const,
  age: 2,
  opacity: 0.9,
  pulse: 0.5,
  pulseOpacity: 1,
};

describe("Beams", () => {
  it("draws a beam as the frame fades it, its pulse larger from further away, and hides beams no longer live", () => {
    const beams = new Beams();
    beams.update([beam], [5, 0, 10]);
    const line = beams.group.children[0] as Line;
    const pulse = beams.group.children[1] as Sprite;
    expect((line.material as LineBasicMaterial).opacity).toBe(0.9);
    expect(pulse.position.x).toBe(5);
    const near = pulse.scale.x;
    beams.update([beam], [5, 0, 1000]);
    expect(pulse.scale.x).toBeGreaterThan(near);
    beams.update([]);
    expect(beams.group.children.filter((c) => c.visible)).toHaveLength(0);
  });
});
