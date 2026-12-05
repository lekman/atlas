import { describe, expect, it } from "bun:test";

import { TouchGesture } from "./gesture";
import { TOUCH } from "./types";

const SIZE = { width: 400, height: 800 };
const RATE = TOUCH.turn / 400;

/** Two fingers 100 pixels apart, side by side around (200, 400). */
const landed = () => {
  const gesture = new TouchGesture();
  gesture.down(1, { x: 150, y: 400 });
  gesture.down(2, { x: 250, y: 400 });
  return gesture;
};

/** Moves both fingers, as the events of one frame, and takes that frame's nudge. */
const frame = (
  gesture: TouchGesture,
  a: { x: number; y: number },
  b: { x: number; y: number },
) => {
  gesture.move(1, a);
  gesture.move(2, b);
  return gesture.step(SIZE);
};

describe("TouchGesture.split", () => {
  it("splits a step into the change in spacing and the midpoint's movement", () => {
    const step = TouchGesture.split(
      [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
      ],
      [
        { x: 10, y: 20 },
        { x: 150, y: 20 },
      ],
    );
    expect(step).toEqual({ spread: 40, right: 30, down: 20 });
  });
});

describe("TouchGesture.awake", () => {
  it("keeps every part still inside the dead zone", () => {
    const m = { spread: 11, right: -11, down: 11 };
    expect(TouchGesture.awake(m, m)).toEqual([]);
  });

  it("wakes a part once it has moved far enough, and only it", () => {
    const m = { spread: 40, right: 5, down: -3 };
    expect(TouchGesture.awake(m, m)).toEqual(["spread"]);
  });

  it("keeps a drag still while a pinch moves far more, and the reverse", () => {
    const pinch = { spread: 120, right: 20, down: 0 };
    expect(TouchGesture.awake(pinch, pinch)).toEqual(["spread"]);
    const drag = { spread: 15, right: 0, down: -90 };
    expect(TouchGesture.awake(drag, drag)).toEqual(["down"]);
  });

  it("wakes both parts of a diagonal drag", () => {
    const m = { spread: 0, right: 30, down: 25 };
    expect(TouchGesture.awake(m, m)).toEqual(["right", "down"]);
  });

  it("wakes a drag once the pinch before it has stopped", () => {
    const travel = { spread: 160, right: 0, down: 20 };
    expect(
      TouchGesture.awake(travel, { spread: 0.5, right: 0, down: 8 }),
    ).toEqual(["down"]);
  });

  it("keeps a part still that has drifted far but is not moving now", () => {
    const travel = { spread: 0, right: 0, down: 20 };
    expect(
      TouchGesture.awake(travel, { spread: 0, right: 0, down: 0.2 }),
    ).toEqual([]);
  });
});

describe("TouchGesture", () => {
  it("asks nothing of one finger", () => {
    const gesture = new TouchGesture();
    gesture.down(1, { x: 0, y: 0 });
    gesture.move(1, { x: 200, y: 300 });
    expect(gesture.step(SIZE)).toBeNull();
    expect(gesture.gestured).toBe(false);
  });

  it("zooms in as the fingers spread, by the ratio of their spacing", () => {
    const gesture = landed();
    frame(gesture, { x: 130, y: 400 }, { x: 270, y: 400 });
    const last = frame(gesture, { x: 100, y: 400 }, { x: 300, y: 400 });
    // From 140 to 200 apart in this last frame: nearer by 140/200.
    expect(last?.zoom).toBeCloseTo(140 / 200, 9);
    expect(last?.tilt).toBe(0);
    expect(last?.orbit).toBe(0);
  });

  it("tilts on an up-and-down drag and orbits on a sideways one", () => {
    const down = landed();
    frame(down, { x: 150, y: 430 }, { x: 250, y: 430 });
    const tilted = frame(down, { x: 150, y: 440 }, { x: 250, y: 440 });
    expect(tilted).toEqual({ tilt: 10 * RATE, orbit: 0, zoom: 1 });

    const right = landed();
    frame(right, { x: 180, y: 400 }, { x: 280, y: 400 });
    const turned = frame(right, { x: 190, y: 400 }, { x: 290, y: 400 });
    expect(turned).toEqual({ tilt: 0, orbit: 10 * RATE, zoom: 1 });
  });

  it("swallows the first pixels of a part, so waking it does not jump", () => {
    const gesture = landed();
    // Both fingers 8 pixels down: still inside the dead zone.
    expect(frame(gesture, { x: 150, y: 408 }, { x: 250, y: 408 })).toBeNull();
    // 16 pixels down in all: awake, and only this frame's 8 pixels count.
    const woke = frame(gesture, { x: 150, y: 416 }, { x: 250, y: 416 });
    expect(woke).toEqual({ tilt: 8 * RATE, orbit: 0, zoom: 1 });
  });

  it("reads a frame's fingers together, so one moving first is not a pinch", () => {
    const gesture = landed();
    gesture.move(1, { x: 180, y: 400 });
    gesture.move(2, { x: 280, y: 400 });
    const nudge = gesture.step(SIZE);
    expect(nudge?.zoom).toBe(1);
    expect(nudge?.orbit).toBeCloseTo(30 * RATE, 9);
  });

  it("tilts after a pinch without lifting, once the pinch stops", () => {
    const gesture = landed();
    for (let i = 1; i <= 8; i++)
      frame(gesture, { x: 150 - 10 * i, y: 400 }, { x: 250 + 10 * i, y: 400 });
    let nudge = null;
    for (let i = 1; i <= 4; i++)
      nudge = frame(
        gesture,
        { x: 70, y: 400 + 6 * i },
        { x: 330, y: 400 + 6 * i },
      );
    expect(nudge).toEqual({ tilt: 6 * RATE, orbit: 0, zoom: 1 });
  });

  it("keeps a pinch from tilting the view while its midpoint wobbles", () => {
    const gesture = landed();
    frame(gesture, { x: 100, y: 404 }, { x: 300, y: 410 });
    const nudge = frame(gesture, { x: 60, y: 408 }, { x: 340, y: 420 });
    expect(nudge?.tilt).toBe(0);
    expect(nudge?.zoom).toBeLessThan(1);
  });

  it("says a touch used two fingers until the next touch begins", () => {
    const gesture = landed();
    gesture.up(1);
    gesture.up(2);
    expect(gesture.gestured).toBe(true);
    gesture.down(3, { x: 0, y: 0 });
    expect(gesture.gestured).toBe(false);
  });

  it("ends the gesture when a finger lifts, and ignores a third", () => {
    const gesture = landed();
    gesture.down(3, { x: 0, y: 0 });
    gesture.move(3, { x: 50, y: 50 });
    expect(gesture.step(SIZE)).toBeNull();
    gesture.up(2);
    gesture.move(1, { x: 0, y: 0 });
    expect(gesture.step(SIZE)).toBeNull();
  });

  it("forgets everything when a mouse takes over", () => {
    const gesture = landed();
    gesture.cancel();
    expect(gesture.gestured).toBe(false);
    gesture.move(1, { x: 0, y: 900 });
    expect(gesture.step(SIZE)).toBeNull();
  });
});
