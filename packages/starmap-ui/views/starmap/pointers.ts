import {
  type CameraNudge,
  PointerDrag,
  TouchGesture,
  type TouchPoint,
} from "@atlas/starmap";

/** One pointer event as the Star Map's canvas reads it. */
export interface PointerSample {
  /** The browser's id for the pointer. */
  id: number;
  /** "mouse", "pen" or "touch". */
  kind: string;
  /** The button pressed, 0 for the main one. */
  button: number;
  /** Where it is, in CSS pixels from the canvas's top left. */
  point: TouchPoint;
}

/**
 * Sorts the pointers on the Star Map's canvas between the two ways they move
 * the camera. A mouse or pen dragged with its main button, or one finger,
 * is a `PointerDrag`. A second finger ends that drag and starts the
 * two-finger `TouchGesture`, which keeps the view until every finger
 * lifts. The wheel's zoom waits with the pointers' movement, so all a frame
 * asks for comes out of `step` as one nudge.
 */
export class CanvasPointers {
  private readonly gesture = new TouchGesture();
  private readonly drag = new PointerDrag();
  private readonly fingers = new Set<number>();
  private zoom = 1;

  /** A pointer goes down. True when it starts a drag, so the listener can hold it. */
  down(sample: PointerSample): boolean {
    const { id, point } = sample;
    if (sample.kind !== "touch") {
      this.gesture.cancel();
      this.fingers.clear();
      if (sample.button === 0) this.drag.down(id, point);
      return this.drag.holds(id);
    }
    this.fingers.add(id);
    this.gesture.down(id, point);
    if (this.fingers.size === 1) this.drag.down(id, point);
    else this.drag.cancel();
    return this.drag.holds(id);
  }

  /** A pointer moves. True when it is one this reads, so a frame is worth asking for. */
  move(sample: PointerSample): boolean {
    const { id, point } = sample;
    this.drag.move(id, point);
    if (this.fingers.has(id)) this.gesture.move(id, point);
    return this.drag.holds(id) || this.fingers.has(id);
  }

  /** A pointer lifts, or the browser takes it back. */
  up(id: number): void {
    this.drag.up(id);
    this.gesture.up(id);
    this.fingers.delete(id);
  }

  /** Whether this pointer is the one dragging the view. */
  holds(id: number): boolean {
    return this.drag.holds(id);
  }

  /** One wheel event's distance factor, kept for the next step. */
  wheel(factor: number): void {
    this.zoom *= factor;
  }

  /** Everything asked for since the last step, on a canvas this size, as one nudge, or null for nothing. */
  step(size: { width: number; height: number }): CameraNudge | null {
    const one = this.drag.step(size);
    const two = this.gesture.step(size);
    const nudge: CameraNudge = {
      tilt: (one?.tilt ?? 0) + (two?.tilt ?? 0),
      orbit: (one?.orbit ?? 0) + (two?.orbit ?? 0),
      zoom: (one?.zoom ?? 1) * (two?.zoom ?? 1) * this.zoom,
    };
    this.zoom = 1;
    return nudge.tilt || nudge.orbit || nudge.zoom !== 1 ? nudge : null;
  }
}
