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
const ship = (id: string, over: object = {}) => ({
  id,
  name: id,
  systemId: "s",
  position: [1, 2, 3] as const,
  mode: "parked" as const,
  status: "idle" as const,
  laser: null,
  heading: [0, 0, 1] as const,
  thrust: 0,
  ...over,
});

describe("Ships", () => {
  it("adds and removes ships as the frames name them", () => {
    const ships = new Ships();
    ships.setPalette(palette);
    ships.update([ship("a"), ship("b")], 0, false);
    expect(ships.hulls().map((h) => h.name)).toEqual(["a", "b"]);
    expect(ships.hulls()[0]!.position.toArray()).toEqual([1, 2, 3]);
    ships.update([], 1, false);
    expect(ships.hulls()).toEqual([]);
  });

  it("fires a laser only while a ship works a rock", () => {
    const ships = new Ships();
    ships.setPalette(palette);
    ships.update(
      [ship("a", { mode: "working", status: "running", laser: [4, 5, 6] })],
      0,
      false,
    );
    const visible = ships.group.children.filter(
      (c) => c.type === "Line" && c.visible,
    );
    expect(visible).toHaveLength(1);
    ships.update([ship("a")], 1, false);
    expect(
      ships.group.children.filter((c) => c.type === "Line" && c.visible),
    ).toHaveLength(0);
  });
});
