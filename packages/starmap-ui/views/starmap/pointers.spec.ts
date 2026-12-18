import { describe, expect, it } from "bun:test";

import { DRAG, TOUCH } from "@atlas/starmap";

import { CanvasPointers, type PointerSample } from "./pointers";

const SIZE = { width: 400, height: 800 };
const RATE = TOUCH.turn / 400;

const at = (
  id: number,
  x: number,
  y: number,
  kind = "touch",
  button = 0,
): PointerSample => ({ id, kind, button, point: { x, y } });

describe("CanvasPointers", () => {
  it("starts a drag for the mouse's main button and for one finger, and for nothing else", () => {
    const pointers = new CanvasPointers();
    expect(pointers.down(at(1, 0, 0, "mouse", 2))).toBe(false);
    expect(pointers.down(at(1, 0, 0, "mouse"))).toBe(true);
    pointers.up(1);
    expect(pointers.down(at(2, 0, 0, "pen"))).toBe(true);
    pointers.up(2);
    expect(pointers.down(at(3, 0, 0))).toBe(true);
    expect(pointers.down(at(4, 50, 0))).toBe(false);
    expect(pointers.holds(3)).toBe(false);
  });

  it("hands one finger's drag over to the pinch when a second finger lands", () => {
    const pointers = new CanvasPointers();
    pointers.down(at(1, 150, 400));
    pointers.move(at(1, 150, 400 + DRAG.deadZone));
    pointers.step(SIZE);
    pointers.down(at(2, 250, 404));
    pointers.move(at(1, 120, 404));
    pointers.move(at(2, 280, 404));
    pointers.step(SIZE);
    pointers.move(at(1, 100, 404));
    pointers.move(at(2, 300, 404));
    const nudge = pointers.step(SIZE);
    expect(nudge?.orbit).toBe(0);
    expect(nudge?.zoom).toBeCloseTo(160 / 200, 9);
  });

  it("does not drag with the finger left after a pinch, until every finger lifts", () => {
    const pointers = new CanvasPointers();
    pointers.down(at(1, 150, 400));
    pointers.down(at(2, 250, 400));
    pointers.up(2);
    pointers.move(at(1, 250, 400));
    expect(pointers.step(SIZE)).toBeNull();
    pointers.up(1);
    expect(pointers.down(at(3, 0, 0))).toBe(true);
  });

  it("says which moves are worth a frame", () => {
    const pointers = new CanvasPointers();
    expect(pointers.move(at(1, 10, 10, "mouse"))).toBe(false);
    pointers.down(at(1, 10, 10, "mouse"));
    expect(pointers.move(at(1, 20, 10, "mouse"))).toBe(true);
  });

  it("joins a frame's drag and wheel into one nudge, and then starts again", () => {
    const pointers = new CanvasPointers();
    pointers.down(at(1, 0, 0, "mouse"));
    pointers.move(at(1, DRAG.deadZone, 0, "mouse"));
    pointers.step(SIZE);
    pointers.move(at(1, DRAG.deadZone + 10, 0, "mouse"));
    pointers.wheel(0.5);
    pointers.wheel(0.8);
    const nudge = pointers.step(SIZE);
    expect(nudge?.orbit).toBeCloseTo(10 * RATE, 9);
    expect(nudge?.zoom).toBeCloseTo(0.4, 9);
    expect(pointers.step(SIZE)).toBeNull();
  });
});
