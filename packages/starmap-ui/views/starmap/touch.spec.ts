import { describe, expect, it } from "bun:test";

import type { CameraNudge } from "@atlas/starmap";

import { CanvasTouch, type Frames } from "./touch";

/** A canvas 400 by 800 pixels, 10 pixels in from the page's top left. */
class FakeCanvas extends EventTarget {
  getBoundingClientRect() {
    return { left: 10, top: 10, width: 400, height: 800 } as DOMRect;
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

const pointer = (
  type: string,
  pointerId: number,
  clientX: number,
  clientY: number,
  pointerType = "touch",
) =>
  Object.assign(new Event(type, { cancelable: true }), {
    pointerId,
    pointerType,
    clientX,
    clientY,
  });

const setUp = () => {
  const canvas = new FakeCanvas();
  const frames = new HandFrames();
  const nudges: CameraNudge[] = [];
  const listening = CanvasTouch.listen(
    canvas as unknown as HTMLElement,
    (n) => nudges.push(n),
    frames,
  );
  canvas.dispatchEvent(pointer("pointerdown", 1, 160, 410));
  canvas.dispatchEvent(pointer("pointerdown", 2, 260, 410));
  return { canvas, frames, nudges, listening };
};

describe("CanvasTouch", () => {
  it("turns two fingers' moves into one nudge a frame", () => {
    const { canvas, frames, nudges } = setUp();
    canvas.dispatchEvent(pointer("pointermove", 1, 160, 450));
    canvas.dispatchEvent(pointer("pointermove", 2, 260, 450));
    expect(frames.waiting).toHaveLength(1);
    frames.run();
    expect(nudges).toHaveLength(1);
    expect(nudges[0]?.tilt).toBeGreaterThan(0);
    expect(nudges[0]?.zoom).toBe(1);
  });

  it("applies the last movement when a finger lifts before its frame runs", () => {
    const { canvas, frames, nudges } = setUp();
    canvas.dispatchEvent(pointer("pointermove", 1, 160, 450));
    canvas.dispatchEvent(pointer("pointermove", 2, 260, 450));
    canvas.dispatchEvent(pointer("pointerup", 1, 160, 450));
    expect(nudges).toHaveLength(1);
    frames.run();
    expect(nudges).toHaveLength(1);
  });

  it("throws the last movement away when the browser takes a finger back", () => {
    const { canvas, frames, nudges } = setUp();
    canvas.dispatchEvent(pointer("pointermove", 1, 160, 450));
    canvas.dispatchEvent(pointer("pointermove", 2, 260, 450));
    canvas.dispatchEvent(pointer("pointercancel", 1, 160, 450));
    frames.run();
    expect(nudges).toHaveLength(0);
  });

  it("says a two-finger touch was a gesture, and a mouse click after it is not", () => {
    const { canvas, listening } = setUp();
    canvas.dispatchEvent(pointer("pointerup", 1, 160, 410));
    canvas.dispatchEvent(pointer("pointerup", 2, 260, 410));
    expect(listening.gestured()).toBe(true);
    canvas.dispatchEvent(pointer("pointerdown", 9, 0, 0, "mouse"));
    expect(listening.gestured()).toBe(false);
  });

  it("leaves a mouse drag alone", () => {
    const { canvas, frames } = setUp();
    canvas.dispatchEvent(pointer("pointermove", 1, 0, 0, "mouse"));
    expect(frames.waiting).toHaveLength(0);
  });

  it("cancels Safari's own pinch, so the page does not zoom", () => {
    const { canvas } = setUp();
    const pinch = new Event("gesturestart", { cancelable: true });
    canvas.dispatchEvent(pinch);
    expect(pinch.defaultPrevented).toBe(true);
  });

  it("stops listening when asked", () => {
    const { canvas, frames, nudges, listening } = setUp();
    listening.stop();
    canvas.dispatchEvent(pointer("pointermove", 1, 160, 450));
    canvas.dispatchEvent(pointer("pointermove", 2, 260, 450));
    frames.run();
    expect(nudges).toHaveLength(0);
  });
});
