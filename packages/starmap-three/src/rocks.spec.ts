import { describe, expect, it } from "bun:test";
import { Mesh } from "three";

import { Rocks } from "./rocks";

describe("Rocks", () => {
  it("places a lumpy rock and its glow per task, turns them with time, and removes those gone", () => {
    const rocks = new Rocks();
    rocks.update([{ id: "t", position: [1, 1, 1], size: 2 }], 0);
    const mesh = rocks.group.children.find((c) => c instanceof Mesh)!;
    expect(mesh.position.toArray()).toEqual([1, 1, 1]);
    expect(rocks.group.children).toHaveLength(2);
    rocks.update([{ id: "t", position: [1, 1, 1], size: 2 }], 100);
    expect(mesh.rotation.x).not.toBe(0);
    rocks.update([]);
    expect(rocks.group.children).toHaveLength(0);
  });

  it("holds still under reduced motion", () => {
    const rocks = new Rocks();
    rocks.update([{ id: "t", position: [0, 0, 0], size: 2 }], 100, true);
    expect(
      rocks.group.children.find((c) => c instanceof Mesh)!.rotation.x,
    ).toBe(0);
  });
});
