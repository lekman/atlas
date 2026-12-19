// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { CarrierFlanks, FLANK } from "./carrier-flanks";
import type { HullLevel } from "./hull-detail";
import { HullKit } from "./hull-kit";
import { HullShapes } from "./hull-shape";

/** The flanks alone at `level`, on a marker box so a level with no flanks still builds. */
const flanks = (level: HullLevel) => {
  const kit = new HullKit(level, 630).box([0, 0, 0], [400, 1, 400], "plate", 1);
  CarrierFlanks.add(kit, level);
  const geometry = kit.build();
  const position = geometry.getAttribute("position");
  let reach = 0;
  for (let i = 0; i < position.count; i++)
    reach = Math.max(
      reach,
      Math.abs(position.getX(i)) * (position.getY(i) > 2 ? 1 : 0),
    );
  return { shape: HullShapes.of(geometry), reach };
};

describe("CarrierFlanks", () => {
  const [near, middle, far] = ([0, 1, 2] as const).map(flanks);

  it("plates and frames each flank up close, one plate a row further out, and nothing from afar", () => {
    expect(near!.shape.triangles).toBeGreaterThan(middle!.shape.triangles * 4);
    expect(middle!.shape.triangles).toBeGreaterThan(far!.shape.triangles);
    expect(far!.shape.triangles).toBe(12);
  });

  it("stands the armour off the flat of the flank on both sides alike", () => {
    expect(near!.reach).toBeGreaterThan(FLANK.x + 2);
    expect(Math.abs(near!.shape.balance)).toBeLessThan(0.001);
  });

  it("lights a few ports up close, and none further out", () => {
    expect(near!.shape.lit).toBeGreaterThan(0);
    expect(near!.shape.lit).toBeLessThan(0.1);
    expect(middle!.shape.lit).toBe(0);
  });

  it("sets each port out past the face of its plate, so the armour does not hide it", () => {
    const kit = new HullKit(0, 630);
    CarrierFlanks.add(kit, 0);
    const geometry = kit.build();
    const position = geometry.getAttribute("position");
    const mask = geometry.getAttribute("aMask");
    let port = 0;
    let plate = 0;
    for (let i = 0; i < position.count; i++) {
      const x = Math.abs(position.getX(i));
      const plain = [0, 1, 2, 3].every((c) => mask.getComponent(i, c) === 0);
      if (mask.getY(i) > 0.04) port = Math.max(port, x);
      else if (plain) plate = Math.max(plate, x);
    }
    expect(port).toBeGreaterThan(plate);
  });
});
