import { describe, expect, it } from "bun:test";

import { type CameraNudge, DRAG, TOUCH } from "@atlas/starmap";

import { CanvasInput, type Frames } from "./canvas-input";

/** A canvas 400 by 800 pixels, 10 pixels in from the page's top left, that remembers the pointers it held. */
class FakeCanvas extends EventTarget {
  readonly style = { cursor: "grab" };
  readonly held: number[] = [];
  getBoundingClientRect() {
    return { left: 10, top: 10, width: 400, height: 800 } as DOMRect;
  }
  setPointerCapture(id: number) {
    this.held.push(id);
  }
}

/** Frames that run only when the test says so. */
class HandFrames implements Frames {
  waiting: Array<() => void> = [];
  request(callback: () => void): number {
    this.waiting.push(callback);
    return this.waiting.length;
  }
  cancel(): void {
    this.waiting = [];
  }
  run(): void {
    const now = this.waiting;
    this.waiting = [];
    for (const callback of now) callback();
  }
}

const RATE = TOUCH.turn / 400;

const pointer = (
  type: string,
  pointerId: number,
  clientX: number,
  clientY: number,
  pointerType = "touch",
  button = 0,
  buttons = type === "pointerup" ? 0 : 1,
) =>
  Object.assign(new Event(type, { cancelable: true }), {
    pointerId,
    pointerType,
    clientX,
    clientY,
    button,
    buttons,
  });

const wheel = (deltaY: number, ctrlKey = false) =>
  Object.assign(new Event("wheel", { cancelable: true }), {
    deltaY,
    deltaMode: 0,
    ctrlKey,
  });

const setUp = () => {
  const canvas = new FakeCanvas();
  const frames = new HandFrames();
  const nudges: CameraNudge[] = [];
  const listening = CanvasInput.listen(
    canvas as unknown as HTMLElement,
    (n) => nudges.push(n),
    frames,
  );
  return { canvas, frames, nudges, listening };
};

/** Two fingers down, 100 pixels apart. */
const twoFingers = () => {
  const set = setUp();
  set.canvas.dispatchEvent(pointer("pointerdown", 1, 160, 410));
  set.canvas.dispatchEvent(pointer("pointerdown", 2, 260, 410));
  return set;
};

/** The mouse's main button down at (200, 400) on the canvas, already moved past the dead zone. */
const mouseDown = () => {
  const set = setUp();
  const { canvas, frames } = set;
  canvas.dispatchEvent(pointer("pointerdown", 1, 210, 410, "mouse"));
  canvas.dispatchEvent(
    pointer("pointermove", 1, 210, 410 + DRAG.deadZone, "mouse"),
  );
  frames.run();
  return set;
};

describe("CanvasInput with the mouse", () => {
  it("orbits and tilts the view on a drag with the main button, at the rate of two fingers", () => {
    const { canvas, frames, nudges } = mouseDown();
    canvas.dispatchEvent(pointer("pointermove", 1, 250, 434, "mouse"));
    frames.run();
    expect(nudges).toHaveLength(1);
    expect(nudges[0]?.orbit).toBeCloseTo(40 * RATE, 9);
    expect(nudges[0]?.tilt).toBeCloseTo(20 * RATE, 9);
    expect(nudges[0]?.zoom).toBe(1);
  });

  it("holds the pointer while it drags, and shows a grabbing hand until it lifts", () => {
    const { canvas } = mouseDown();
    expect(canvas.held).toEqual([1]);
    expect(canvas.style.cursor).toBe("grabbing");
    canvas.dispatchEvent(pointer("pointerup", 1, 210, 414, "mouse"));
    expect(canvas.style.cursor).toBe("grab");
  });

  it("asks nothing of a press that does not move, so a click moves nothing and opens nothing", () => {
    const { canvas, frames, nudges } = setUp();
    canvas.dispatchEvent(pointer("pointerdown", 1, 210, 410, "mouse"));
    canvas.dispatchEvent(pointer("pointermove", 1, 211, 411, "mouse"));
    canvas.dispatchEvent(pointer("pointerup", 1, 211, 411, "mouse"));
    canvas.dispatchEvent(new Event("click", { cancelable: true }));
    frames.run();
    expect(nudges).toHaveLength(0);
  });

  it("leaves the other buttons, and a mouse moving with no button down, alone", () => {
    const { canvas, frames, nudges } = setUp();
    canvas.dispatchEvent(pointer("pointermove", 1, 300, 300, "mouse"));
    expect(frames.waiting).toHaveLength(0);
    canvas.dispatchEvent(pointer("pointerdown", 1, 210, 410, "mouse", 2));
    canvas.dispatchEvent(pointer("pointermove", 1, 300, 500, "mouse"));
    frames.run();
    expect(nudges).toHaveLength(0);
    expect(canvas.held).toEqual([]);
  });

  it("ends a drag whose button came up outside the window, at its next move", () => {
    const { canvas, frames, nudges } = mouseDown();
    canvas.dispatchEvent(pointer("pointermove", 1, 300, 600, "mouse", 0, 0));
    expect(canvas.style.cursor).toBe("grab");
    canvas.dispatchEvent(pointer("pointermove", 1, 400, 700, "mouse"));
    frames.run();
    expect(nudges).toHaveLength(0);
  });

  it("ends a drag when the canvas loses the pointer", () => {
    const { canvas, frames, nudges } = mouseDown();
    canvas.dispatchEvent(pointer("lostpointercapture", 1, 210, 414, "mouse"));
    expect(canvas.style.cursor).toBe("grab");
    canvas.dispatchEvent(pointer("pointermove", 1, 400, 700, "mouse"));
    frames.run();
    expect(nudges).toHaveLength(0);
  });

  it("zooms on the wheel, and keeps the page from scrolling or zooming", () => {
    const { canvas, frames, nudges } = setUp();
    const up = wheel(-100);
    canvas.dispatchEvent(up);
    canvas.dispatchEvent(wheel(-100));
    expect(up.defaultPrevented).toBe(true);
    expect(frames.waiting).toHaveLength(1);
    frames.run();
    expect(nudges).toHaveLength(1);
    expect(nudges[0]?.orbit).toBe(0);
    expect(nudges[0]?.zoom).toBeCloseTo(Math.exp(-0.4), 9);
    const pinch = wheel(10, true);
    canvas.dispatchEvent(pinch);
    frames.run();
    expect(pinch.defaultPrevented).toBe(true);
    expect(nudges[1]?.zoom).toBeGreaterThan(1);
  });
});

