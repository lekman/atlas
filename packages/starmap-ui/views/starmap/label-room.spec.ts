import { describe, expect, it } from "bun:test";

import { type Box, LabelRoom } from "./label-room";
import type { PlacedLabel } from "./labels";

const label = (
  id: string,
  kind: PlacedLabel["kind"],
  x: number,
  y: number,
  opacity = 1,
): PlacedLabel => ({
  id,
  kind,
  text: id,
  detail: "ship · agent",
  x,
  y,
  opacity,
});

describe("LabelRoom", () => {
  it("keeps labels that do not touch where they are, on the right", () => {
    const labels = [label("a", "ship", 0, 100), label("b", "ship", 0, 300)];
    expect(LabelRoom.settle(labels)).toEqual(
      labels.map((l) => ({ ...l, side: "right" })),
    );
  });

  it("moves a label to the left of its body when the right is taken", () => {
    const settled = LabelRoom.settle([
      label("first", "ship", 100, 100),
      label("second", "ship", 120, 100),
    ]);
    expect(settled.map((l) => l.side)).toEqual(["right", "left"]);
  });

  it("leaves out a label with no room on either side, and keeps the client's name", () => {
    const settled = LabelRoom.settle([
      label("task", "task", 100, 100),
      label("Meridian Bank", "system", 100, 100),
      label("ship", "ship", 100, 100),
    ]);
    expect(settled.map((l) => `${l.kind} ${l.side}`)).toEqual([
      "system right",
      "ship left",
    ]);
  });

  it("puts the clearer of two labels of one kind first", () => {
    const settled = LabelRoom.settle([
      label("faint", "planet", 100, 100, 0.3),
      label("clear", "planet", 100, 100, 1),
      label("third", "planet", 100, 100, 0.6),
    ]);
    expect(settled.map((l) => l.id)).toEqual(["clear", "third"]);
    expect(settled.find((l) => l.id === "clear")?.side).toBe("right");
  });

  it("keeps a label clear of a panel over the map", () => {
    const meridian = label("Meridian Bank", "system", 800, 100);
    const controls: Box = { left: 850, top: 0, right: 1000, bottom: 60 };
    expect(LabelRoom.settle([meridian], [controls])).toEqual([
      { ...meridian, side: "left" },
    ]);
  });

  it("sizes a long title to the wrap width and at most three lines", () => {
    const long = label("x".repeat(400), "task", 0, 0);
    const short = label("Go", "task", 0, 0);
    expect(LabelRoom.size(long).width).toBe(249);
    expect(LabelRoom.size(long).height).toBeCloseTo(3 * 16.25 + 16.3);
    expect(LabelRoom.size(short).height).toBeCloseTo(16.25 + 16.3);
  });

  it("boxes a label above its point, on the side it hangs", () => {
    const at = label("Go", "task", 100, 100);
    const { width, height } = LabelRoom.size(at);
    expect(LabelRoom.box(at, "right")).toEqual({
      left: 114,
      top: 100 - height * 1.3,
      right: 114 + width,
      bottom: 100 - height * 0.3,
    });
    expect(LabelRoom.box(at, "left").right).toBe(86);
  });
});
