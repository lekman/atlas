import { describe, expect, it } from "bun:test";

import { Ships } from "./ships";

const palette = {
  running: "#5dffa0",
  watching: "#59c8ff",
  waiting: "#ffb340",
  blocked: "#ff4f64",
  error: "#ff4f64",
  idle: "#7d8aa3",
} as const;

describe("Ships", () => {
  it("adds, colours, rings and removes ships as the frames name them", () => {
    const ships = new Ships();
    ships.setPalette(palette);
    ships.update(
      [
        {
          id: "a",
          name: "A",
          systemId: "s",
          position: [1, 2, 3],
          mode: "working",
          status: "running",
          laser: [4, 5, 6],
        },
        {
          id: "b",
          name: "B",
          systemId: "s",
          position: [0, 0, 0],
          mode: "waiting",
          status: "waiting",
          laser: null,
        },
      ],
      0,
      false,
    );
    expect(ships.hulls().map((h) => h.name)).toEqual(["a", "b"]);
    expect(ships.hulls()[0]!.position.toArray()).toEqual([1, 2, 3]);
    const rings = ships.group.children.filter(
      (c) => c.type === "Mesh" && c.name === "" && c.visible,
    );
    expect(rings).toHaveLength(1);
    ships.update([], 1, false);
    expect(ships.hulls()).toEqual([]);
  });

  it("holds the ring still under reduced motion", () => {
    const ships = new Ships();
    const waiting = [
      {
        id: "b",
        name: "B",
        systemId: "s",
        position: [0, 0, 0] as const,
        mode: "waiting" as const,
        status: "waiting" as const,
        laser: null,
      },
    ];
    ships.update(waiting, 0, true);
    const ring = ships.group.children.find(
      (c) => c.type === "Mesh" && c.name === "",
    )!;
    const before = ring.scale.x;
    ships.update(waiting, 0.5, true);
    expect(ring.scale.x).toBe(before);
  });
});