describe("CanvasInput with fingers", () => {
  it("turns one finger's drag into a nudge, as the mouse's", () => {
    const { canvas, frames, nudges } = setUp();
    canvas.dispatchEvent(pointer("pointerdown", 5, 210, 410));
    canvas.dispatchEvent(pointer("pointermove", 5, 230, 410));
    frames.run();
    canvas.dispatchEvent(pointer("pointermove", 5, 250, 410));
    frames.run();
    expect(nudges).toEqual([{ tilt: 0, orbit: 20 * RATE, zoom: 1 }]);
    expect(canvas.held).toEqual([]);
  });

  it("turns two fingers' moves into one nudge a frame", () => {
    const { canvas, frames, nudges } = twoFingers();
    canvas.dispatchEvent(pointer("pointermove", 1, 160, 450));
    canvas.dispatchEvent(pointer("pointermove", 2, 260, 450));
    expect(frames.waiting).toHaveLength(1);
    frames.run();
    expect(nudges).toHaveLength(1);
    expect(nudges[0]?.tilt).toBeGreaterThan(0);
    expect(nudges[0]?.zoom).toBe(1);
  });

  it("applies the last movement when a finger lifts before its frame runs", () => {
    const { canvas, frames, nudges } = twoFingers();
    canvas.dispatchEvent(pointer("pointermove", 1, 160, 450));
    canvas.dispatchEvent(pointer("pointermove", 2, 260, 450));
    canvas.dispatchEvent(pointer("pointerup", 1, 160, 450));
    expect(nudges).toHaveLength(1);
    frames.run();
    expect(nudges).toHaveLength(1);
  });

  it("throws the last movement away when the browser takes a finger back", () => {
    const { canvas, frames, nudges } = twoFingers();
    canvas.dispatchEvent(pointer("pointermove", 1, 160, 450));
    canvas.dispatchEvent(pointer("pointermove", 2, 260, 450));
    canvas.dispatchEvent(pointer("pointercancel", 1, 160, 450));
    frames.run();
    expect(nudges).toHaveLength(0);
  });

  it("cancels Safari's own pinch, so the page does not zoom", () => {
    const { canvas } = setUp();
    const pinch = new Event("gesturestart", { cancelable: true });
    canvas.dispatchEvent(pinch);
    expect(pinch.defaultPrevented).toBe(true);
  });

  it("stops listening when asked, and puts the cursor back", () => {
    const { canvas, frames, nudges, listening } = mouseDown();
    listening.stop();
    expect(canvas.style.cursor).toBe("grab");
    canvas.dispatchEvent(pointer("pointermove", 1, 300, 600, "mouse"));
    canvas.dispatchEvent(wheel(-100));
    frames.run();
    expect(nudges).toHaveLength(0);
  });
});
