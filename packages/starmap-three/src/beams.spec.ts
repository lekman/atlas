// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
// biome-ignore-all lint/suspicious/noExplicitAny: baseline in architecture.json
import { describe, expect, it } from "bun:test";
import { MARKS } from "@atlas/starmap";
import { PerspectiveCamera, type Sprite } from "three";

import { Beams } from "./beams";

const beam = {
  kind: "message" as const,
  from: [0, 0, 0] as const,
  to: [10, 0, 0] as const,
  age: 2,
  opacity: 0.9,
  pulse: 0.5,
  pulseOpacity: 1,
  stream: 1,
  still: false,
};

/** The parts of the first beam: the tube of light, its packets and its pulse. */
const parts = (beams: Beams) => {
  const [rod, packets, pulse] = beams.group.children as [
    {
      material: { uniforms: Record<string, { value: any }> };
      visible: boolean;
    },
    {
      material: { uniforms: Record<string, { value: any }> };
      visible: boolean;
    },
    Sprite,
  ];
  return { rod, packets, pulse };
};

describe("Beams", () => {
  it("runs a tube of light and its packets from sender to receiver, as the frame fades them", () => {
    const beams = new Beams();
    beams.update([beam], [5, 0, 10], 3);
    const { rod, packets, pulse } = parts(beams);
    expect(rod.material.uniforms.uFrom!.value.x).toBe(0);
    expect(rod.material.uniforms.uTo!.value.x).toBe(10);
    expect(rod.material.uniforms.uOpacity!.value).toBe(0.9);
    expect(packets.visible).toBe(true);
    expect(pulse.position.x).toBe(5);
    beams.update([]);
    expect(beams.group.children.filter((c) => c.visible)).toHaveLength(0);
  });

  it("streams packets only for a beam that asks for them, and holds them still under reduced motion", () => {
    const beams = new Beams();
    beams.update([{ ...beam, stream: 0 }], [0, 0, 0], 3);
    expect(parts(beams).packets.visible).toBe(false);
    beams.update([{ ...beam, still: true }], [0, 0, 0], 3);
    expect(parts(beams).packets.material.uniforms.uTime!.value).toBe(0);
  });

  it("moves the packets by the time since the last frame, so a beam that grows does not make them jump", () => {
    const beams = new Beams();
    beams.update([beam], [0, 0, 0], 100);
    beams.update([beam], [0, 0, 0], 101);
    const phase = () =>
      parts(beams).packets.material.uniforms.uPhase!.value as number;
    const after = phase();
    expect(after).toBeCloseTo(0.3, 6);
    beams.update([{ ...beam, to: [1000, 0, 0] }], [0, 0, 0], 101 + 1 / 60);
    expect(phase() - after).toBeCloseTo(0.12 / 60, 6);
    beams.update([{ ...beam, still: true }], [0, 0, 0], 200);
    expect(phase() - after).toBeCloseTo(0.12 / 60, 6);
  });

  it("colours a message cyan and an outside event violet, even when a beam is reused", () => {
    const beams = new Beams();
    beams.update([beam]);
    expect(parts(beams).rod.material.uniforms.uColour!.value.getHex()).toBe(
      MARKS.message,
    );
    beams.update([{ ...beam, kind: "outside" }]);
    const { rod, packets, pulse } = parts(beams);
    expect(rod.material.uniforms.uColour!.value.getHex()).toBe(MARKS.outside);
    expect(packets.material.uniforms.uColour!.value.getHex()).toBe(
      MARKS.outside,
    );
    expect(pulse.material.color.getHex()).toBe(MARKS.outside);
  });

  it("keeps a beam a few pixels wide on a taller view, whatever the distance", () => {
    const camera = new PerspectiveCamera(50);
    const wide = (height: number) => {
      const beams = new Beams({ camera, size: { height } });
      beams.update([beam]);
      return parts(beams).rod.material.uniforms.uSpread!.value as number;
    };
    expect(wide(400)).toBeCloseTo(wide(800) * 2, 9);
    expect(wide(800)).toBeGreaterThan(0);
  });
});
