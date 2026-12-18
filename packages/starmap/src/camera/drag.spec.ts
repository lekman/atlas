import { describe, expect, it } from "bun:test";

import { PointerDrag } from "./drag";
import { DRAG, TOUCH } from "./types";

const SIZE = { width: 400, height: 800 };
const RATE = TOUCH.turn / 400;

/** A pointer down at (200, 400), already moved past the dead zone and stepped once. */
const dragging = () => {
  const drag = new PointerDrag();
  drag.down(1, { x: 200, y: 400 });
  drag.move(1, { x: 200, y: 400 + DRAG.deadZone });
  expect(drag.step(SIZE)).toBeNull();
  return drag;
};

describe("PointerDrag", () => {
  it("asks nothing of a press that does not move, nor of a wobble inside the dead zone", () => {
    const drag = new PointerDrag();
    drag.down(1, { x: 200, y: 400 });
    expect(drag.step(SIZE)).toBeNull();
    drag.move(1, { x: 202, y: 401 });
    expect(drag.step(SIZE)).toBeNull();
    drag.up(1);
    expect(drag.step(SIZE)).toBeNull();
  });

  it("orbits on a sideways drag and tilts on an up-and-down one, at the rate of two fingers", () => {
    const drag = dragging();
    drag.move(1, { x: 230, y: 404 });
    expect(drag.step(SIZE)).toEqual({ tilt: 0, orbit: 30 * RATE, zoom: 1 });
    drag.move(1, { x: 230, y: 384 });
    expect(drag.step(SIZE)).toEqual({ tilt: -20 * RATE, orbit: 0, zoom: 1 });
  });

  it("swallows the dead zone's pixels, so waking does not jump", () => {
    const drag = new PointerDrag();
    drag.down(1, { x: 0, y: 0 });
    drag.move(1, { x: 50, y: 0 });
    expect(drag.step(SIZE)).toBeNull();
    drag.move(1, { x: 60, y: 0 });
    expect(drag.step(SIZE)?.orbit).toBeCloseTo(10 * RATE, 9);
  });

  it("reads all of a frame's moves together, and nothing when the pointer comes back", () => {
    const drag = dragging();
    drag.move(1, { x: 260, y: 404 });
    drag.move(1, { x: 200, y: 404 });
    expect(drag.step(SIZE)).toBeNull();
  });

  it("follows only the pointer that went down first", () => {
    const drag = dragging();
    drag.down(2, { x: 0, y: 0 });
    drag.move(2, { x: 300, y: 0 });
    expect(drag.step(SIZE)).toBeNull();
    expect(drag.holds(1)).toBe(true);
    expect(drag.holds(2)).toBe(false);
  });

  it("ends when its pointer lifts or a pinch takes over, and not when another lifts", () => {
    const drag = dragging();
    drag.up(2);
    expect(drag.holds(1)).toBe(true);
    drag.up(1);
    drag.move(1, { x: 300, y: 300 });
    expect(drag.step(SIZE)).toBeNull();

    const pinched = dragging();
    pinched.cancel();
    pinched.move(1, { x: 300, y: 300 });
    expect(pinched.step(SIZE)).toBeNull();
    expect(pinched.holds(1)).toBe(false);
  });
});
