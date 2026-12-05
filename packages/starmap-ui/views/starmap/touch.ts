import { type CameraNudge, TouchGesture } from "@atlas/starmap";

/** How the touch listener asks for the next frame, so a test can run frames by hand. */
export interface Frames {
  request(callback: () => void): number;
  cancel(handle: number): void;
}

const BROWSER_FRAMES: Frames = {
  request: (callback) => requestAnimationFrame(callback),
  cancel: (handle) => cancelAnimationFrame(handle),
};

/** What `CanvasTouch.listen` hands back: whether the last touch was a gesture, and the way to stop. */
export interface Listening {
  /** True when the touch going on, or the last one, used two fingers; the tap that ends it is not a pick. */
  gestured(): boolean;
  stop(): void;
}

/**
 * Two-finger gestures on the Star Map's canvas. Touch pointers feed a
 * `TouchGesture`, and once a frame its nudge goes to `onNudge`. A mouse or
 * pen is left alone, so a click still picks a ship. Safari's own pinch
 * events are cancelled, so the page does not zoom; `touch-action: none` on
 * the canvas stops the other browsers.
 */
export class CanvasTouch {
  /** Listens on `canvas` until stopped. */
  static listen(
    canvas: HTMLElement,
    onNudge: (nudge: CameraNudge) => void,
    frames: Frames = BROWSER_FRAMES,
  ): Listening {
    const gesture = new TouchGesture();
    let pending: number | null = null;
    const at = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      return { x: event.clientX - box.left, y: event.clientY - box.top };
    };
    const flush = () => {
      pending = null;
      const { width, height } = canvas.getBoundingClientRect();
      const nudge = gesture.step({ width, height });
      if (nudge) onNudge(nudge);
    };
    const down = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return gesture.cancel();
      gesture.down(event.pointerId, at(event));
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return;
      gesture.move(event.pointerId, at(event));
      pending ??= frames.request(flush);
    };
    // A finger that lifts first applies the movement still waiting for its
    // frame; one the browser takes back throws that movement away.
    const release = (apply: boolean) => (event: PointerEvent) => {
      if (pending !== null) {
        frames.cancel(pending);
        if (apply) flush();
        pending = null;
      }
      gesture.up(event.pointerId);
    };
    const hold = (event: Event) => event.preventDefault();
    const listeners: Array<[string, (event: never) => void]> = [
      ["pointerdown", down],
      ["pointermove", move],
      ["pointerup", release(true)],
      ["pointercancel", release(false)],
      ["gesturestart", hold],
      ["gesturechange", hold],
    ];
    for (const [name, listener] of listeners)
      canvas.addEventListener(name, listener as EventListener);
    return {
      gestured: () => gesture.gestured,
      stop: () => {
        if (pending !== null) frames.cancel(pending);
        for (const [name, listener] of listeners)
          canvas.removeEventListener(name, listener as EventListener);
      },
    };
  }
}
