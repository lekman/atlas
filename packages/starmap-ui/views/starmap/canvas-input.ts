// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { type CameraNudge, WheelZoom } from "@atlas/starmap";

import { CanvasPointers, type PointerSample } from "./pointers";

/** How the canvas listener asks for the next frame, so a test can run frames by hand. */
export interface Frames {
  request(callback: () => void): number;
  cancel(handle: number): void;
}

const BROWSER_FRAMES: Frames = {
  request: (callback) => requestAnimationFrame(callback),
  cancel: (handle) => cancelAnimationFrame(handle),
};

/** What `CanvasInput.listen` hands back: the way to stop listening. */
export interface Listening {
  stop(): void;
}

type Listener = [string, (event: never) => void, AddEventListenerOptions?];

/** A mouse or pen event with its main button up; a finger always counts as down. */
const buttonUp = (event: PointerEvent) =>
  event.pointerType !== "touch" && (event.buttons & 1) === 0;

/**
 * The reader's hands on the Star Map's canvas move its 3D view. A mouse or
 * pen dragged with its main button, or one finger, orbits and tilts it.
 * Two fingers pinch to zoom and drag to orbit and tilt. The wheel, and a
 * trackpad pinch, zoom. All of one frame goes to `onNudge` as one nudge,
 * and nothing carries on after the reader lets go. A drag holds its
 * pointer, so it keeps turning the view outside the canvas, and the cursor
 * shows it grabbing. It ends when the button comes up, when the canvas
 * loses the pointer, or at a move that shows the button already up. A
 * click asks nothing. The page neither scrolls nor zooms over the canvas:
 * the wheel and Safari's own pinch events are cancelled, and
 * `touch-action: none` on the canvas stops the rest.
 */
export class CanvasInput {
  /** Listens on `canvas` until stopped. */
  static listen(
    canvas: HTMLElement,
    onNudge: (nudge: CameraNudge) => void,
    frames: Frames = BROWSER_FRAMES,
  ): Listening {
    const pointers = new CanvasPointers();
    const resting = canvas.style.cursor;
    let pending: number | null = null;
    const sample = (event: PointerEvent): PointerSample => {
      const box = canvas.getBoundingClientRect();
      const point = { x: event.clientX - box.left, y: event.clientY - box.top };
      const { pointerId: id, pointerType: kind, button } = event;
      return { id, kind, button, point };
    };
    // Takes what the pointers and the wheel ask for now, and forgets the frame that waited for it.
    const take = () => {
      if (pending !== null) frames.cancel(pending);
      pending = null;
      const { width, height } = canvas.getBoundingClientRect();
      return pointers.step({ width, height });
    };
    const send = (nudge: CameraNudge | null) => {
      if (nudge) onNudge(nudge);
    };
    const later = () => {
      pending ??= frames.request(() => {
        pending = null;
        send(take());
      });
    };
    const down = (event: PointerEvent) => {
      if (!pointers.down(sample(event)) || event.pointerType === "touch")
        return;
      canvas.setPointerCapture(event.pointerId);
      canvas.style.cursor = "grabbing";
    };
    // A pointer that lifts applies the movement still waiting for its
    // frame; one the browser takes back throws that movement away.
    const release = (apply: boolean) => (event: PointerEvent) => {
      if (pending !== null) {
        const nudge = take();
        if (apply) send(nudge);
      }
      if (pointers.holds(event.pointerId)) canvas.style.cursor = resting;
      pointers.up(event.pointerId);
    };
    // A mouse or pen whose main button came up out of sight, such as
    // outside the window, ends its drag at its next move.
    const move = (event: PointerEvent) => {
      if (pointers.holds(event.pointerId) && buttonUp(event))
        return release(true)(event);
      if (pointers.move(sample(event))) later();
    };
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      pointers.wheel(WheelZoom.factor(event));
      later();
    };
    const hold = (event: Event) => event.preventDefault();
    const listeners: Listener[] = [
      ["pointerdown", down],
      ["pointermove", move],
      ["pointerup", release(true)],
      ["pointercancel", release(false)],
      ["lostpointercapture", release(true)],
      ["wheel", wheel, { passive: false }],
      ["gesturestart", hold],
      ["gesturechange", hold],
    ];
    for (const [name, listener, options] of listeners)
      canvas.addEventListener(name, listener as EventListener, options);
    return {
      stop: () => {
        if (pending !== null) frames.cancel(pending);
        canvas.style.cursor = resting;
        for (const [name, listener] of listeners)
          canvas.removeEventListener(name, listener as EventListener);
      },
    };
  }
}
