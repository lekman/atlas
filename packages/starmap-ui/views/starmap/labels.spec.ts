// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import type { LabelDraw } from "@atlas/starmap";

import { LabelPlaces } from "./labels";

const label = (id: string): LabelDraw => ({
  id,
  kind: "planet",
  text: id,
  detail: "planet · workstream",
  position: [id === "off" ? -1 : 1, 0, 0],
  opacity: 0.5,
});

describe("LabelPlaces", () => {
  it("keeps labels on screen, at their projected place", () => {
    const placed = LabelPlaces.place([label("on"), label("off")], ([x]) =>
      x > 0 ? { x: 10, y: 20 } : null,
    );
    expect(placed).toEqual([
      {
        id: "on",
        kind: "planet",
        text: "on",
        detail: "planet · workstream",
        x: 10,
        y: 20,
        opacity: 0.5,
      },
    ]);
    expect(LabelPlaces.transform(placed[0]!)).toBe(
      "translate(10.0px, 20.0px) translate(14px, -130%)",
    );
    expect(LabelPlaces.transform({ ...placed[0]!, side: "left" })).toBe(
      "translate(10.0px, 20.0px) translate(calc(-100% - 14px), -130%)",
    );
  });

  it("keys a label by its kind and id, so an agent named like its client keeps its own label", () => {
    const system = { ...label("halcyon"), kind: "system" as const };
    const ship = { ...label("halcyon"), kind: "ship" as const };
    expect(LabelPlaces.key(system)).not.toBe(LabelPlaces.key(ship));
    expect(LabelPlaces.key(system)).toBe(LabelPlaces.key({ ...system }));
  });
});
